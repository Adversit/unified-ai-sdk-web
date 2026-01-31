// 入口文件
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { config, validateConfig } from './config/env';
import taskRoutes from './routes/task.routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();
validateConfig();

const app = express();

// 中间件
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 健康检查
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

// 任务相关路由
app.use('/api/task', taskRoutes);

// 404 处理
app.use(notFoundHandler);

// 错误处理
app.use(errorHandler);

// 启动服务器
app.listen(config.port, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🚀 Unified AI SDK Web Platform - Backend                ║
║                                                           ║
║   Server running at: http://localhost:${config.port}              ║
║   Environment: ${config.nodeEnv.padEnd(40)}║
║                                                           ║
║   Endpoints:                                              ║
║   - POST /api/task/execute        Execute task            ║
║   - POST /api/task/execute-single Single model            ║
║   - POST /api/task/execute-preset Preset combination      ║
║   - GET  /api/task/presets        List presets            ║
║   - GET  /api/task/models         Model status            ║
║   - GET  /api/health              Health check            ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

export default app;
