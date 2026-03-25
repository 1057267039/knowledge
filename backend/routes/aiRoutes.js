const express = require('express');
const router = express.Router();
const multer = require('multer');
const upload = multer({ dest: 'uploads/' });
const { createKnowledgeBase, askAI, resetChat } = require('../services/aiService');
const fs = require('fs');
const pdfParse = require('pdf-parse');
const officeparser = require('officeparser');

// 解析文件
async function parseFile(filePath, originalName) {
  let text = '';
  try {
    if (originalName.endsWith('.pdf')) {
      const data = await pdfParse(fs.readFileSync(filePath));
      text = data.text || '';
    } else if (originalName.endsWith('.docx')) {
      text = await officeparser.parseOfficeAsync(filePath);
    } else if (originalName.endsWith('.txt')) {
      text = fs.readFileSync(filePath, 'utf8');
    }
  } catch (e) { }
  return text.substring(0, 25000);
}

// 上传文档
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ ok: false, msg: '请上传文件' });
    const text = await parseFile(req.file.path, req.file.originalname);
    fs.unlinkSync(req.file.path);
    if (!text) return res.status(400).json({ ok: false, msg: '文件解析失败' });
    createKnowledgeBase(text);
    res.json({ ok: true, msg: '文档已加载，可开始对话' });
  } catch (err) {
    res.status(500).json({ ok: false, msg: err.message });
  }
});

// 聊天（带记忆）
router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: '消息不能为空' });
    const answer = await askAI(message.trim());
    res.json({ answer });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'AI服务异常' });
  }
});

// 清空记忆
router.post('/clear', (req, res) => {
  resetChat();
  res.json({ ok: true, msg: '已清空对话记忆' });
});

module.exports = router;