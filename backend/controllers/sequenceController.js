const db = require('../config/database');
const logger = require('../services/logger');
const websocket = require('../services/websocket');

const getCurrentSequence = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await db.query(
      'SELECT * FROM sequence_numbers WHERE date = ?',
      [today]
    );
    
    let sequence;
    if (rows.length === 0) {
      const [result] = await db.query(
        'INSERT INTO sequence_numbers (current_number, date) VALUES (0, ?)',
        [today]
      );
      sequence = { id: result.insertId, current_number: 0, date: today };
    } else {
      sequence = rows[0];
    }
    
    const formattedNumber = String(sequence.current_number).padStart(3, '0');
    res.json({ 
      success: true, 
      data: { 
        ...sequence, 
        formatted_number: formattedNumber 
      } 
    });
  } catch (error) {
    logger.error('Failed to get sequence:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

const getNextSequence = async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    
    const today = new Date().toISOString().split('T')[0];
    
    const [rows] = await connection.query(
      'SELECT * FROM sequence_numbers WHERE date = ? FOR UPDATE',
      [today]
    );
    
    let nextNumber;
    if (rows.length === 0) {
      nextNumber = 1;
      await connection.query(
        'INSERT INTO sequence_numbers (current_number, date) VALUES (?, ?)',
        [nextNumber, today]
      );
    } else {
      nextNumber = rows[0].current_number + 1;
      await connection.query(
        'UPDATE sequence_numbers SET current_number = ? WHERE date = ?',
        [nextNumber, today]
      );
    }
    
    await connection.commit();
    
    const formattedNumber = String(nextNumber).padStart(3, '0');
    logger.info('Sequence generated:', { number: nextNumber, formatted: formattedNumber });
    
    websocket.broadcast('sequence:update', { 
      current_number: nextNumber, 
      formatted_number: formattedNumber 
    });
    
    res.json({ 
      success: true, 
      data: { 
        number: nextNumber, 
        formatted_number: formattedNumber 
      } 
    });
  } catch (error) {
    await connection.rollback();
    logger.error('Failed to generate sequence:', error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
};

const resetSequence = async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    
    const today = new Date().toISOString().split('T')[0];
    
    await connection.query(
      'UPDATE sequence_numbers SET current_number = 0 WHERE date = ?',
      [today]
    );
    
    await connection.query(
      'DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE DATE(created_at) = ?)',
      [today]
    );
    
    await connection.query(
      'DELETE FROM orders WHERE DATE(created_at) = ?',
      [today]
    );
    
    await connection.commit();
    
    logger.info('Sequence and orders reset to 0');
    
    websocket.broadcast('sequence:reset', { 
      current_number: 0, 
      formatted_number: '000' 
    });
    
    res.json({ 
      success: true, 
      message: '序号和订单记录已清零',
      data: { 
        current_number: 0, 
        formatted_number: '000' 
      } 
    });
  } catch (error) {
    await connection.rollback();
    logger.error('Failed to reset sequence:', error);
    res.status(500).json({ success: false, message: error.message });
  } finally {
    connection.release();
  }
};

const setSequence = async (req, res) => {
  try {
    const { number } = req.body;
    const today = new Date().toISOString().split('T')[0];
    
    if (number < 0 || !Number.isInteger(number)) {
      return res.status(400).json({ success: false, message: '序号必须是正整数' });
    }
    
    await db.query(
      'UPDATE sequence_numbers SET current_number = ? WHERE date = ?',
      [number, today]
    );
    
    const formattedNumber = String(number).padStart(3, '0');
    logger.info('Sequence set to:', { number, formatted: formattedNumber });
    
    websocket.broadcast('sequence:update', { 
      current_number: number, 
      formatted_number: formattedNumber 
    });
    
    res.json({ 
      success: true, 
      message: '序号已设置',
      data: { 
        current_number: number, 
        formatted_number: formattedNumber 
      } 
    });
  } catch (error) {
    logger.error('Failed to set sequence:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getCurrentSequence,
  getNextSequence,
  resetSequence,
  setSequence
};
