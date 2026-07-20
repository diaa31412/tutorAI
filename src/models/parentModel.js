const pool = require('../config/db');

/**
 * Builds a report by aggregating topic_mastery + student_answers for a period —
 * NOT a raw data dump, per the design note in the prompt.
 */
async function buildReportData(studentId, periodStart, periodEnd) {
  const { rows: masteryRows } = await pool.query(
    `SELECT s.name AS subject_name, tm.mastery_score
     FROM topic_mastery tm
     JOIN subjects s ON s.id = tm.subject_id
     WHERE tm.user_id = $1 AND tm.updated_at BETWEEN $2 AND $3`,
    [studentId, periodStart, periodEnd]
  );

  const { rows: answerStats } = await pool.query(
    `SELECT
       COUNT(*)::int AS total_answers,
       COUNT(*) FILTER (WHERE is_correct = TRUE)::int AS correct_answers
     FROM student_answers
     WHERE user_id = $1 AND answered_at BETWEEN $2 AND $3`,
    [studentId, periodStart, periodEnd]
  );

  return { masteryRows, answerStats: answerStats[0] };
}

async function saveReport({ parent_id, student_id, period_start, period_end, summary }) {
  const { rows } = await pool.query(
    `INSERT INTO parent_reports (parent_id, student_id, period_start, period_end, summary)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [parent_id, student_id, period_start, period_end, summary]
  );
  return rows[0];
}

async function getReportsForParent(parentId) {
  const { rows } = await pool.query(
    `SELECT * FROM parent_reports WHERE parent_id = $1 ORDER BY sent_at DESC`,
    [parentId]
  );
  return rows;
}

module.exports = { buildReportData, saveReport, getReportsForParent };
