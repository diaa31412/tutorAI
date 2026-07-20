const express = require('express');
const router = express.Router();
const controller = require('../controllers/parentController');
const { requireAuth } = require('../middleware/auth');

router.post('/reports', requireAuth, controller.generateReport);
router.get('/reports', requireAuth, controller.listReports);

module.exports = router;
