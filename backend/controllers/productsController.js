const db = require('../config/database');
const logger = require('../services/logger');
const websocket = require('../services/websocket');

const getAll = async (req, res) => {
  try {
    const { categoryId } = req.query;
    let sql = 'SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE 1=1';
    const params = [];
    if (categoryId) {
      sql += ' AND p.category_id = ?';
      params.push(categoryId);
    }
    sql += ' ORDER BY p.sort ASC';
    const [rows] = await db.query(sql, params);
    logger.debug('Products fetched successfully');
    res.json({ success: true, data: rows });
  } catch (error) {
    logger.error('Failed to fetch products:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?', [req.params.id]);
    if (rows.length === 0) {
      logger.warn('Product not found:', req.params.id);
      return res.status(404).json({ success: false, message: '酒品不存在' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    logger.error('Failed to fetch product:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const create = async (req, res) => {
  try {
    const { category_id, name, description, image, price, stock, status = 1, sort = 0 } = req.body;
    const [result] = await db.query(
      'INSERT INTO products (category_id, name, description, image, price, stock, status, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [category_id, name, description, image, price, stock, status, sort]
    );
    const newProduct = { id: result.insertId, ...req.body };
    logger.info('Product created:', newProduct);
    
    const [productData] = await db.query('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?', [result.insertId]);
    websocket.notifyProductUpdate('created', productData[0]);
    
    res.json({ success: true, data: newProduct, message: '酒品创建成功' });
  } catch (error) {
    logger.error('Failed to create product:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const update = async (req, res) => {
  try {
    const { category_id, name, description, image, price, stock, status, sort } = req.body;
    await db.query(
      'UPDATE products SET category_id = ?, name = ?, description = ?, image = ?, price = ?, stock = ?, status = ?, sort = ? WHERE id = ?',
      [category_id, name, description, image, price, stock, status, sort, req.params.id]
    );
    logger.info('Product updated:', req.params.id);
    
    const [productData] = await db.query('SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.id = ?', [req.params.id]);
    websocket.notifyProductUpdate('updated', productData[0]);
    
    res.json({ success: true, message: '酒品更新成功' });
  } catch (error) {
    logger.error('Failed to update product:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteById = async (req, res) => {
  try {
    const productId = req.params.id;
    await db.query('DELETE FROM products WHERE id = ?', [productId]);
    logger.info('Product deleted:', productId);
    websocket.notifyProductUpdate('deleted', { id: productId });
    res.json({ success: true, message: '酒品删除成功' });
  } catch (error) {
    logger.error('Failed to delete product:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  delete: deleteById
};
