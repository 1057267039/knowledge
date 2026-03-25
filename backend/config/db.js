const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// 连接SQLite数据库
const db = new sqlite3.Database(path.resolve(__dirname, '../db.sqlite'), (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('成功连接到SQLite数据库');
    
    // 创建用户表（原有）
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) console.error('创建用户表失败:', err.message);
    });

    db.run(`CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      file_path TEXT NOT NULL,
      file_type TEXT NOT NULL, -- pdf/excel/word/other（修正：用--替代//）
      file_size INTEGER NOT NULL, -- 文件大小（字节）（修正：用--替代//）
      upload_time DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )`, (err) => {
      if (err) {
        console.error('创建文档表失败:', err.message);
      } else {
        console.log('创建文档表成功'); // 新增：验证创建成功
      }
    });
  }
});

module.exports = db;