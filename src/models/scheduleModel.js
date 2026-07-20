const pool = require('../config/db');

async function createSchedule({ user_id, subject_id, target_date }) {
  const { rows } = await pool.query(
    `INSERT INTO study_schedules (user_id, subject_id, target_date, is_active)
     VALUES ($1, $2, $3, TRUE) RETURNING *`,
    [user_id, subject_id, target_date]
  );
  return rows[0];
}

async function getActiveSchedules(userId) {
  const { rows } = await pool.query(
    `SELECT ss.*, s.name AS subject_name FROM study_schedules ss
     JOIN subjects s ON s.id = ss.subject_id
     WHERE ss.user_id = $1 AND ss.is_active = TRUE
     ORDER BY ss.target_date ASC`,
    [userId]
  );
  return rows;
}

async function deactivateSchedule(id) {
  await pool.query(`UPDATE study_schedules SET is_active = FALSE WHERE id = $1`, [id]);
}

module.exports = { createSchedule, getActiveSchedules, deactivateSchedule };
