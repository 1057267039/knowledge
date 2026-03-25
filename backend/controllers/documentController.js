const db = require("../config/db");
const fs = require("fs");
const path = require("path");
const { parseFile } = require("../utils/fileParser");
// 用于批量下载时生成 zip 文件
const archiver = require("archiver");

// 项目根目录
const projectRoot = path.resolve(__dirname, "..");

// 确保临时目录存在
const tempDir = path.join(projectRoot, "temp");
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// 上传文档
exports.uploadDocument = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "请选择要上传的文件" });
  }

  const file = req.file;
  const userId = req.user.id; // 从authMiddleware获取

  const ext = path.extname(file.originalname).toLowerCase();
  let fileType = "other";

  if (ext === ".pdf") fileType = "pdf";
  else if ([".xlsx", ".xls"].includes(ext)) fileType = "excel";
  else if ([".docx", ".doc"].includes(ext)) fileType = "word";
  // 新增：图片类型
  else if ([".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"].includes(ext))
    fileType = "images";

  // 计算相对路径（相对于项目根目录）
  const relativePath = path.relative(projectRoot, file.path);

  db.run(
    `INSERT INTO documents (user_id, filename, original_name, file_path, file_type, file_size)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      userId,
      file.filename,
      file.originalname,
      relativePath,
      fileType,
      file.size,
    ],
    function (err) {
      if (err) {
        // 上传失败，删除文件
        fs.unlinkSync(file.path);
        return res
          .status(500)
          .json({ message: "保存文档信息失败", error: err.message });
      }

      res.status(201).json({
        message: "文件上传成功",
        documentId: this.lastID,
        fileInfo: {
          filename: file.filename,
          originalName: file.originalname,
          fileType,
          fileSize: file.size,
        },
      });
    },
  );
};

// 获取用户的文档列表
exports.getDocumentList = (req, res) => {
  const userId = req.user.id;
  const { type, keyword, page = 1, pageSize = 10 } = req.query;

  // 构建查询条件
  let query = "SELECT * FROM documents WHERE user_id = ?";
  let params = [userId];

  // 按文件类型筛选
  if (type && ["pdf", "excel", "word"].includes(type)) {
    query += " AND file_type = ?";
    params.push(type);
  }

  // 按文件名搜索
  if (keyword) {
    query += " AND original_name LIKE ?";
    params.push(`%${keyword}%`);
  }

  // 分页
  const offset = (page - 1) * pageSize;
  query += " ORDER BY upload_time DESC LIMIT ? OFFSET ?";
  params.push(parseInt(pageSize), parseInt(offset));

  // 查询文档列表
  db.all(query, params, async (err, documents) => {
    if (err) {
      return res
        .status(500)
        .json({ message: "获取文档列表失败", error: err.message });
    }

    // 查询总数（用于分页）
    db.get(
      `SELECT COUNT(*) as total FROM documents WHERE user_id = ? ${type ? "AND file_type = ?" : ""} ${keyword ? "AND original_name LIKE ?" : ""}`,
      params.slice(0, params.length - 2), // 去掉分页参数
      (countErr, countResult) => {
        if (countErr) {
          return res
            .status(500)
            .json({ message: "获取总数失败", error: countErr.message });
        }

        res.status(200).json({
          list: documents,
          pagination: {
            total: countResult.total,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            totalPages: Math.ceil(countResult.total / pageSize),
          },
        });
      },
    );
  });
};

// 获取文档详情（解析内容）
exports.getDocumentDetail = (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // 先验证文档归属
  db.get(
    "SELECT * FROM documents WHERE id = ? AND user_id = ?",
    [id, userId],
    async (err, doc) => {
      if (err) {
        return res
          .status(500)
          .json({ message: "获取文档信息失败", error: err.message });
      }

      if (!doc) {
        return res.status(404).json({ message: "文档不存在或无访问权限" });
      }

      // 构建绝对路径
      const absolutePath = path.join(projectRoot, doc.file_path);
      // 解析文档内容
      const parseResult = await parseFile(absolutePath);

      res.status(200).json({
        documentInfo: doc,
        content: parseResult,
      });
    },
  );
};

// 删除文档
exports.deleteDocument = (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // 先查询文档信息
  db.get(
    "SELECT * FROM documents WHERE id = ? AND user_id = ?",
    [id, userId],
    (err, doc) => {
      if (err) {
        return res
          .status(500)
          .json({ message: "获取文档信息失败", error: err.message });
      }

      if (!doc) {
        return res.status(404).json({ message: "文档不存在或无访问权限" });
      }

      // 删除数据库记录
      db.run("DELETE FROM documents WHERE id = ?", [id], (deleteErr) => {
        if (deleteErr) {
          return res
            .status(500)
            .json({ message: "删除文档记录失败", error: deleteErr.message });
        }

        // 构建绝对路径
        const absolutePath = path.join(projectRoot, doc.file_path);
        // 删除物理文件
        if (fs.existsSync(absolutePath)) {
          fs.unlinkSync(absolutePath);
        }

        res.status(200).json({ message: "文档删除成功" });
      });
    },
  );
};

// 批量删除文档
exports.batchDeleteDocuments = (req, res) => {
  const { ids } = req.body;
  const userId = req.user.id;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: "请提供要删除的文档ID列表" });
  }

  // 验证所有文档是否属于当前用户
  const placeholders = ids.map(() => "?").join(",");
  const query = `SELECT id, file_path FROM documents WHERE id IN (${placeholders}) AND user_id = ?`;
  const params = [...ids, userId];

  db.all(query, params, (err, docs) => {
    if (err) {
      return res
        .status(500)
        .json({ message: "获取文档信息失败", error: err.message });
    }

    if (docs.length !== ids.length) {
      return res.status(403).json({ message: "部分文档不存在或无访问权限" });
    }

    // 开始事务
    db.run("BEGIN TRANSACTION", (beginErr) => {
      if (beginErr) {
        return res
          .status(500)
          .json({ message: "开始事务失败", error: beginErr.message });
      }

      // 删除数据库记录
      const deleteQuery = `DELETE FROM documents WHERE id IN (${placeholders}) AND user_id = ?`;
      db.run(deleteQuery, params, (deleteErr) => {
        if (deleteErr) {
          db.run("ROLLBACK", () => {
            res
              .status(500)
              .json({ message: "删除文档记录失败", error: deleteErr.message });
          });
          return;
        }

        // 删除物理文件
        docs.forEach((doc) => {
          const absolutePath = path.join(projectRoot, doc.file_path);
          if (fs.existsSync(absolutePath)) {
            fs.unlinkSync(absolutePath);
          }
        });

        // 提交事务
        db.run("COMMIT", (commitErr) => {
          if (commitErr) {
            res
              .status(500)
              .json({ message: "提交事务失败", error: commitErr.message });
            return;
          }

          res.status(200).json({
            message: `成功删除 ${docs.length} 个文档`,
            deletedCount: docs.length,
          });
        });
      });
    });
  });
};

// 下载单个文档
exports.downloadDocument = (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  // 先验证文档归属
  db.get(
    "SELECT * FROM documents WHERE id = ? AND user_id = ?",
    [id, userId],
    (err, doc) => {
      if (err) {
        return res
          .status(500)
          .json({ message: "获取文档信息失败", error: err.message });
      }

      if (!doc) {
        return res.status(404).json({ message: "文档不存在或无访问权限" });
      }

      // 构建绝对路径
      const absolutePath = path.join(projectRoot, doc.file_path);

      // 检查文件是否存在
      if (!fs.existsSync(absolutePath)) {
        return res.status(404).json({ message: "文件不存在" });
      }

      // 设置响应头
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(doc.original_name)}"`,
      );
      res.setHeader("Content-Type", "application/octet-stream");
      res.setHeader("Content-Length", doc.file_size);

      // 发送文件
      const fileStream = fs.createReadStream(absolutePath);
      fileStream.pipe(res);

      fileStream.on("error", (err) => {
        console.error("文件读取失败:", err);
        res.status(500).json({ message: "文件读取失败", error: err.message });
      });
    },
  );
};

// 批量下载文档
exports.batchDownloadDocuments = (req, res) => {
  const { ids } = req.body;
  const userId = req.user.id;

  if (!ids || !Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ message: "请提供要下载的文档ID列表" });
  }

  // 验证所有文档是否属于当前用户
  const placeholders = ids.map(() => "?").join(",");
  const query = `SELECT id, original_name, file_path FROM documents WHERE id IN (${placeholders}) AND user_id = ?`;
  const params = [...ids, userId];

  db.all(query, params, (err, docs) => {
    if (err) {
      return res
        .status(500)
        .json({ message: "获取文档信息失败", error: err.message });
    }

    if (docs.length !== ids.length) {
      return res.status(403).json({ message: "部分文档不存在或无访问权限" });
    }

    // 如果只有一个文件，直接下载
    if (docs.length === 1) {
      const doc = docs[0];
      const absolutePath = path.join(projectRoot, doc.file_path);

      if (!fs.existsSync(absolutePath)) {
        return res.status(404).json({ message: "文件不存在" });
      }

      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${encodeURIComponent(doc.original_name)}"`,
      );
      res.setHeader("Content-Type", "application/octet-stream");

      const fileStream = fs.createReadStream(absolutePath);
      fileStream.pipe(res);

      return;
    }

    // 多个文件，生成 zip
    const zipFileName = `documents_${Date.now()}.zip`;
    const zipPath = path.join(tempDir, zipFileName);
    const output = fs.createWriteStream(zipPath);
    const archive = archiver("zip", {
      zlib: { level: 9 }, // 最高压缩级别
    });

    output.on("close", () => {
      console.log(`Zip文件创建成功，大小: ${archive.pointer()} 字节`);

      // 发送 zip 文件
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${zipFileName}"`,
      );
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Length", fs.statSync(zipPath).size);

      const zipStream = fs.createReadStream(zipPath);
      zipStream.pipe(res);

      // 下载完成后删除临时文件
      zipStream.on("end", () => {
        fs.unlinkSync(zipPath);
      });
    });

    archive.on("error", (err) => {
      console.error("Zip文件创建失败:", err);
      res.status(500).json({ message: "Zip文件创建失败", error: err.message });
      // 清理临时文件
      if (fs.existsSync(zipPath)) {
        fs.unlinkSync(zipPath);
      }
    });

    // 开始打包
    archive.pipe(output);

    // 添加文件到 zip
    docs.forEach((doc) => {
      const absolutePath = path.join(projectRoot, doc.file_path);
      if (fs.existsSync(absolutePath)) {
        archive.file(absolutePath, { name: doc.original_name });
      }
    });

    // 完成打包
    archive.finalize();
  });
};
