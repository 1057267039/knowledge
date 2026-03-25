const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// 注册用户
exports.register = (req, res) => {
  const { username, email, password } = req.body;

  // 验证必填字段
  if (!username || !email || !password) {
    return res.status(400).json({ message: '所有字段都是必填的' });
  }

  // 加密密码
  const salt = bcrypt.genSaltSync(10);
  const hashedPassword = bcrypt.hashSync(password, salt);

  // 插入用户数据
  db.run(
    `INSERT INTO users (username, email, password) VALUES (?, ?, ?)`,
    [username, email, hashedPassword],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ message: '用户名或邮箱已存在' });
        }
        return res.status(500).json({ message: '服务器错误', error: err.message });
      }
      res.status(201).json({ 
        message: '注册成功', 
        userId: this.lastID 
      });
    }
  );
};

// 用户登录
exports.login = (req, res) => {
  const { email, password } = req.body;

  // 验证必填字段
  if (!email || !password) {
    return res.status(400).json({ message: '邮箱和密码都是必填的' });
  }

  // 查询用户
  db.get(`SELECT * FROM users WHERE email = ?`, [email], (err, user) => {
    if (err) {
      return res.status(500).json({ message: '服务器错误', error: err.message });
    }

    // 检查用户是否存在
    if (!user) {
      return res.status(401).json({ message: '邮箱或密码错误' });
    }

    // 验证密码
    const isPasswordValid = bcrypt.compareSync(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: '邮箱或密码错误' });
    }

    // 生成JWT令牌
    const token = jwt.sign(
      { id: user.id, email: user.email, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  });
};