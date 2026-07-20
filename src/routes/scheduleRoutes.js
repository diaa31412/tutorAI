const express = require('express');
const router = express.Router();
const controller = require('../controllers/scheduleController');
const { requireAuth } = require('../middleware/auth');

router.post('/schedules', requireAuth, controller.createSchedule);
router.get('/schedules', requireAuth, controller.listSchedules);
router.delete('/schedules/:id', requireAuth, controller.cancelSchedule);

router.post('/subscriptions', requireAuth, controller.createSubscription);
router.get('/subscriptions/status', requireAuth, controller.getSubscriptionStatus);

module.exports = router;
