const pool = require('../config/db');

async function getQuestionsByLesson(lessonId) {
  const { rows } = await pool.query(
    `SELECT id, question, question_type FROM quiz_questions WHERE lesson_id = $1`,
    [lessonId]
  );
  return rows;
}

async function getQuestionById(id) {
  const { rows } = await pool.query('SELECT * FROM quiz_questions WHERE id = $1', [id]);
  return rows[0] || null;
}

async function recordAnswer({ user_id, question_id, answer, is_correct, score, feedback, answer_source }) {
  const { rows } = await pool.query(
    `INSERT INTO student_answers (user_id, question_id, answer, is_correct, score, feedback, answer_source)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [user_id, question_id, answer, is_correct, score, feedback, answer_source]
  );
  return rows[0];
}

async function upsertMastery({ user_id, subject_id, chapter_id, delta }) {
  const { rows } = await pool.query(
    `INSERT INTO topic_mastery (user_id, subject_id, chapter_id, mastery_score, updated_at)
     VALUES ($1, $2, $3, LEAST(1, GREATEST(0, 0.5 + $4)), now())
     ON CONFLICT (user_id, subject_id, chapter_id)
     DO UPDATE SET
       mastery_score = LEAST(1, GREATEST(0, topic_mastery.mastery_score + $4)),
       updated_at = now()
     RETURNING *`,
    [user_id, subject_id, chapter_id || null, delta]
  );
  return rows[0];
}

async function getMasteryForStudent(userId) {
  const { rows } = await pool.query(
    `SELECT tm.*, s.name AS subject_name, c.title AS chapter_title
     FROM topic_mastery tm
     JOIN subjects s ON s.id = tm.subject_id
     LEFT JOIN chapters c ON c.id = tm.chapter_id
     WHERE tm.user_id = $1
     ORDER BY tm.mastery_score ASC`,
    [userId]
  );
  return rows;
}

module.exports = {
  getQuestionsByLesson,
  getQuestionById,
  recordAnswer,
  upsertMastery,
  getMasteryForStudent,
};
