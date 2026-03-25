const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 创建上传目录（按文件类型分类）
const createUploadDir = (type) => {
  const baseDir = path.resolve(__dirname, '../uploads');
  const dir = path.join(baseDir, type);
  if (!fs.existsSync(baseDir)) fs.mkdirSync(baseDir);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);
  return dir;
};

// 配置multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // 根据文件类型分配存储目录
    const ext = path.extname(file.originalname).toLowerCase();
    let type = 'other';
    if (ext === '.pdf') type = 'pdf';
    else if (['.xlsx', '.xls'].includes(ext)) type = 'excel';
    else if (['.docx', '.doc'].includes(ext)) type = 'word';
    else if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'].includes(ext)) type = 'images';
    
    const dir = createUploadDir(type);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // 生成唯一文件名（时间戳+原文件名）
    const uniqueName = `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`;
    cb(null, uniqueName);
  }
});

// 文件类型过滤
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
    'application/vnd.ms-excel', // xls
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
    'application/msword', // doc
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/bmp',
    'image/webp'
  ];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('仅支持PDF、Excel、Word文件, 图片'), false);
  }
};

// 配置上传限制（单个文件最大10MB）
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 20 * 1024 * 1024 }
});

module.exports = upload;