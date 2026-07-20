const express = require('express');
const router = express.Router();
const controller = require('../controllers/chatController');
const { requireAuth, requireActiveSubscription } = require('../middleware/auth');
const { chatRateLimiter } = require('../middleware/rateLimiter');

router.post('/start', requireAuth, requireActiveSubscription, controller.startConversation);
router.post('/message', requireAuth, requireActiveSubscription, chatRateLimiter, controller.sendMessage);

module.exports = router;
