// WebSocket 服务
import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { logger } from './logger.js';
import { v4 as uuidv4 } from 'uuid';

export interface TaskProgress {
  taskId: string;
  model: string;
  status: 'started' | 'progress' | 'completed' | 'error';
  message: string;
  data?: unknown;
}

export interface TaskResult {
  taskId: string;
  model: string;
  success: boolean;
  output?: string;
  latency: number;
  error?: string;
}

// 客户端信息
interface ClientInfo {
  id: string;
  connectedAt: Date;
  lastActivity: Date;
}

class WebSocketService {
  private io: Server | null = null;
  private clients: Map<string, ClientInfo> = new Map();
  private taskProgress: Map<string, TaskProgress[]> = new Map();

  // 初始化
  initialize(httpServer: HttpServer, corsOrigin: string): void {
    this.io = new Server(httpServer, {
      cors: {
        origin: corsOrigin,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    this.io.on('connection', (socket: Socket) => {
      this.handleConnection(socket);
    });

    logger.info('WebSocket server initialized');
  }

  // 处理连接
  private handleConnection(socket: Socket): void {
    const clientId = socket.id || uuidv4();
    const clientInfo: ClientInfo = {
      id: clientId,
      connectedAt: new Date(),
      lastActivity: new Date(),
    };

    this.clients.set(clientId, clientInfo);
    logger.info(`Client connected: ${clientId}`);

    // 发送连接确认
    socket.emit('connected', {
      clientId,
      timestamp: new Date().toISOString(),
    });

    // 监听任务进度
    socket.on('subscribe-task', (taskId: string) => {
      socket.join(`task:${taskId}`);
      logger.debug(`Client ${clientId} subscribed to task: ${taskId}`);
    });

    // 取消订阅
    socket.on('unsubscribe-task', (taskId: string) => {
      socket.leave(`task:${taskId}`);
      logger.debug(`Client ${clientId} unsubscribed from task: ${taskId}`);
    });

    // 心跳
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
      if (this.clients.has(clientId)) {
        this.clients.get(clientId)!.lastActivity = new Date();
      }
    });

    // 断开连接
    socket.on('disconnect', (reason) => {
      this.clients.delete(clientId);
      logger.info(`Client disconnected: ${clientId}, reason: ${reason}`);
    });

    // 错误处理
    socket.on('error', (error) => {
      logger.error(`Socket error for ${clientId}:`, error);
    });
  }

  // 发送任务进度
  sendProgress(taskId: string, progress: TaskProgress): void {
    if (!this.io) return;

    // 保存进度记录
    if (!this.taskProgress.has(taskId)) {
      this.taskProgress.set(taskId, []);
    }
    this.taskProgress.get(taskId)!.push(progress);

    // 广播给订阅者
    this.io.to(`task:${taskId}`).emit('task:progress', progress);
    logger.debug(`Progress sent for task ${taskId}: ${progress.status}`);
  }

  // 发送任务完成
  sendResult(taskId: string, result: TaskResult): void {
    if (!this.io) return;

    this.sendProgress(taskId, {
      taskId,
      model: result.model,
      status: result.success ? 'completed' : 'error',
      message: result.success ? 'Task completed' : 'Task failed',
      data: result,
    });

    // 广播完成事件
    this.io.to(`task:${taskId}`).emit('task:completed', {
      taskId,
      ...result,
    });

    logger.info(`Result sent for task ${taskId}, model: ${result.model}`);
  }

  // 广播消息
  broadcast(event: string, data: unknown): void {
    if (!this.io) return;
    this.io.emit(event, data);
    logger.debug(`Broadcast sent: ${event}`);
  }

  // 发送给特定客户端
  sendTo(clientId: string, event: string, data: unknown): void {
    if (!this.io) return;
    const socket = this.io.sockets.sockets.get(clientId);
    if (socket) {
      socket.emit(event, data);
    }
  }

  // 获取连接统计
  getStats(): {
    totalConnections: number;
    uptime: number;
  } {
    let oldestConnection: Date | null = null;
    for (const info of this.clients.values()) {
      if (!oldestConnection || info.connectedAt < oldestConnection) {
        oldestConnection = info.connectedAt;
      }
    }

    return {
      totalConnections: this.clients.size,
      uptime: oldestConnection
        ? Date.now() - oldestConnection.getTime()
        : 0,
    };
  }

  // 获取任务进度
  getTaskProgress(taskId: string): TaskProgress[] {
    return this.taskProgress.get(taskId) || [];
  }

  // 清理任务进度
  clearTaskProgress(taskId: string): void {
    this.taskProgress.delete(taskId);
  }

  // 关闭服务
  async close(): Promise<void> {
    if (this.io) {
      await this.io.close();
      this.io = null;
      this.clients.clear();
      this.taskProgress.clear();
      logger.info('WebSocket server closed');
    }
  }
}

// 单例实例
export const wsService = new WebSocketService();

// 便捷函数
export const wsSendProgress = (taskId: string, progress: TaskProgress) =>
  wsService.sendProgress(taskId, progress);
export const wsSendResult = (taskId: string, result: TaskResult) =>
  wsService.sendResult(taskId, result);
export const wsBroadcast = (event: string, data: unknown) =>
  wsService.broadcast(event, data);
export const wsGetStats = () => wsService.getStats();
