// 基础服务接口
export interface TaskOptions {
  input: string;
  taskType: 'explain' | 'generate' | 'refactor' | 'review';
  model?: string;
  timeout?: number;
}

export interface TaskResult {
  success: boolean;
  output: string;
  latency: number; // ms
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface AIService {
  name: string;
  executeTask(options: TaskOptions): Promise<TaskResult>;
  healthCheck(): Promise<boolean>;
}
