import jwt from 'jsonwebtoken';
import { config } from '../config.js';

// JWT 鉴权中间件：校验 Authorization: Bearer <token>
export function authMiddleware(req, res, next) {
  const auth = req.headers['authorization'] || '';
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ message: '未授权' });
  }
  try {
    const payload = jwt.verify(parts[1], config.jwtSecret);
    req.user = payload; // { id, username }
    next();
  } catch (e) {
    return res.status(401).json({ message: '令牌无效或过期' });
  }
}

// 可选鉴权中间件：有token就验证，没有也放行
export function optionalAuth(req, res, next) {
  const auth = req.headers['authorization'] || '';
  const parts = auth.split(' ');
  if (parts.length === 2 && parts[0] === 'Bearer') {
    try {
      const payload = jwt.verify(parts[1], config.jwtSecret);
      req.user = payload;
    } catch (e) {
      // token无效，但不阻止请求
      req.user = null;
    }
  }
  next();
}
