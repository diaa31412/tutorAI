const express = require('express');
const router = express.Router();
const controller = require('../controllers/contentController');
const { requireAuth } = require('../middleware/auth');

router.get('/subjects', requireAuth, controller.listSubjects);
router.get('/subjects/:subjectId/chapters', requireAuth, controller.listChapters);
router.get('/chapters/:chapterId/lessons', requireAuth, controller.listLessons);
router.get('/sources', requireAuth, controller.listSources);
router.post('/sources', requireAuth, controller.createSource);
router.post('/content-chunks', requireAuth, controller.addContentChunk);

module.exports = router;
