import express from 'express';
import { pool } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// 列出当前用户的所有会话（含对方信息与最后一条消息）
router.get('/', authMiddleware, async (req, res) => {
  const userId = req.user.id;
  try {
    const [rows] = await pool.query(
      `SELECT 
         c.id,
         c.user1_id,
         c.user2_id,
         CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END AS other_user_id,
         u.username AS other_username,
         u.avatar AS other_avatar,
         (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_content,
         (SELECT created_at FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_time
       FROM conversations c
       JOIN users u ON u.id = CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END
       WHERE c.user1_id = ? OR c.user2_id = ?
       ORDER BY COALESCE(last_time, '1970-01-01') DESC`,
      [userId, userId, userId, userId]
    );
    res.json(rows);
  } catch (e) {
    console.error('List conversations error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 创建或获取与指定用户的会话
router.post('/', authMiddleware, async (req, res) => {
  const userId = req.user.id;
  const targetUserId = Number(req.body.targetUserId);
  if (!targetUserId || targetUserId === userId) {
    return res.status(400).json({ message: '目标用户无效' });
  }
  try {
    const a = Math.min(userId, targetUserId);
    const b = Math.max(userId, targetUserId);
    const [exist] = await pool.query('SELECT id FROM conversations WHERE user1_id = ? AND user2_id = ?', [a, b]);
    if (exist.length > 0) return res.json({ id: exist[0].id });
    const [result] = await pool.query('INSERT INTO conversations (user1_id, user2_id) VALUES (?, ?)', [a, b]);
    res.json({ id: result.insertId });
  } catch (e) {
    console.error('Create conversation error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

async function ensureMember(conversationId, userId) {
  const [rows] = await pool.query('SELECT user1_id, user2_id FROM conversations WHERE id = ?', [conversationId]);
  if (rows.length === 0) return { ok: false, status: 404, message: '会话不存在' };
  const c = rows[0];
  if (c.user1_id !== userId && c.user2_id !== userId) return { ok: false, status: 403, message: '无权访问此会话' };
  return { ok: true };
}

// 获取会话消息（简单分页）
router.get('/:id/messages', authMiddleware, async (req, res) => {
  const conversationId = Number(req.params.id);
  const userId = req.user.id;
  const limit = Math.min(Number(req.query.limit || 50), 100);
  const offset = Number(req.query.offset || 0);
  try {
    const membership = await ensureMember(conversationId, userId);
    if (!membership.ok) return res.status(membership.status).json({ message: membership.message });

    const [rows] = await pool.query(
      `SELECT m.id, m.sender_id, m.content, m.created_at,
              u.username AS sender_username, u.avatar AS sender_avatar
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = ?
       ORDER BY m.created_at ASC
       LIMIT ? OFFSET ?`,
      [conversationId, limit, offset]
    );
    res.json(rows);
  } catch (e) {
    console.error('List messages error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 发送消息
router.post('/:id/messages', authMiddleware, async (req, res) => {
  const conversationId = Number(req.params.id);
  const userId = req.user.id;
  const content = (req.body.content || '').trim();
  if (!content) return res.status(400).json({ message: '消息内容不能为空' });
  try {
    const membership = await ensureMember(conversationId, userId);
    if (!membership.ok) return res.status(membership.status).json({ message: membership.message });

    const [result] = await pool.query(
      'INSERT INTO messages (conversation_id, sender_id, content) VALUES (?, ?, ?)',
      [conversationId, userId, content]
    );
    const [rows] = await pool.query(
      `SELECT m.id, m.sender_id, m.content, m.created_at,
              u.username AS sender_username, u.avatar AS sender_avatar
       FROM messages m JOIN users u ON u.id = m.sender_id
       WHERE m.id = ?`,
      [result.insertId]
    );
    res.json(rows[0]);
  } catch (e) {
    console.error('Send message error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;