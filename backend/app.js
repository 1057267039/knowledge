const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// 导入路由
const authRoutes = require('./routes/authRoutes');
const documentRoutes = require('./routes/documentRoutes');

// 初始化应用
const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use((req, res, next) => {
  res.header('Access-Control-Expose-Headers', 'content-disposition');
  next();
});
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 路由配置
app.use('/api/auth', authRoutes);
app.use('/api/documents', documentRoutes);

// 测试接口
app.get('/', (req, res) => {
  res.json({ message: 'Express后端服务运行正常' });
});

// AI 知识库路由
const aiRoutes = require('./routes/aiRoutes');
// AI 对话 + 知识库路由
app.use('/api/ai', aiRoutes);

// 启动服务器
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});