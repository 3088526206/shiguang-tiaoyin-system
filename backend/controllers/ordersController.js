const db = require('../config/database');
const logger = require('../services/logger');
const websocket = require('../services/websocket');

const getNextSequence = async () => {
  const today = new Date().toISOString().split('T')[0];
  
  const [rows] = await db.query(
    'SELECT * FROM sequence_numbers WHERE date = ? FOR UPDATE',
    [today]
  );
  
  let nextNumber;
  if (rows.length === 0) {
    nextNumber = 1;
    await db.query(
      'INSERT INTO sequence_numbers (current_number, date) VALUES (?, ?)',
      [nextNumber, today]
    );
  } else {
    nextNumber = rows[0].current_number + 1;
    await db.query(
      'UPDATE sequence_numbers SET current_number = ? WHERE date = ?',
      [nextNumber, today]
    );
  }
  
  const formattedNumber = String(nextNumber).padStart(3, '0');
  logger.info('Sequence generated:', { number: nextNumber, formatted: formattedNumber });
  
  websocket.broadcast('sequence:update', { 
    current_number: nextNumber, 
    formatted_number: formattedNumber 
  });
  
  return formattedNumber;
};

const getAll = async (req, res) => {
  try {
    const { tableId, status } = req.query;
    let sql = 'SELECT o.*, t.name as table_name FROM orders o LEFT JOIN tables t ON o.table_id = t.id WHERE 1=1';
    const params = [];
    if (tableId) {
      sql += ' AND o.table_id = ?';
      params.push(tableId);
    }
    if (status !== undefined && status !== '') {
      sql += ' AND o.status = ?';
      params.push(status);
    }
    sql += ' ORDER BY o.created_at DESC';
    const [rows] = await db.query(sql, params);
    logger.debug('Orders fetched successfully');
    res.json({ success: true, data: rows });
  } catch (error) {
    logger.error('Failed to fetch orders:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    const [orderRows] = await db.query(
      'SELECT o.*, t.name as table_name FROM orders o LEFT JOIN tables t ON o.table_id = t.id WHERE o.id = ?',
      [req.params.id]
    );
    if (orderRows.length === 0) {
      logger.warn('Order not found:', req.params.id);
      return res.status(404).json({ success: false, message: '订单不存在' });
    }
    const [itemRows] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
    res.json({ success: true, data: { ...orderRows[0], items: itemRows } });
  } catch (error) {
    logger.error('Failed to fetch order:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const create = async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const { table_id = null, takeaway = 0, items, remark = '' } = req.body;
    
    const today = new Date().toISOString().split('T')[0];
    const [seqRows] = await connection.query(
      'SELECT * FROM sequence_numbers WHERE date = ? FOR UPDATE',
      [today]
    );
    
    let nextNumber;
    if (seqRows.length === 0) {
      nextNumber = 1;
      await connection.query(
        'INSERT INTO sequence_numbers (current_number, date) VALUES (?, ?)',
        [nextNumber, today]
      );
    } else {
      nextNumber = seqRows[0].current_number + 1;
      await connection.query(
        'UPDATE sequence_numbers SET current_number = ? WHERE date = ?',
        [nextNumber, today]
      );
    }
    
    const order_no = String(nextNumber).padStart(3, '0');
    
    let total_amount = 0;
    for (const item of items) {
      total_amount += (Number(item.price) || 0) * (Number(item.quantity) || 1);
    }
    
    const [orderResult] = await connection.query(
      'INSERT INTO orders (order_no, table_id, takeaway, total_amount, remark, status) VALUES (?, ?, ?, ?, ?, 0)',
      [order_no, table_id, takeaway, total_amount, remark]
    );
    const orderId = orderResult.insertId;
    
    for (const item of items) {
      const price = Number(item.price) || 0;
      const quantity = Number(item.quantity) || 1;
      const subtotal = price * quantity;
      await connection.query(
        'INSERT INTO order_items (order_id, product_id, product_name, product_image, price, quantity, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [orderId, item.product_id, item.product_name || '', item.product_image || '', price, quantity, subtotal]
      );
    }
    
    await connection.commit();
    
    websocket.broadcast('sequence:update', { 
      current_number: nextNumber, 
      formatted_number: order_no 
    });
    
    const [orderData] = await db.query(
      'SELECT o.*, t.name as table_name FROM orders o LEFT JOIN tables t ON o.table_id = t.id WHERE o.id = ?',
      [orderId]
    );
    const [itemData] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    
    websocket.notifyOrderUpdate('created', { ...orderData[0], items: itemData });
    logger.info('Order created:', { orderId, order_no, total_amount });
    
    res.json({ success: true, data: { id: orderId, order_no, total_amount }, message: '订单创建成功' });
  } catch (error) {
    await connection.rollback();
    logger.error('Failed to create order:', error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
};

const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const [orderRows] = await db.query('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (orderRows.length === 0) {
      logger.warn('Order not found for status update:', req.params.id);
      return res.status(404).json({ success: false, message: '订单不存在' });
    }
    
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    
    const [orderData] = await db.query(
      'SELECT o.*, t.name as table_name FROM orders o LEFT JOIN tables t ON o.table_id = t.id WHERE o.id = ?',
      [req.params.id]
    );
    const [itemData] = await db.query('SELECT * FROM order_items WHERE order_id = ?', [req.params.id]);
    
    websocket.notifyOrderUpdate('updated', { ...orderData[0], items: itemData });
    logger.info('Order status updated:', { orderId: req.params.id, status });
    
    res.json({ success: true, message: '状态更新成功' });
  } catch (error) {
    logger.error('Failed to update order status:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAll,
  getById,
  create,
  updateStatus
};
