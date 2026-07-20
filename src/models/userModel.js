const pool = require('../config/db');

// ---------- users ----------
async function findUserByPhone(phoneNumber) {
  // phone lives on activation_codes; join to find the associated user
  const { rows } = await pool.query(
    `SELECT u.* FROM users u
     JOIN activation_codes ac ON ac.user_id = u.id
     WHERE ac.phone_number = $1
     ORDER BY ac.created_at DESC LIMIT 1`,
    [phoneNumber]
  );
  return rows[0] || null;
}

async function findUserById(id) {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

async function createUser({ name, email, role, grade_level, parent_id }) {
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, role, grade_level, parent_id)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [name, email || null, role, grade_level || null, parent_id || null]
  );
  return rows[0];
}

// ---------- activation_codes ----------
async function createActivationCode({ user_id, phone_number, code, expires_at }) {
  const { rows } = await pool.query(
    `INSERT INTO activation_codes (user_id, phone_number, code, channel, status, expires_at)
     VALUES ($1, $2, $3, 'whatsapp', 'pending', $4) RETURNING *`,
    [user_id, phone_number, code, expires_at]
  );
  return rows[0];
}

async function findLatestActivationCode(userId) {
  const { rows } = await pool.query(
    `SELECT * FROM activation_codes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

async function countRecentAttempts(userId, sinceMinutes = 15) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS attempts FROM activation_codes
     WHERE user_id = $1 AND created_at > now() - ($2 || ' minutes')::interval`,
    [userId, sinceMinutes]
  );
  return rows[0].attempts;
}

async function markActivationVerified(id) {
  await pool.query(`UPDATE activation_codes SET status = 'verified' WHERE id = $1`, [id]);
}

async function expireActivationCode(id) {
  await pool.query(`UPDATE activation_codes SET status = 'expired' WHERE id = $1`, [id]);
}

// ---------- subscriptions ----------
async function getActiveSubscription(userId) {
  const { rows } = await pool.query(
    `SELECT * FROM subscriptions
     WHERE user_id = $1 AND status = 'active' AND end_date >= CURRENT_DATE
     ORDER BY end_date DESC LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

async function createSubscription({ user_id, plan_type, start_date, end_date }) {
  const { rows } = await pool.query(
    `INSERT INTO subscriptions (user_id, plan_type, start_date, end_date, status)
     VALUES ($1, $2, $3, $4, 'active') RETURNING *`,
    [user_id, plan_type, start_date, end_date]
  );
  return rows[0];
}

module.exports = {
  findUserByPhone,
  findUserById,
  createUser,
  createActivationCode,
  findLatestActivationCode,
  countRecentAttempts,
  markActivationVerified,
  expireActivationCode,
  getActiveSubscription,
  createSubscription,
};
