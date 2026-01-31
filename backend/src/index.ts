// 更新后的入口文件 - 支持 WebSocket 和 Redis
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { config, validateConfig } from './config/env';
import { logger, requestLogger } from './config/logger';
import { cache } from './config/cache.js';
import { wsService } from './services/websocket.js';
import { rateLimiters } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import taskRoutes from './routes/task.routes.js';

dotenv.config();
validateConfig();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Trust proxy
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
app.get('/api/health', rateLimiters.healthCheck, async (_req, res) => {
  const redisHealthy = await cache.ping();
  const wsStats = wsService.getStats();
  
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    services: {
      redis: redisHealthy ? 'connected' : 'disconnected',
      websocket: {
        connections: wsStats.totalConnections,
        uptime: wsStats.uptime,
      },
    },
  });
});

// 任务路由（带速率限制）
app.use('/api/task', rateLimiters.default, taskRoutes);

// WebSocket 状态
app.get('/api/ws/stats', (_req, res) => {
  const stats = wsService.getStats();
  res.json({
    success: true,
    stats,
  });
});

// 静态文件
app.use(express.static(path.join(__dirname, '../../frontend/dist')));

// SPA 路由
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
});

// 404
app.use(notFoundHandler);

// 错误处理
app.use(errorHandler);

// 启动服务
const startServer = async () => {
  // 连接 Redis
  await cache.connect();

  // 创建 HTTP 服务器
  const httpServer = app.listen(config.port, () => {
    logger.info(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🚀 Unified AI SDK Web Platform - Backend                ║
║                                                           ║
║   Server running at: http://localhost:${config.port}              ║
║   Environment: ${config.nodeEnv.padEnd(40)}║
║                                                           ║
║   Services:                                               ║
║   - REST API:  http://localhost:${config.port}/api              ║
║   - WebSocket: ws://localhost:${config.port}                    ║
║   - Redis:     ${cache.isConnected() ? 'Connected' : 'Disconnected'.padEnd(33)}║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
    `);
  });

  // 初始化 WebSocket
  wsService.initialize(httpServer, config.corsOrigin);

  // 优雅关闭
  const gracefulShutdown = async (signal: string) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);

    // 关闭 WebSocket
    await wsService.close();

    // 关闭 Redis
    await cache.disconnect();

    // 关闭 HTTP
    httpServer.close(() => {
      logger.info('Server closed');
      process.exit(0);
    });

    // 强制关闭（30秒后）
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 30000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
};

startServer().catch((error) => {
  logger.error('Failed to start server:', error);
  process.exit(1);
});

export default app;
