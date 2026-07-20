const conversationModel = require('../models/conversationModel');
const contentModel = require('../models/contentModel');
const ragService = require('../services/ragService');

async function startConversation(req, res) {
  try {
    const { subject_id } = req.body;
    const conversation = await conversationModel.createConversation({
      user_id: req.userId,
      subject_id,
    });
    return res.status(201).json(conversation);
  } catch (err) {
    return res.status(500).json({ error: 'تعذر بدء المحادثة', details: err.message });
  }
}

/**
 * Sends a student message. Supports:
 * - plain text questions (routed through RAG, scoped to lesson_id)
 * - image attachments (routed directly to Gemini vision, per the prompt)
 * - optional preferred_source_id (student prefers a specific teacher's explanation)
 */
async function sendMessage(req, res) {
  try {
    const { conversation_id, lesson_id, content, image_base64, image_mime_type, preferred_source_id } = req.body;

    const conversation = await conversationModel.findConversationById(conversation_id);
    if (!conversation) return res.status(404).json({ error: 'المحادثة غير موجودة' });
    if (conversation.user_id !== req.userId) {
      return res.status(403).json({ error: 'غير مصرح لك بهذه المحادثة' });
    }

    await conversationModel.insertMessage({
      conversation_id,
      sender: 'user',
      content,
      media_url: null, // client should have already uploaded the image and can pass a media_url instead of base64 if preferred
    });

    const history = await conversationModel.getRecentMessages(conversation_id, 10);

    let lesson = null;
    if (lesson_id) lesson = await contentModel.getLessonById(lesson_id);

    const { reply, answerSource, usedChunks } = await ragService.answerStudentQuestion({
      lessonId: lesson ? lesson.id : null,
      question: content,
      history,
      imageBase64: image_base64 || null,
      imageMimeType: image_mime_type || null,
      preferredSourceId: preferred_source_id || null,
    });

    await conversationModel.insertMessage({ conversation_id, sender: 'assistant', content: reply });

    return res.json({ reply, answerSource, usedChunks });
  } catch (err) {
    return res.status(500).json({ error: 'حدث خطأ أثناء المعالجة', details: err.message });
  }
}

module.exports = { startConversation, sendMessage };
