// 任务编排器 - 协调多个模型的执行
import { ClaudeService } from '../services/claude.service';
import { CodexService } from '../services/codex.service';
import { GeminiService } from '../services/gemini.service';
import { AIService, TaskOptions, TaskResult } from '../services/base.interface';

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
    description: 'Claude 规划，Codex 执行',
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

export class TaskOrchestrator {
  private services: Record<ModelType, AIService>;

  constructor() {
    this.services = {
      claude: new ClaudeService(),
      codex: new CodexService(),
      gemini: new GeminiService(),
    };
  }

  // 执行单个模型
  async executeSingle(
    model: ModelType,
    options: TaskOptions
  ): Promise<TaskResult> {
    return this.services[model].executeTask(options);
  }

  // 并行执行多个模型
  async executeParallel(
    models: ModelType[],
    options: TaskOptions
  ): Promise<MultiModelResult> {
    const startTime = Date.now();
    const results: Record<ModelType, TaskResult> = {} as Record<ModelType, TaskResult>;

    const promises = models.map(async (model) => {
      results[model] = await this.services[model].executeTask(options);
    });

    await Promise.all(promises);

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

  // 顺序执行多个模型（Pipeline 模式）
  async executeSequential(
    models: ModelType[],
    options: TaskOptions
  ): Promise<MultiModelResult> {
    const startTime = Date.now();
    const results: Record<ModelType, TaskResult> = {} as Record<ModelType, TaskResult>;

    // 第一个模型使用原始输入
    let currentInput = options.input;

    for (const model of models) {
      // 如果不是第一个模型，将前一个模型的输出作为输入
      const taskOptions = { ...options };
      if (currentInput !== options.input) {
        taskOptions.input = currentInput;
      }

      results[model] = await this.services[model].executeTask(taskOptions);

      // 更新当前输入（用于下一个模型）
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
    taskType: TaskOptions['taskType']
  ): Promise<MultiModelResult> {
    const preset = PRESETS[presetKey];
    if (!preset) {
      throw new Error(`Unknown preset: ${presetKey}`);
    }

    const options: TaskOptions = { input, taskType };

    if (preset.mode === 'sequential') {
      return this.executeSequential(preset.models, options);
    }
    return this.executeParallel(preset.models, options);
  }

  // 获取所有可用模型状态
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

  // 获取可用预设列表
  getAvailablePresets(): PresetConfig[] {
    return Object.values(PRESETS);
  }
}
