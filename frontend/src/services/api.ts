// API 服务封装
import axios from 'axios';

const API_BASE = '/api';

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

// 执行任务
export async function executeTask(request: ExecuteRequest): Promise<MultiModelResult> {
  const response = await axios.post(`${API_BASE}/task/execute`, request);
  return response.data;
}

// 执行单模型任务
export async function executeSingle(
  input: string,
  model: string,
  taskType: string
): Promise<{ success: boolean; result: TaskResult }> {
  const response = await axios.post(`${API_BASE}/task/execute-single`, {
    input,
    model,
    taskType,
  });
  return response.data;
}

// 执行预设组合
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

// 获取预设列表
export async function getPresets(): Promise<{ success: boolean; presets: Preset[] }> {
  const response = await axios.get(`${API_BASE}/task/presets`);
  return response.data;
}

// 获取模型状态
export async function getModelStatus(): Promise<{
  success: boolean;
  models: Record<string, boolean>;
}> {
  const response = await axios.get(`${API_BASE}/task/models`);
  return response.data;
}

// 健康检查
export async function healthCheck(): Promise<{ status: string }> {
  const response = await axios.get(`${API_BASE}/health`);
  return response.data;
}
