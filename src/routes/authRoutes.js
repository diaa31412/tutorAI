const express = require('express');
const router = express.Router();
const { requestActivationCode, verifyActivationCode } = require('../controllers/authController');
const { requestCodeLimiter, verifyAttemptLimiter } = require('../middleware/rateLimiter');

router.post('/request-code', requestCodeLimiter, requestActivationCode);
router.post('/verify-code', verifyAttemptLimiter, verifyActivationCode);

module.exports = router;
