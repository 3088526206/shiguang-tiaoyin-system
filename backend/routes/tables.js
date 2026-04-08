const express = require('express');
const router = express.Router();
const tablesController = require('../controllers/tablesController');

router.get('/', tablesController.getAll);
router.get('/:id', tablesController.getById);
router.post('/', tablesController.create);
router.put('/:id', tablesController.update);
router.delete('/:id', tablesController.delete);
router.patch('/:id/status', tablesController.updateStatus);

module.exports = router;
