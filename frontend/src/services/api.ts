// 前端 API + WebSocket 服务
import axios from 'axios';

const API_BASE = '/api';

// ==================== REST API ====================

export interface TaskResult {
  success: boolean;
  output: string;
  latency: number;
  error?: string;
}

export interface MultiModelResult {
  success: boolean;
  results: {
    claude: TaskResult;
    codex: TaskResult;
    gemini: TaskResult;
  };
  meta: {
    latency: Record<string, number>;
    errors: Record<string, string | null>;
    totalLatency: number;
  };
}

export interface ExecuteRequest {
  input: string;
  models: string[];
  mode: 'parallel' | 'sequential';
  taskType: string;
}

export interface Preset {
  name: string;
  models: string[];
  mode: 'parallel' | 'sequential';
  description: string;
}

// REST API 函数
export async function executeTask(request: ExecuteRequest): Promise<MultiModelResult> {
  const response = await axios.post(`${API_BASE}/task/execute`, request);
  return response.data;
}

export async function executePreset(
  input: string,
  preset: string
): Promise<MultiModelResult> {
  const response = await axios.post(`${API_BASE}/task/execute-preset`, {
    input,
    preset,
  });
  return response.data;
}

export async function getPresets(): Promise<{ success: boolean; presets: Preset[] }> {
  const response = await axios.get(`${API_BASE}/task/presets`);
  return response.data;
}

export async function getModelStatus(): Promise<{
  success: boolean;
  models: Record<string, boolean>;
}> {
  const response = await axios.get(`${API_BASE}/task/models`);
  return response.data;
}

export async function healthCheck(): Promise<{
  status: string;
  services?: {
    redis: string;
    websocket: {
      connections: number;
      uptime: number;
    };
  };
}> {
  const response = await axios.get(`${API_BASE}/health`);
  return response.data;
}

export async function getWsStats(): Promise<{
  success: boolean;
  stats: {
    totalConnections: number;
    uptime: number;
  };
}> {
  const response = await axios.get(`${API_BASE}/ws/stats`);
  return response.data;
}

// ==================== WebSocket ====================

export interface TaskProgress {
  taskId: string;
  model: string;
  status: 'started' | 'progress' | 'completed' | 'error';
  message: string;
  data?: TaskResult;
}

export interface TaskCompleted {
  taskId: string;
  model: string;
  success: boolean;
  output?: string;
  latency: number;
  error?: string;
}

// WebSocket 服务类
class WebSocketService {
  private socket: WebSocket | null = null;
  private listeners: Map<string, Set<(data: unknown) => void>> = new Map();
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;

  // 连接
  connect(): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    const wsUrl = `ws://${window.location.host}`;
    this.socket = new WebSocket(wsUrl);

    this.socket.onopen = () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
      this.emit('connected', { connected: true });
    };

    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const eventType = this.getEventType(data);
        if (eventType) {
          this.emit(eventType, data);
        }
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };

    this.socket.onclose = () => {
      console.log('WebSocket disconnected');
      this.emit('disconnected', { disconnected: true });
      this.attemptReconnect();
    };

    this.socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
  }

  // 事件类型映射
  private getEventType(data: Record<string, unknown>): string | null {
    if (data.event?.startsWith?.('task:')) return data.event as string;
    if (data.status === 'connected') return 'connected';
    if (data.status === 'healthy') return 'health';
    return null;
  }

  // 订阅任务进度
  subscribeTask(taskId: string): void {
    this.send({ action: 'subscribe-task', taskId });
  }

  // 取消订阅
  unsubscribeTask(taskId: string): void {
    this.send({ action: 'unsubscribe-task', taskId });
  }

  // 发送消息
  private send(data: Record<string, unknown>): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(data));
    }
  }

  // 添加监听器
  on(event: string, callback: (data: unknown) => void): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    // 返回取消订阅函数
    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  // 触发监听器
  private emit(event: string, data: unknown): void {
    this.listeners.get(event)?.forEach((callback) => callback(data));
  }

  // 重连
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    console.log(`Attempting to reconnect in ${delay}ms...`);

    setTimeout(() => {
      this.connect();
    }, delay);
  }

  // 关闭连接
  close(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }

  // 检查连接状态
  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

// 单例
export const ws = new WebSocketService();

// 便捷函数
export const wsConnect = () => ws.connect();
export const wsClose = () => ws.close();
export const wsSubscribeTask = (taskId: string) => ws.subscribeTask(taskId);
export const wsOnProgress = (callback: (data: TaskProgress) => void) =>
  ws.on('task:progress', callback);
export const wsOnCompleted = (callback: (data: TaskCompleted) => void) =>
  ws.on('task:completed', callback);
export const wsOnConnected = (callback: (data: { connected: boolean }) => void) =>
  ws.on('connected', callback);
