import express from 'express';
import { pool } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// 获取某用户在某类型下的收藏目标ID列表（用于个人中心）
router.get('/:targetType/favorites', async (req, res) => {
  const targetType = req.params.targetType; // 'post' | 'poem'
  const userId = req.query.userId ? Number(req.query.userId) : null;
  if (!['post', 'poem'].includes(targetType)) return res.status(400).json({ message: '参数错误' });
  if (!userId) return res.status(400).json({ message: '缺少userId' });
  try {
    const [rows] = await pool.query(
      `SELECT target_id FROM reactions WHERE user_id = ? AND target_type = ? AND type = 'favorite' ORDER BY created_at DESC`,
      [userId, targetType]
    );
    res.json(rows.map(r => r.target_id));
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取某目标的互动统计
router.get('/:targetType/:targetId/stats', async (req, res) => {
  const targetType = req.params.targetType; // 'post' | 'poem'
  const targetId = Number(req.params.targetId);
  if (!['post', 'poem'].includes(targetType)) return res.status(400).json({ message: '参数错误' });
  try {
    const [rows] = await pool.query(
      `SELECT type, COUNT(*) as cnt FROM reactions WHERE target_type = ? AND target_id = ? GROUP BY type`,
      [targetType, targetId]
    );
    const stats = { like: 0, dislike: 0, favorite: 0 };
    for (const r of rows) stats[r.type] = Number(r.cnt);
    res.json(stats);
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 当前用户对某目标的互动状态
router.get('/:targetType/:targetId/mine', authMiddleware, async (req, res) => {
  const targetType = req.params.targetType;
  const targetId = Number(req.params.targetId);
  if (!['post', 'poem'].includes(targetType)) return res.status(400).json({ message: '参数错误' });
  try {
    const [rows] = await pool.query(
      `SELECT type FROM reactions WHERE user_id = ? AND target_type = ? AND target_id = ?`,
      [req.user.id, targetType, targetId]
    );
    const mine = { like: false, dislike: false, favorite: false };
    for (const r of rows) mine[r.type] = true;
    res.json(mine);
  } catch (e) {
    res.status(500).json({ message: '服务器错误' });
  }
});

// 切换某种互动（like/dislike/favorite）
router.post('/:targetType/:targetId/:type/toggle', authMiddleware, async (req, res) => {
  const targetType = req.params.targetType;
  const targetId = Number(req.params.targetId);
  const type = req.params.type; // like | dislike | favorite
  if (!['post', 'poem'].includes(targetType)) return res.status(400).json({ message: '参数错误' });
  if (!['like', 'dislike', 'favorite'].includes(type)) return res.status(400).json({ message: '参数错误' });
  try {
    // 若存在则删除（取消），若不存在则创建
    const [rows] = await pool.query(
      `SELECT id FROM reactions WHERE user_id = ? AND target_type = ? AND target_id = ? AND type = ?`,
      [req.user.id, targetType, targetId, type]
    );
    if (rows.length > 0) {
      await pool.query('DELETE FROM reactions WHERE id = ?', [rows[0].id]);
      return res.json({ active: false });
    } else {
      await pool.query(
        'INSERT INTO reactions (user_id, target_type, target_id, type) VALUES (?, ?, ?, ?)',
        [req.user.id, targetType, targetId, type]
      );
      return res.json({ active: true });
    }
  } catch (e) {
    // 处理并发唯一键冲突为幂等
    if (e && e.code === 'ER_DUP_ENTRY') return res.json({ active: true });
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
