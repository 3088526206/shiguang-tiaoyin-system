const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function checkAndResetAdmin() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  try {
    console.log('检查管理员账号...');
    
    const [users] = await connection.query('SELECT * FROM users WHERE username = ?', ['admin']);
    
    if (users.length === 0) {
      console.log('管理员账号不存在，正在创建...');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(
        'INSERT INTO users (username, password, role, status) VALUES (?, ?, 0, 1)',
        ['admin', hashedPassword]
      );
      console.log('✅ 管理员账号创建成功！');
      console.log('   用户名：admin');
      console.log('   密码：admin123');
    } else {
      console.log('管理员账号已存在，正在重置密码...');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(
        'UPDATE users SET password = ? WHERE username = ?',
        [hashedPassword, 'admin']
      );
      console.log('✅ 管理员密码重置成功！');
      console.log('   用户名：admin');
      console.log('   密码：admin123');
    }
    
  } catch (error) {
    console.error('❌ 操作失败：', error);
  } finally {
    await connection.end();
  }
}

checkAndResetAdmin();
