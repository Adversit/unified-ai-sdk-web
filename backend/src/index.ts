// 更新后的入口文件
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, validateConfig } from './config/env';
import { logger, requestLogger } from './config/logger';
import { rateLimiters } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import taskRoutes from './routes/task.routes';

dotenv.config();
validateConfig();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Trust proxy (for correct IP detection behind reverse proxy)
app.set('trust proxy', 1);

// 中间件
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// 健康检查（无速率限制）
app.get('/api/health', rateLimiters.healthCheck, (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// 任务路由（带速率限制）
app.use('/api/task', rateLimiters.default, taskRoutes);

// 静态文件（前端构建产物）
app.use(express.static(path.join(__dirname, '../../frontend/dist')));

// SPA 路由支持
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
});

// 404 处理
app.use(notFoundHandler);

// 错误处理
app.use(errorHandler);

// 启动服务器
app.listen(config.port, () => {
  logger.info(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🚀 Unified AI SDK Web Platform - Backend                ║
║                                                           ║
║   Server running at: http://localhost:${config.port}              ║
║   Environment: ${config.nodeEnv.padEnd(40)}║
║                                                           ║
║   Endpoints:                                              ║
║   - GET  /api/health              Health check            ║
║   - POST /api/task/execute        Execute task            ║
║   - POST /api/task/execute-single Single model            ║
║   - POST /api/task/execute-preset Preset combination      ║
║   - GET  /api/task/presets        List presets            ║
║   - GET  /api/task/models         Model status            ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

export default app;
