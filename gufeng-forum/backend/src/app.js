import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import authRouter from './routes/auth.js';
import postsRouter from './routes/posts.js';
import commentsRouter from './routes/comments.js';
import poemsRouter from './routes/poems.js';
import reactionsRouter from './routes/reactions.js';
import searchRouter from './routes/search.js';
import conversationsRouter from './routes/conversations.js';
import uploadRouter from './routes/upload.js';

const app = express();
app.use(cors());
app.use(express.json());

// 静态文件服务 - 提供上传的文件访问
app.use('/uploads', express.static('uploads'));

// 健康检查
app.get('/api/health', (req, res) => res.json({ ok: true }));

// 路由
app.use('/api/auth', authRouter);
app.use('/api/posts', postsRouter);
app.use('/api/comments', commentsRouter);
app.use('/api/poems', poemsRouter);
app.use('/api/reactions', reactionsRouter);
app.use('/api/search', searchRouter);
app.use('/api/conversations', conversationsRouter);
app.use('/api/upload', uploadRouter);

app.listen(config.port, () => {
  console.log(`Backend listening on http://localhost:${config.port}`);
});
