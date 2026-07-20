const express = require('express');
const router = express.Router();
const controller = require('../controllers/quizController');
const { requireAuth } = require('../middleware/auth');

router.get('/lesson/:lessonId', requireAuth, controller.getQuestions);
router.post('/answer', requireAuth, controller.submitAnswer);
router.get('/mastery', requireAuth, controller.getMasteryOverview);

module.exports = router;
