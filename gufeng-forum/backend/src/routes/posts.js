import express from 'express';
import { pool } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';
import { postRules } from '../utils/validate.js';
import { validationResult } from 'express-validator';

const router = express.Router();

// 获取帖子列表（简单分页）
router.get('/', async (req, res) => {
  const page = Number(req.query.page || 1);
  const pageSize = 10;
  const offset = (page - 1) * pageSize;
  const userId = req.query.userId ? Number(req.query.userId) : null;
  try {
    const [rows] = userId
      ? await pool.query(
          `SELECT p.id, p.title, p.tags, p.created_at, u.username,
                  SUBSTRING(p.content, 1, 150) AS summary
           FROM posts p JOIN users u ON p.user_id = u.id
           WHERE p.user_id = ?
           ORDER BY p.created_at DESC
           LIMIT ? OFFSET ?`, [userId, pageSize, offset]
        )
      : await pool.query(
          `SELECT p.id, p.title, p.tags, p.created_at, u.username,
                  SUBSTRING(p.content, 1, 150) AS summary
           FROM posts p JOIN users u ON p.user_id = u.id
           ORDER BY p.created_at DESC
           LIMIT ? OFFSET ?`, [pageSize, offset]
        );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取帖子详情
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [posts] = await pool.query(
      `SELECT p.id, p.title, p.content, p.tags, p.created_at, p.user_id, u.username
       FROM posts p JOIN users u ON p.user_id = u.id WHERE p.id = ?`, [id]
    );
    if (posts.length === 0) return res.status(404).json({ message: '未找到帖子' });

    const [comments] = await pool.query(
      `SELECT c.id, c.content, c.created_at, u.username
       FROM comments c JOIN users u ON c.user_id = u.id WHERE c.target_type = 'post' AND c.target_id = ? ORDER BY c.created_at ASC`, [id]
    );
    res.json({ post: posts[0], comments });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 发布帖子
router.post('/', authMiddleware, postRules, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { title, content, tags } = req.body;
  try {
    const [result] = await pool.query(
      'INSERT INTO posts (user_id, title, content, tags) VALUES (?, ?, ?, ?)',
      [req.user.id, title, content, tags || '']
    );
    res.json({ id: result.insertId });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新帖子（仅作者）
router.put('/:id', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const { title, content, tags = '' } = req.body;
  try {
    const [rows] = await pool.query('SELECT user_id FROM posts WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ message: '未找到帖子' });
    if (rows[0].user_id !== req.user.id) return res.status(403).json({ message: '无权限' });

    await pool.query('UPDATE posts SET title = ?, content = ?, tags = ? WHERE id = ?', [title, content, tags, id]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除帖子（仅作者）
router.delete('/:id', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [rows] = await pool.query('SELECT user_id FROM posts WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ message: '未找到帖子' });
    if (rows[0].user_id !== req.user.id) return res.status(403).json({ message: '无权限' });

    await pool.query('DELETE FROM posts WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
