const contentModel = require('../models/contentModel');
const geminiService = require('./geminiService');

/**
 * Full RAG pipeline (per prompt section "منطق الـ RAG المطلوب تنفيذه"):
 * 1. If the student attached an image → go straight to Gemini vision (no RAG).
 * 2. Otherwise: embed the question → retrieve nearest chunks (optionally scoped
 *    to a preferred source/teacher) → generate a grounded answer.
 *
 * Returns { reply, answerSource } where answerSource matches the
 * student_answers.answer_source enum ('rag_direct' | 'model_generated') —
 * here we always return 'model_generated' since the LLM composes the final
 * text even when grounded in retrieved chunks; 'rag_direct' is reserved for
 * a future path that returns a chunk's content verbatim without generation.
 */
async function answerStudentQuestion({ lessonId, question, history, imageBase64, imageMimeType, preferredSourceId }) {
  if (imageBase64) {
    const reply = await geminiService.generateVisionResponse(question, imageBase64, imageMimeType);
    return { reply, answerSource: 'model_generated', usedChunks: [] };
  }

  const queryEmbedding = await geminiService.generateEmbedding(question);

  const chunks = await contentModel.findSimilarChunks({
    lessonId,
    queryEmbedding,
    preferredSourceId: preferredSourceId || null,
    topK: 4,
  });

  if (chunks.length === 0) {
    return {
      reply: 'ما لقيت محتوى كافي بهذا الدرس للإجابة على سؤالك، جرب تعيد صياغته أو اختر درساً آخر.',
      answerSource: 'model_generated',
      usedChunks: [],
    };
  }

  const curriculumContext = chunks
    .map((c) => `[مصدر: ${c.source_name}] ${c.content}`)
    .join('\n\n');

  const reply = await geminiService.generateTextResponse(question, curriculumContext, history);

  return { reply, answerSource: 'model_generated', usedChunks: chunks.map((c) => c.id) };
}

/**
 * Ingestion path: splits and stores new content per the prompt's chunking rules
 * (paragraph-level for history-type text, verse-by-verse for poetry, etc.)
 * The actual splitting strategy is passed in already-chunked from the caller
 * (content differs too much by subject to auto-split generically here) —
 * this function just handles embedding + storage for each chunk.
 */
async function ingestChunk({ lesson_id, source_id, content, chunk_type, media_url, media_type }) {
  const embedding = await geminiService.generateEmbedding(content);
  return contentModel.insertContentChunk({
    lesson_id,
    source_id,
    content,
    chunk_type,
    embedding,
    media_url,
    media_type,
  });
}

module.exports = { answerStudentQuestion, ingestChunk };
