// 更新后的任务编排器 - 支持 WebSocket 和缓存
import { ClaudeService } from '../services/claude.service.js';
import { CodexService } from '../services/codex.service.js';
import { GeminiService } from '../services/gemini.service.js';
import { AIService, TaskOptions, TaskResult } from '../services/base.interface.js';
import { cacheGet, cacheSet, cacheDelete } from '../config/cache.js';
import { wsSendProgress, wsSendResult } from '../services/websocket.js';
import { logger } from '../config/logger.js';

export type ModelType = 'claude' | 'codex' | 'gemini';

export interface MultiModelResult {
  results: Record<ModelType, TaskResult>;
  meta: {
    latency: Record<ModelType, number>;
    errors: Record<ModelType, string | null>;
    totalLatency: number;
  };
}

export interface PresetConfig {
  name: string;
  models: ModelType[];
  mode: 'parallel' | 'sequential';
  description: string;
}

export const PRESETS: Record<string, PresetConfig> = {
  'plan-execute': {
    name: 'Plan + Execute',
    models: ['claude', 'codex'],
    mode: 'sequential',
    description: 'Claude 规划 → Codex 执行',
  },
  'full-comparison': {
    name: 'Full Comparison',
    models: ['claude', 'codex', 'gemini'],
    mode: 'parallel',
    description: '三模型并行对比',
  },
  'quick-review': {
    name: 'Quick Review',
    models: ['claude', 'gemini'],
    mode: 'parallel',
    description: '快速审查模式',
  },
};

// 生成缓存键
const getCacheKey = (input: string, model: string, taskType: string): string => {
  const hash = Buffer.from(`${input}:${model}:${taskType}`).toString('base64');
  return `task:${hash}`;
};

export class TaskOrchestrator {
  private services: Record<ModelType, AIService>;
  private taskCounter: number = 0;

  constructor() {
    this.services = {
      claude: new ClaudeService(),
      codex: new CodexService(),
      gemini: new GeminiService(),
    };
  }

  // 生成任务 ID
  private generateTaskId(): string {
    return `task-${Date.now()}-${++this.taskCounter}`;
  }

  // 执行单个模型（带缓存和 WebSocket）
  async executeSingle(
    model: ModelType,
    options: TaskOptions,
    taskId?: string
  ): Promise<TaskResult> {
    const id = taskId || this.generateTaskId();
    const cacheKey = getCacheKey(options.input, model, options.taskType);

    // 发送开始进度
    wsSendProgress(id, {
      taskId: id,
      model,
      status: 'started',
      message: `Starting ${model} task...`,
    });

    // 尝试从缓存获取
    const cached = await cacheGet<TaskResult>(cacheKey);
    if (cached) {
      logger.info(`Cache hit for ${model}`);
      wsSendProgress(id, {
        taskId: id,
        model,
        status: 'completed',
        message: 'Result from cache',
        data: cached,
      });
      return cached;
    }

    // 发送进度
    wsSendProgress(id, {
      taskId: id,
      model,
      status: 'progress',
      message: `Calling ${model} API...`,
    });

    // 执行任务
    const result = await this.services[model].executeTask(options);

    // 缓存成功结果
    if (result.success) {
      await cacheSet(cacheKey, result);
    }

    // 发送结果
    wsSendResult(id, {
      taskId: id,
      model,
      ...result,
    });

    return result;
  }

  // 并行执行多个模型
  async executeParallel(
    models: ModelType[],
    options: TaskOptions,
    taskId?: string
  ): Promise<MultiModelResult> {
    const id = taskId || this.generateTaskId();
    const startTime = Date.now();
    const results: Record<ModelType, TaskResult> = {} as Record<ModelType, TaskResult>;

    // 通知开始
    wsService.sendProgress(id, {
      taskId: id,
      model: 'all',
      status: 'started',
      message: `Starting parallel execution of ${models.length} models`,
    });

    // 并行执行
    await Promise.all(
      models.map(async (model) => {
        results[model] = await this.executeSingle(model, options, id);
      })
    );

    const meta = {
      latency: {} as Record<ModelType, number>,
      errors: {} as Record<ModelType, string | null>,
      totalLatency: Date.now() - startTime,
    };

    for (const model of models) {
      meta.latency[model] = results[model].latency;
      meta.errors[model] = results[model].error || null;
    }

    // 广播完成
    wsService.broadcast('task:parallel-completed', {
      taskId: id,
      results,
      meta,
    });

    return { results, meta };
  }

  // 顺序执行（Pipeline 模式）
  async executeSequential(
    models: ModelType[],
    options: TaskOptions,
    taskId?: string
  ): Promise<MultiModelResult> {
    const id = taskId || this.generateTaskId();
    const startTime = Date.now();
    const results: Record<ModelType, TaskResult> = {} as Record<ModelType, TaskResult>;

    // 通知开始
    wsService.sendProgress(id, {
      taskId: id,
      model: 'all',
      status: 'started',
      message: `Starting sequential execution of ${models.length} models`,
    });

    let currentInput = options.input;

    for (const model of models) {
      const taskOptions = { ...options };

      // 如果不是第一个模型，使用前一个模型的输出
      if (currentInput !== options.input) {
        taskOptions.input = currentInput;
      }

      results[model] = await this.executeSingle(model, taskOptions, id);

      // 更新输入（用于下一个模型）
      if (results[model].success && results[model].output) {
        currentInput = results[model].output;
      }
    }

    const meta = {
      latency: {} as Record<ModelType, number>,
      errors: {} as Record<ModelType, string | null>,
      totalLatency: Date.now() - startTime,
    };

    for (const model of models) {
      meta.latency[model] = results[model].latency;
      meta.errors[model] = results[model].error || null;
    }

    return { results, meta };
  }

  // 执行预设组合
  async executePreset(
    presetKey: string,
    input: string,
    taskType: TaskOptions['taskType'],
    taskId?: string
  ): Promise<MultiModelResult> {
    const preset = PRESETS[presetKey];
    if (!preset) {
      throw new Error(`Unknown preset: ${presetKey}`);
    }

    const options: TaskOptions = { input, taskType };
    const id = taskId || this.generateTaskId();

    if (preset.mode === 'sequential') {
      return this.executeSequential(preset.models, options, id);
    }
    return this.executeParallel(preset.models, options, id);
  }

  // 获取模型状态
  async getModelStatus(): Promise<Record<ModelType, boolean>> {
    const status: Record<ModelType, boolean> = {
      claude: false,
      codex: false,
      gemini: false,
    };

    for (const model of Object.keys(status) as ModelType[]) {
      status[model] = await this.services[model].healthCheck();
    }

    return status;
  }

  // 获取可用预设
  getAvailablePresets(): PresetConfig[] {
    return Object.values(PRESETS);
  }

  // 清除任务缓存
  async clearCache(model?: ModelType): Promise<void> {
    if (model) {
      await cache.clearPattern(model);
    } else {
      await cache.clearPattern('task:*');
    }
    logger.info(`Cache cleared for ${model || 'all models'}`);
  }
}
