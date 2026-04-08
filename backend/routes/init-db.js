const express = require('express');
const router = express.Router();
const db = require('../config/database');
const logger = require('../services/logger');

router.get('/create-sequence-table', async (req, res) => {
  try {
    logger.info('开始创建序号表...');
    
    await db.query(`
      CREATE TABLE IF NOT EXISTS sequence_numbers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        current_number INT NOT NULL DEFAULT 0 COMMENT '当前序号',
        date DATE NOT NULL COMMENT '日期',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uk_date (date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='序号管理表'
    `);
    
    logger.info('序号表创建成功');
    
    await db.query(`
      INSERT INTO sequence_numbers (current_number, date) VALUES
      (0, CURDATE())
      ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP
    `);
    
    logger.info('初始序号数据插入成功');
    
    const [rows] = await db.query('SELECT * FROM sequence_numbers WHERE date = CURDATE()');
    
    res.json({
      success: true,
      message: '序号表创建成功！',
      data: rows[0]
    });
  } catch (error) {
    logger.error('创建序号表失败:', error);
    res.status(500).json({
      success: false,
      message: '创建失败',
      error: error.message
    });
  }
});

module.exports = router;
