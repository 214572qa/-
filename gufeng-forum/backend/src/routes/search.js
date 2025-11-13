import express from 'express';
import { pool } from '../db.js';

const router = express.Router();

// 全局搜索（帖子 + 诗词）
router.get('/', async (req, res) => {
  const keyword = req.query.q || '';
  const page = Number(req.query.page || 1);
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  if (!keyword.trim()) {
    return res.json({ posts: [], poems: [], total: 0 });
  }

  try {
    const searchPattern = `%${keyword}%`;

    // 搜索帖子（标题、内容、标签）
    const [posts] = await pool.query(
      `SELECT p.id, p.title, p.tags, p.created_at, u.username,
              SUBSTRING(p.content, 1, 150) AS summary
       FROM posts p 
       JOIN users u ON p.user_id = u.id
       WHERE p.title LIKE ? OR p.content LIKE ? OR p.tags LIKE ?
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [searchPattern, searchPattern, searchPattern, pageSize, offset]
    );

    // 搜索诗词（标题、内容、作者、朝代、标签）
    const [poems] = await pool.query(
      `SELECT p.id, p.title, p.dynasty, p.author, p.tags, p.created_at, u.username,
              SUBSTRING(p.content, 1, 100) AS summary
       FROM poems p 
       JOIN users u ON p.user_id = u.id
       WHERE p.title LIKE ? OR p.content LIKE ? OR p.author LIKE ? OR p.dynasty LIKE ? OR p.tags LIKE ?
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, pageSize, offset]
    );

    res.json({
      posts,
      poems,
      total: posts.length + poems.length,
      keyword
    });
  } catch (e) {
    console.error('Search error:', e);
    res.status(500).json({ message: '搜索失败' });
  }
});

// 仅搜索帖子
router.get('/posts', async (req, res) => {
  const keyword = req.query.q || '';
  const page = Number(req.query.page || 1);
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  if (!keyword.trim()) {
    return res.json([]);
  }

  try {
    const searchPattern = `%${keyword}%`;
    const [rows] = await pool.query(
      `SELECT p.id, p.title, p.tags, p.created_at, u.username,
              SUBSTRING(p.content, 1, 150) AS summary
       FROM posts p 
       JOIN users u ON p.user_id = u.id
       WHERE p.title LIKE ? OR p.content LIKE ? OR p.tags LIKE ?
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [searchPattern, searchPattern, searchPattern, pageSize, offset]
    );
    res.json(rows);
  } catch (e) {
    console.error('Search posts error:', e);
    res.status(500).json({ message: '搜索失败' });
  }
});

// 仅搜索诗词
router.get('/poems', async (req, res) => {
  const keyword = req.query.q || '';
  const page = Number(req.query.page || 1);
  const pageSize = 20;
  const offset = (page - 1) * pageSize;

  if (!keyword.trim()) {
    return res.json([]);
  }

  try {
    const searchPattern = `%${keyword}%`;
    const [rows] = await pool.query(
      `SELECT p.id, p.title, p.dynasty, p.author, p.tags, p.created_at, u.username,
              SUBSTRING(p.content, 1, 100) AS summary
       FROM poems p 
       JOIN users u ON p.user_id = u.id
       WHERE p.title LIKE ? OR p.content LIKE ? OR p.author LIKE ? OR p.dynasty LIKE ? OR p.tags LIKE ?
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [searchPattern, searchPattern, searchPattern, searchPattern, searchPattern, pageSize, offset]
    );
    res.json(rows);
  } catch (e) {
    console.error('Search poems error:', e);
    res.status(500).json({ message: '搜索失败' });
  }
});

export default router;
