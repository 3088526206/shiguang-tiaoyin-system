const express = require('express');
const router = express.Router();
const sequenceController = require('../controllers/sequenceController');

router.get('/current', sequenceController.getCurrentSequence);
router.post('/next', sequenceController.getNextSequence);
router.post('/reset', sequenceController.resetSequence);
router.post('/set', sequenceController.setSequence);

module.exports = router;
