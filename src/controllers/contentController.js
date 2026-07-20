const contentModel = require('../models/contentModel');
const ragService = require('../services/ragService');

async function listSubjects(req, res) {
  const subjects = await contentModel.getSubjects();
  return res.json(subjects);
}

async function listChapters(req, res) {
  const chapters = await contentModel.getChaptersBySubject(req.params.subjectId);
  return res.json(chapters);
}

async function listLessons(req, res) {
  const lessons = await contentModel.getLessonsByChapter(req.params.chapterId);
  return res.json(lessons);
}

async function listSources(req, res) {
  const sources = await contentModel.getSources();
  return res.json(sources);
}

async function createSource(req, res) {
  try {
    const { name, type, description } = req.body;
    const source = await contentModel.createSource({ name, type, description });
    return res.status(201).json(source);
  } catch (err) {
    return res.status(500).json({ error: 'تعذر إنشاء المصدر', details: err.message });
  }
}

/**
 * Admin/content-ingestion endpoint: adds one content chunk (with embedding) for a lesson.
 * Chunking strategy itself happens client-side/upstream per the subject's rules
 * (paragraphs for history, verse-by-verse for poetry, etc.) — this just stores one chunk.
 */
async function addContentChunk(req, res) {
  try {
    const { lesson_id, source_id, content, chunk_type, media_url, media_type } = req.body;
    const chunk = await ragService.ingestChunk({
      lesson_id, source_id, content, chunk_type, media_url, media_type,
    });
    return res.status(201).json(chunk);
  } catch (err) {
    return res.status(500).json({ error: 'تعذر إضافة المحتوى', details: err.message });
  }
}

module.exports = { listSubjects, listChapters, listLessons, listSources, createSource, addContentChunk };
