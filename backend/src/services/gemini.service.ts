// Gemini Service - 使用 Google Generative AI SDK
import { AIService, TaskOptions, TaskResult } from './base.interface';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/env';

export class GeminiService implements AIService {
  name = 'gemini';
  private client: GoogleGenerativeAI | null = null;

  constructor() {
    if (config.geminiApiKey) {
      this.client = new GoogleGenerativeAI(config.geminiApiKey);
    }
  }

  async executeTask(options: TaskOptions): Promise<TaskResult> {
    const startTime = Date.now();

    if (!this.client) {
      return {
        success: false,
        output: '',
        latency: Date.now() - startTime,
        error: 'Gemini API key not configured',
      };
    }

    try {
      const model = this.client.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent(options.input, {
        timeout: options.timeout || config.defaultTimeout,
      });
      const response = await result.response;
      const text = response.text();

      return {
        success: true,
        output: text || '',
        latency: Date.now() - startTime,
        metadata: {
          model: 'gemini-pro',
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
      const model = this.client.getGenerativeModel({ model: 'gemini-pro' });
      await model.generateContent('hi');
      return true;
    } catch {
      return false;
    }
  }
}
