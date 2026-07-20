const pool = require('../config/db');

// ---------- subjects / chapters / lessons ----------
async function getSubjects() {
  const { rows } = await pool.query('SELECT * FROM subjects ORDER BY name');
  return rows;
}

async function getChaptersBySubject(subjectId) {
  const { rows } = await pool.query(
    'SELECT * FROM chapters WHERE subject_id = $1 ORDER BY order_index',
    [subjectId]
  );
  return rows;
}

async function getLessonsByChapter(chapterId) {
  const { rows } = await pool.query(
    'SELECT * FROM lessons WHERE chapter_id = $1 ORDER BY order_index',
    [chapterId]
  );
  return rows;
}

async function getLessonById(lessonId) {
  const { rows } = await pool.query('SELECT * FROM lessons WHERE id = $1', [lessonId]);
  return rows[0] || null;
}

// ---------- sources ----------
async function getSources() {
  const { rows } = await pool.query('SELECT * FROM sources ORDER BY type, name');
  return rows;
}

async function createSource({ name, type, description }) {
  const { rows } = await pool.query(
    `INSERT INTO sources (name, type, description) VALUES ($1, $2, $3) RETURNING *`,
    [name, type, description || null]
  );
  return rows[0];
}

// ---------- content_chunks ----------
async function insertContentChunk({ lesson_id, source_id, content, chunk_type, embedding, media_url, media_type }) {
  const vectorLiteral = embedding ? `[${embedding.join(',')}]` : null;
  const { rows } = await pool.query(
    `INSERT INTO content_chunks (lesson_id, source_id, content, chunk_type, embedding, media_url, media_type)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, lesson_id, source_id, chunk_type, created_at`,
    [lesson_id, source_id, content, chunk_type, vectorLiteral, media_url || null, media_type || null]
  );
  return rows[0];
}

/**
 * Core RAG retrieval: nearest chunks by cosine similarity, scoped to a lesson.
 * Optionally filtered to a preferred source (a specific teacher or the curriculum itself).
 */
async function findSimilarChunks({ lessonId, queryEmbedding, preferredSourceId = null, topK = 4 }) {
  const vectorLiteral = `[${queryEmbedding.join(',')}]`;

  const params = [lessonId, vectorLiteral, topK];
  let sourceFilter = '';
  if (preferredSourceId) {
    params.splice(2, 0, preferredSourceId); // insert before topK
    sourceFilter = 'AND source_id = $3';
  }

  const topKParamIndex = preferredSourceId ? 4 : 3;

  const { rows } = await pool.query(
    `SELECT cc.id, cc.content, cc.chunk_type, cc.media_url, cc.media_type, s.name AS source_name, s.type AS source_type
     FROM content_chunks cc
     JOIN sources s ON s.id = cc.source_id
     WHERE cc.lesson_id = $1 ${sourceFilter}
     ORDER BY cc.embedding <=> $2
     LIMIT $${topKParamIndex}`,
    params
  );
  return rows;
}

module.exports = {
  getSubjects,
  getChaptersBySubject,
  getLessonsByChapter,
  getLessonById,
  getSources,
  createSource,
  insertContentChunk,
  findSimilarChunks,
};
