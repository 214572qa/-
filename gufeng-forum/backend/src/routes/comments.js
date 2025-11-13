import express from 'express';
import { pool } from '../db.js';
import { authMiddleware, optionalAuth } from '../middleware/auth.js';
import { commentRules } from '../utils/validate.js';
import { validationResult } from 'express-validator';

const router = express.Router();

// 获取评论列表（支持多层级）
router.get('/:targetType/:targetId', optionalAuth, async (req, res) => {
  const { targetType, targetId } = req.params;
  
  try {
    // 获取所有评论
    const [comments] = await pool.query(
      `SELECT c.id, c.parent_id, c.reply_to_user_id, c.content, c.created_at,
              u.id as user_id, u.username, u.avatar,
              ru.username as reply_to_username
       FROM comments c
       JOIN users u ON c.user_id = u.id
       LEFT JOIN users ru ON c.reply_to_user_id = ru.id
       WHERE c.target_type = ? AND c.target_id = ?
       ORDER BY c.created_at DESC`,
      [targetType, targetId]
    );

    // 获取每条评论的点赞数和踩数
    const commentIds = comments.map(c => c.id);
    let reactions = {};
    let userReactions = {};
    
    if (commentIds.length > 0) {
      // 为 IN 子句构造安全的占位符，避免部分 MySQL 驱动对数组展开的兼容性问题
      const placeholders = commentIds.map(() => '?').join(',');
      const [reactionStats] = await pool.query(
        `SELECT comment_id, type, COUNT(*) as count
         FROM comment_reactions
         WHERE comment_id IN (${placeholders})
         GROUP BY comment_id, type`,
        commentIds
      );
      
      reactionStats.forEach(r => {
        if (!reactions[r.comment_id]) {
          reactions[r.comment_id] = { likes: 0, dislikes: 0 };
        }
        reactions[r.comment_id][r.type === 'like' ? 'likes' : 'dislikes'] = r.count;
      });

      // 如果用户已登录，获取用户的点赞状态
      if (req.user) {
        const [userReactionRows] = await pool.query(
          `SELECT comment_id, type FROM comment_reactions
           WHERE user_id = ? AND comment_id IN (${placeholders})`,
          [req.user.id, ...commentIds]
        );
        userReactionRows.forEach(r => {
          userReactions[r.comment_id] = r.type;
        });
      }
    }

    // 组装数据
    const enrichedComments = comments.map(c => ({
      ...c,
      likes: reactions[c.id]?.likes || 0,
      dislikes: reactions[c.id]?.dislikes || 0,
      userReaction: userReactions[c.id] || null
    }));

    res.json(enrichedComments);
  } catch (e) {
    console.error('Get comments error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 发表评论或回复
router.post('/:targetType/:targetId', authMiddleware, commentRules, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { targetType, targetId } = req.params;
  const { content, parentId, replyToUserId } = req.body;
  
  try {
    const [result] = await pool.query(
      `INSERT INTO comments (target_type, target_id, user_id, content, parent_id, reply_to_user_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [targetType, targetId, req.user.id, content, parentId || null, replyToUserId || null]
    );
    
    // 返回新评论的完整信息
    const [newComment] = await pool.query(
      `SELECT c.id, c.parent_id, c.reply_to_user_id, c.content, c.created_at,
              u.id as user_id, u.username, u.avatar,
              ru.username as reply_to_username
       FROM comments c
       JOIN users u ON c.user_id = u.id
       LEFT JOIN users ru ON c.reply_to_user_id = ru.id
       WHERE c.id = ?`,
      [result.insertId]
    );
    
    res.json({ 
      ...newComment[0],
      likes: 0,
      dislikes: 0,
      userReaction: null
    });
  } catch (e) {
    console.error('Post comment error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 删除评论（仅本人）
router.delete('/:commentId', authMiddleware, async (req, res) => {
  const commentId = Number(req.params.commentId);
  
  try {
    // 检查评论是否存在且属于当前用户
    const [comments] = await pool.query(
      'SELECT user_id FROM comments WHERE id = ?',
      [commentId]
    );
    
    if (comments.length === 0) {
      return res.status(404).json({ message: '评论不存在' });
    }
    
    if (comments[0].user_id !== req.user.id) {
      return res.status(403).json({ message: '无权删除此评论' });
    }
    
    await pool.query('DELETE FROM comments WHERE id = ?', [commentId]);
    res.json({ message: '删除成功' });
  } catch (e) {
    console.error('Delete comment error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 点赞/踩评论
router.post('/:commentId/:type/toggle', authMiddleware, async (req, res) => {
  const commentId = Number(req.params.commentId);
  const type = req.params.type; // 'like' or 'dislike'
  
  if (!['like', 'dislike'].includes(type)) {
    return res.status(400).json({ message: '无效的操作类型' });
  }
  
  try {
    // 检查是否已经点过
    const [existing] = await pool.query(
      'SELECT id, type FROM comment_reactions WHERE user_id = ? AND comment_id = ?',
      [req.user.id, commentId]
    );
    
    if (existing.length > 0) {
      if (existing[0].type === type) {
        // 取消点赞/踩
        await pool.query(
          'DELETE FROM comment_reactions WHERE user_id = ? AND comment_id = ?',
          [req.user.id, commentId]
        );
        return res.json({ action: 'removed' });
      } else {
        // 切换类型
        await pool.query(
          'UPDATE comment_reactions SET type = ? WHERE user_id = ? AND comment_id = ?',
          [type, req.user.id, commentId]
        );
        return res.json({ action: 'switched', newType: type });
      }
    } else {
      // 新增点赞/踩
      await pool.query(
        'INSERT INTO comment_reactions (user_id, comment_id, type) VALUES (?, ?, ?)',
        [req.user.id, commentId, type]
      );
      return res.json({ action: 'added', type });
    }
  } catch (e) {
    console.error('Toggle comment reaction error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
