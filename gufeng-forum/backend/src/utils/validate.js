import { body } from 'express-validator';

// 基础表单校验规则
export const registerRules = [
  body('username').isLength({ min: 2, max: 20 }).withMessage('用户名长度2-20'),
  body('password').isLength({ min: 6, max: 100 }).withMessage('密码至少6位')
];

export const loginRules = [
  body('username').notEmpty().withMessage('请输入用户名'),
  body('password').notEmpty().withMessage('请输入密码')
];

export const postRules = [
  body('title').isLength({ min: 1, max: 100 }).withMessage('标题1-100字'),
  body('content').isLength({ min: 1, max: 5000 }).withMessage('正文不能为空'),
  body('tags').optional().isString().withMessage('标签为字符串，用逗号分隔')
];

export const commentRules = [
  body('content').isLength({ min: 1, max: 1000 }).withMessage('评论不能为空')
];
