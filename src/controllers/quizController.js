const quizModel = require('../models/quizModel');
const contentModel = require('../models/contentModel');

async function getQuestions(req, res) {
  const questions = await quizModel.getQuestionsByLesson(req.params.lessonId);
  return res.json(questions);
}

async function submitAnswer(req, res) {
  try {
    const { question_id, answer } = req.body;

    const question = await quizModel.getQuestionById(question_id);
    if (!question) return res.status(404).json({ error: 'السؤال غير موجود' });

    let isCorrect = null;
    let score = null;
    let feedback = null;

    if (question.question_type === 'objective') {
      isCorrect = answer.trim() === question.correct_answer.trim();
      score = isCorrect ? 1 : 0;
    } else {
      // open_ended answers need model-based grading — left as a hook for now,
      // per the prompt this wasn't specified in detail
      feedback = 'سيتم تقييم هذا السؤال المفتوح قريباً';
    }

    const saved = await quizModel.recordAnswer({
      user_id: req.userId,
      question_id,
      answer,
      is_correct: isCorrect,
      score,
      feedback,
      answer_source: 'model_generated',
    });

    if (isCorrect !== null) {
      const lesson = await contentModel.getLessonById(question.lesson_id);
      // mastery is tracked per subject/chapter; walk up from lesson -> chapter -> subject
      // (lesson already carries chapter_id via the lessons table)
      const delta = isCorrect ? 0.1 : -0.15;
      // NOTE: requires chapter_id/subject_id resolved from the lesson;
      // left as a direct query here to avoid an extra round trip.
      const pool = require('../config/db');
      const { rows } = await pool.query(
        `SELECT c.subject_id, l.chapter_id FROM lessons l JOIN chapters c ON c.id = l.chapter_id WHERE l.id = $1`,
        [question.lesson_id]
      );
      if (rows[0]) {
        await quizModel.upsertMastery({
          user_id: req.userId,
          subject_id: rows[0].subject_id,
          chapter_id: rows[0].chapter_id,
          delta,
        });
      }
    }

    return res.json(saved);
  } catch (err) {
    return res.status(500).json({ error: 'حدث خطأ أثناء التقييم', details: err.message });
  }
}

async function getMasteryOverview(req, res) {
  const mastery = await quizModel.getMasteryForStudent(req.userId);
  return res.json(mastery);
}

module.exports = { getQuestions, submitAnswer, getMasteryOverview };
