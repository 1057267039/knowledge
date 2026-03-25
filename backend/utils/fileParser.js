const fs = require("fs");
const path = require("path");
// 修复：pdf-parse 正确导入方式
const pdfParse = require("pdf-parse"); // PDF解析
const xlsx = require("xlsx"); // Excel解析
const mammoth = require("mammoth"); // Word解析

// 解析PDF文件（已修复）
const parsePDF = async (filePath) => {
  try {
    console.log("开始解析PDF文件:", filePath);
    const dataBuffer = fs.readFileSync(filePath);
    console.log("PDF文件读取成功，大小:", dataBuffer.length, "字节");

    // 正确调用方式
    const pdfData = await pdfParse(dataBuffer);

    console.log("PDF解析成功，页数:", pdfData.numpages);

    return {
      text: pdfData.text,
      numPages: pdfData.numpages,
      info: pdfData.info,
    };
  } catch (err) {
    console.error("PDF解析失败:", err);
    return {
      text: "",
      numPages: 0,
      info: {},
      error: `PDF解析失败: ${err.message}`
    };
  }
};

const parseImage = async (filePath) => {
  try {
    const stats = fs.statSync(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const size = stats.size;

    return {
      type: "image",
      ext: ext.slice(1),
      size: size,
      sizeFormatted:
        size < 1024
          ? `${size} B`
          : size < 1024 * 1024
            ? `${(size / 1024).toFixed(2)} KB`
            : `${(size / 1024 / 1024).toFixed(2)} MB`,
      path: filePath,
    };
  } catch (err) {
    console.error("图片解析失败:", err);
    return { type: "image", error: "获取图片信息失败" };
  }
};
// 解析Excel文件（修复：内容不全、丢失行列问题）
const parseExcel = async (filePath) => {
  try {
    const workbook = xlsx.readFile(filePath);
    const sheetNames = workbook.SheetNames;
    const sheets = {};

    sheetNames.forEach((name) => {
      const worksheet = workbook.Sheets[name];
      // 🔥 关键修复：使用 sheet_to_html 或 配置 header:none 读取全部数据
      // 方案1：读取所有单元格（包括空单元格，无表头也能正常显示）
      sheets[name] = xlsx.utils.sheet_to_json(worksheet, {
        header: 1,        // 按行数组输出 [ [行1], [行2] ]
        defval: "",       // 空单元格填充空字符串
        blankrows: true   // 保留空白行
      });
    });

    return {
      sheets,
      sheetNames,
      totalSheets: sheetNames.length,
    };
  } catch (err) {
    console.error("Excel解析失败:", err);
    return { sheets: {}, error: "Excel解析失败" };
  }
};

// 解析Word文件
const parseWord = async (filePath) => {
  try {
    const data = fs.readFileSync(filePath);
    const result = await mammoth.extractRawText({ buffer: data });
    return {
      text: result.value,
      warnings: result.warnings,
    };
  } catch (err) {
    console.error("Word解析失败:", err);
    return { text: "", error: "Word解析失败" };
  }
};

// 根据文件类型解析
const parseFile = async (filePath) => {
  const normalizedPath = filePath.replace(/\\/g, '/');
  
  if (!fs.existsSync(normalizedPath)) {
    console.error("文件不存在:", normalizedPath);
    return { text: "", error: "文件不存在" };
  }
  
  const ext = path.extname(normalizedPath).toLowerCase();
  let result = {};

  if ([".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp"].includes(ext)) {
    result = await parseImage(normalizedPath);
  } else {
    switch (ext) {
      case ".pdf":
        result = await parsePDF(normalizedPath);
        break;
      case ".xlsx":
      case ".xls":
        result = await parseExcel(normalizedPath);
        break;
      case ".docx":
      case ".doc":
        result = await parseWord(normalizedPath);
        break;
      default:
        result = { text: "", error: "暂不支持的文件类型" };
    }
  }
  return {
    ...result,
    ext,
    filename: path.basename(normalizedPath),
  };
};

module.exports = { parseFile, parsePDF, parseExcel, parseWord, parseImage };