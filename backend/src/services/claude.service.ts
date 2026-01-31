// Claude Service - 使用 Anthropic SDK
import { AIService, TaskOptions, TaskResult } from './base.interface';
import { Anthropic } from '@anthropic-ai/sdk';
import { config } from '../config/env';

export class ClaudeService implements AIService {
  name = 'claude';
  private client: Anthropic | null = null;

  constructor() {
    if (config.claudeApiKey) {
      this.client = new Anthropic({ apiKey: config.claudeApiKey });
    }
  }

  async executeTask(options: TaskOptions): Promise<TaskResult> {
    const startTime = Date.now();

    if (!this.client) {
      return {
        success: false,
        output: '',
        latency: Date.now() - startTime,
        error: 'Claude API key not configured',
      };
    }

    try {
      const response = await this.client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        messages: [{ role: 'user', content: options.input }],
        timeout: options.timeout || config.defaultTimeout,
      });

      return {
        success: true,
        output: response.content[0].type === 'text'
          ? response.content[0].text
          : JSON.stringify(response.content[0]),
        latency: Date.now() - startTime,
        metadata: {
          model: 'claude-sonnet-4-20250514',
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
      // 简单验证：尝试创建一条简短消息
      await this.client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'hi' }],
      });
      return true;
    } catch {
      return false;
    }
  }
}
