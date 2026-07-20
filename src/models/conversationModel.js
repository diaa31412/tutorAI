const pool = require('../config/db');

async function createConversation({ user_id, subject_id }) {
  const { rows } = await pool.query(
    `INSERT INTO conversations (user_id, subject_id) VALUES ($1, $2) RETURNING *`,
    [user_id, subject_id]
  );
  return rows[0];
}

async function findConversationById(id) {
  const { rows } = await pool.query('SELECT * FROM conversations WHERE id = $1', [id]);
  return rows[0] || null;
}

async function insertMessage({ conversation_id, sender, content, media_url }) {
  const { rows } = await pool.query(
    `INSERT INTO messages (conversation_id, sender, content, media_url)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [conversation_id, sender, content, media_url || null]
  );
  return rows[0];
}

async function getRecentMessages(conversationId, limit = 10) {
  const { rows } = await pool.query(
    `SELECT sender, content FROM messages
     WHERE conversation_id = $1
     ORDER BY created_at DESC LIMIT $2`,
    [conversationId, limit]
  );
  return rows.reverse(); // chronological order
}

module.exports = { createConversation, findConversationById, insertMessage, getRecentMessages };
