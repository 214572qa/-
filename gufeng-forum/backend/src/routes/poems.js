import express from 'express';
import { pool } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// 列表（简单分页）
router.get('/', async (req, res) => {
  const page = Number(req.query.page || 1);
  const pageSize = 10;
  const offset = (page - 1) * pageSize;
  const userId = req.query.userId ? Number(req.query.userId) : null;
  try {
    const [rows] = userId
      ? await pool.query(
          `SELECT p.id, p.title, p.dynasty, p.author, p.tags, p.created_at, u.username,
                  SUBSTRING(p.content, 1, 150) AS summary
           FROM poems p JOIN users u ON p.user_id = u.id
           WHERE p.user_id = ?
           ORDER BY p.created_at DESC
           LIMIT ? OFFSET ?`, [userId, pageSize, offset]
        )
      : await pool.query(
          `SELECT p.id, p.title, p.dynasty, p.author, p.tags, p.created_at, u.username,
                  SUBSTRING(p.content, 1, 150) AS summary
           FROM poems p JOIN users u ON p.user_id = u.id
           ORDER BY p.created_at DESC
           LIMIT ? OFFSET ?`, [pageSize, offset]
        );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 详情
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [poems] = await pool.query(
      `SELECT p.id, p.title, p.content, p.dynasty, p.author, p.tags, p.created_at, p.user_id, u.username
       FROM poems p JOIN users u ON p.user_id = u.id WHERE p.id = ?`, [id]
    );
    if (poems.length === 0) return res.status(404).json({ message: '未找到诗词' });
    res.json({ poem: poems[0] });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 新增
router.post('/', authMiddleware, async (req, res) => {
  const { title, content, dynasty = '', author = '', tags = '' } = req.body;
  if (!title || !content) return res.status(400).json({ message: '标题与内容必填' });
  try {
    const [result] = await pool.query(
      'INSERT INTO poems (user_id, title, content, dynasty, author, tags) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.id, title, content, dynasty, author, tags]
    );
    res.json({ id: result.insertId });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新（仅作者）
router.put('/:id', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  const { title, content, dynasty = '', author = '', tags = '' } = req.body;
  try {
    const [rows] = await pool.query('SELECT user_id FROM poems WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ message: '未找到诗词' });
    if (rows[0].user_id !== req.user.id) return res.status(403).json({ message: '无权限' });

    await pool.query(
      'UPDATE poems SET title = ?, content = ?, dynasty = ?, author = ?, tags = ? WHERE id = ?',
      [title, content, dynasty, author, tags, id]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除（仅作者）
router.delete('/:id', authMiddleware, async (req, res) => {
  const id = Number(req.params.id);
  try {
    const [rows] = await pool.query('SELECT user_id FROM poems WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ message: '未找到诗词' });
    if (rows[0].user_id !== req.user.id) return res.status(403).json({ message: '无权限' });

    await pool.query('DELETE FROM poems WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
