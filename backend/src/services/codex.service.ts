// Codex Service - 使用 OpenAI SDK（Codex 兼容 OpenAI API）
import { AIService, TaskOptions, TaskResult } from './base.interface';
import OpenAI from 'openai';
import { config } from '../config/env';

export class CodexService implements AIService {
  name = 'codex';
  private client: OpenAI | null = null;

  constructor() {
    if (config.codexApiKey) {
      this.client = new OpenAI({
        apiKey: config.codexApiKey,
        baseURL: 'https://api.openai.com/v1', // Codex 使用 OpenAI 兼容接口
      });
    }
  }

  async executeTask(options: TaskOptions): Promise<TaskResult> {
    const startTime = Date.now();

    if (!this.client) {
      return {
        success: false,
        output: '',
        latency: Date.now() - startTime,
        error: 'Codex API key not configured',
      };
    }

    try {
      // Codex 使用 code-davinci-002 或 codex 系列模型
      const response = await this.client.chat.completions.create({
        model: 'gpt-4', // 使用 GPT-4 作为 Codex 的替代（OpenAI 已将 Codex 能力整合）
        messages: [{ role: 'user', content: options.input }],
        max_tokens: 4096,
        timeout: options.timeout || config.defaultTimeout,
      });

      return {
        success: true,
        output: response.choices[0]?.message?.content || '',
        latency: Date.now() - startTime,
        metadata: {
          model: 'gpt-4',
          usage: response.usage,
        },
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        output: '',
        latency: Date.now() - startTime,
        error: errorMessage,
      };
    }
  }

  async healthCheck(): Promise<boolean> {
    if (!this.client) return false;
    try {
      await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 1,
      });
      return true;
    } catch {
      return false;
    }
  }
}
