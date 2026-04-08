const db = require('../config/database');

const getAll = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM tables ORDER BY name ASC');
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM tables WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: '桌台不存在' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const create = async (req, res) => {
  try {
    const { name, capacity = 2, status = 0 } = req.body;
    const [result] = await db.query('INSERT INTO tables (name, capacity, status) VALUES (?, ?, ?)', [name, capacity, status]);
    res.json({ success: true, data: { id: result.insertId, name, capacity, status } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const update = async (req, res) => {
  try {
    const { name, capacity } = req.body;
    await db.query('UPDATE tables SET name = ?, capacity = ? WHERE id = ?', [name, capacity, req.params.id]);
    res.json({ success: true, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE tables SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: '状态更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteById = async (req, res) => {
  try {
    await db.query('DELETE FROM tables WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateStatus,
  delete: deleteById
};
