const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const authMiddleware = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// 所有文档接口都需要登录验证
router.use(authMiddleware);

// 上传文档
router.post('/upload', upload.single('file'), documentController.uploadDocument);

// 获取文档列表
router.get('/list', documentController.getDocumentList);

// 获取文档详情（解析内容）
router.get('/:id', documentController.getDocumentDetail);

// 删除文档
router.delete('/:id', documentController.deleteDocument);

// 批量删除文档
router.delete('/batch/delete', documentController.batchDeleteDocuments);

// 下载单个文档
router.get('/download/:id', documentController.downloadDocument);

// 批量下载文档
router.post('/batch/download', documentController.batchDownloadDocuments);

module.exports = router;