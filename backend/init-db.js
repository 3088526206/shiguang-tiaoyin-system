const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDatabase() {
  console.log('开始初始化数据库...');
  
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true
  });

  try {
    const sql = `
-- 1. 分类表
CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL COMMENT '分类名称',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序权重',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='分类表';

-- 2. 酒品表
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL COMMENT '分类ID',
    name VARCHAR(100) NOT NULL COMMENT '酒品名称',
    description TEXT COMMENT '描述',
    image VARCHAR(255) COMMENT '图片URL',
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '价格',
    stock INT NOT NULL DEFAULT 0 COMMENT '库存',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：0-下架，1-上架',
    sort INT NOT NULL DEFAULT 0 COMMENT '排序权重',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category_id (category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='酒品表';

-- 3. 桌台表
CREATE TABLE IF NOT EXISTS tables (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL COMMENT '桌台名称',
    capacity INT NOT NULL DEFAULT 2 COMMENT '容纳人数',
    status TINYINT NOT NULL DEFAULT 0 COMMENT '状态：0-空闲，1-使用中',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='桌台表';

-- 4. 订单表
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_no VARCHAR(50) NOT NULL COMMENT '订单号',
    table_id INT COMMENT '桌台ID',
    takeaway TINYINT NOT NULL DEFAULT 0 COMMENT '是否外带：0-否，1-是',
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '订单总金额',
    status TINYINT NOT NULL DEFAULT 0 COMMENT '状态：0-待制作，1-制作中，2-已完成，3-已取消',
    remark VARCHAR(255) COMMENT '备注',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_table_id (table_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单表';

-- 5. 订单详情表
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    order_id INT NOT NULL COMMENT '订单ID',
    product_id INT NOT NULL COMMENT '酒品ID',
    product_name VARCHAR(100) NOT NULL COMMENT '酒品名称',
    product_image VARCHAR(255) COMMENT '酒品图片',
    price DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '单价',
    quantity INT NOT NULL DEFAULT 1 COMMENT '数量',
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '小计',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_order_id (order_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='订单详情表';

-- 6. 序号管理表
CREATE TABLE IF NOT EXISTS sequence_numbers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    current_number INT NOT NULL DEFAULT 0 COMMENT '当前序号',
    date DATE NOT NULL COMMENT '日期',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='序号管理表';

-- 7. 用户表
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE COMMENT '用户名',
    password VARCHAR(255) NOT NULL COMMENT '密码',
    role TINYINT NOT NULL DEFAULT 1 COMMENT '角色：0-管理员，1-员工',
    status TINYINT NOT NULL DEFAULT 1 COMMENT '状态：0-禁用，1-启用',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

-- 插入初始数据

-- 插入分类
INSERT IGNORE INTO categories (name, sort) VALUES
('经典系列', 1),
('特调系列', 2),
('无酒精系列', 3),
('季节限定', 4);

-- 插入示例酒品
INSERT IGNORE INTO products (category_id, name, description, price, stock, status, sort) VALUES
(1, '莫吉托', '清新的薄荷叶搭配青柠，经典永不过时', 38.00, 100, 1, 1),
(1, '长岛冰茶', '五种基酒的完美融合，微醺首选', 48.00, 100, 1, 2),
(2, '拾光特调', '本店招牌，神秘配方等你来尝', 58.00, 50, 1, 1),
(3, '蜜桃气泡水', '新鲜蜜桃搭配气泡，清爽甜蜜', 28.00, 100, 1, 1);

-- 插入示例桌台
INSERT IGNORE INTO tables (name, capacity, status) VALUES
('A1', 2, 0),
('A2', 2, 0),
('A3', 4, 0),
('B1', 6, 0),
('B2', 8, 0);

-- 插入序号管理（当前日期）
INSERT INTO sequence_numbers (current_number, date) VALUES
(0, CURDATE())
ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP;

-- 插入管理员用户（密码：admin123）
INSERT IGNORE INTO users (username, password, role, status) VALUES
('admin', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 0, 1);
    `;
    
    console.log('执行 SQL 脚本...');
    await connection.query(sql);
    
    console.log('✅ 数据库初始化成功！');
    console.log('');
    console.log('默认管理员账号：');
    console.log('  用户名：admin');
    console.log('  密码：admin123');
    
  } catch (error) {
    console.error('❌ 数据库初始化失败：', error.message);
  } finally {
    await connection.end();
  }
}

initDatabase();
