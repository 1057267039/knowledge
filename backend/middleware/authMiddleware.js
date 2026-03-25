const jwt = require('jsonwebtoken');
require('dotenv').config();

// 验证用户是否登录
const authMiddleware = (req, res, next) => {
  // 从请求头获取token
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ message: '请先登录' });
  }

  try {
    // 验证token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // 将用户信息挂载到req上
    next();
  } catch (err) {
    return res.status(401).json({ message: 'token无效或已过期' });
  }
};

module.exports = authMiddleware;