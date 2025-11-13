import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { config } from '../config.js';
import { registerRules, loginRules } from '../utils/validate.js';
import { validationResult } from 'express-validator';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// 用户注册（用户名+密码）
router.post('/register', registerRules, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { username, password } = req.body;
  try {
    const [rows] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
    if (rows.length > 0) return res.status(400).json({ message: '用户名已存在' });

    const hashed = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)', 
      [username, hashed]
    );
    
    const token = jwt.sign({ id: result.insertId, username }, config.jwtSecret, { expiresIn: '7d' });
    return res.json({ token, id: result.insertId, username });
  } catch (e) {
    console.error('Register error:', e);
    return res.status(500).json({ message: '服务器错误' });
  }
});

// 用户登录（用户名+密码）
router.post('/login', loginRules, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { username, password } = req.body;
  try {
    const [rows] = await pool.query(
      'SELECT id, username, password_hash, avatar FROM users WHERE username = ?', 
      [username]
    );
    if (rows.length === 0) return res.status(400).json({ message: '用户不存在' });

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(400).json({ message: '密码错误' });

    const token = jwt.sign({ id: user.id, username: user.username }, config.jwtSecret, { expiresIn: '7d' });
    return res.json({ 
      token, 
      username: user.username, 
      id: user.id,
      avatar: user.avatar 
    });
  } catch (e) {
    console.error('Login error:', e);
    return res.status(500).json({ message: '服务器错误' });
  }
});

// 获取当前用户信息
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [users] = await pool.query(
      'SELECT id, username, avatar, bio, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    
    if (users.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    res.json(users[0]);
  } catch (e) {
    console.error('Get user info error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新用户信息
router.put('/me', authMiddleware, async (req, res) => {
  const { avatar, bio } = req.body;
  
  try {
    await pool.query(
      'UPDATE users SET avatar = ?, bio = ? WHERE id = ?',
      [avatar || null, bio || '', req.user.id]
    );
    
    res.json({ message: '更新成功' });
  } catch (e) {
    console.error('Update user info error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 获取指定用户信息（用于个人主页）
router.get('/profile/:id', async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    const [users] = await pool.query(
      'SELECT id, username, avatar, bio, created_at FROM users WHERE id = ?',
      [userId]
    );
    
    if (users.length === 0) {
      return res.status(404).json({ message: '用户不存在' });
    }
    
    res.json(users[0]);
  } catch (e) {
    console.error('Get user profile error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

// 更新指定用户信息（仅限本人）
router.put('/profile/:id', authMiddleware, async (req, res) => {
  try {
    const userId = parseInt(req.params.id);
    
    // 检查是否为本人操作
    if (req.user.id !== userId) {
      return res.status(403).json({ message: '无权限修改他人信息' });
    }
    
    const { avatar, bio } = req.body;
    
    await pool.query(
      'UPDATE users SET avatar = ?, bio = ? WHERE id = ?',
      [avatar || null, bio || '', userId]
    );
    
    // 返回更新后的用户信息
    const [users] = await pool.query(
      'SELECT id, username, avatar, bio, created_at FROM users WHERE id = ?',
      [userId]
    );
    
    res.json(users[0]);
  } catch (e) {
    console.error('Update user profile error:', e);
    res.status(500).json({ message: '服务器错误' });
  }
});

export default router;
