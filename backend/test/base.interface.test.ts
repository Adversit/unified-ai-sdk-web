// 基础接口测试
import { TaskOptions, TaskResult, AIService } from '../src/services/base.interface';

describe('Base Interface', () => {
  describe('TaskOptions', () => {
    it('should accept valid task options', () => {
      const options: TaskOptions = {
        input: 'test input',
        taskType: 'explain',
        model: 'claude',
        timeout: 30000,
      };

      expect(options.input).toBe('test input');
      expect(options.taskType).toBe('explain');
      expect(options.model).toBe('claude');
      expect(options.timeout).toBe(30000);
    });

    it('should have optional timeout', () => {
      const options: TaskOptions = {
        input: 'test',
        taskType: 'generate',
      };

      expect(options.timeout).toBeUndefined();
    });

    it('should accept all task types', () => {
      const taskTypes: TaskOptions['taskType'][] = [
        'explain',
        'generate',
        'refactor',
        'review',
      ];

      taskTypes.forEach((type) => {
        const options: TaskOptions = { input: 'test', taskType: type };
        expect(options.taskType).toBe(type);
      });
    });
  });

  describe('TaskResult', () => {
    it('should create successful result', () => {
      const result: TaskResult = {
        success: true,
        output: 'test output',
        latency: 1000,
      };

      expect(result.success).toBe(true);
      expect(result.output).toBe('test output');
      expect(result.latency).toBe(1000);
      expect(result.error).toBeUndefined();
    });

    it('should create error result', () => {
      const result: TaskResult = {
        success: false,
        output: '',
        latency: 500,
        error: 'API Error',
      };

      expect(result.success).toBe(false);
      expect(result.error).toBe('API Error');
    });

    it('should accept metadata', () => {
      const result: TaskResult = {
        success: true,
        output: 'test',
        latency: 100,
        metadata: { model: 'claude', tokens: 100 },
      };

      expect(result.metadata?.model).toBe('claude');
    });
  });

  describe('AIService interface', () => {
    it('should define required properties', () => {
      const service: AIService = {
        name: 'test',
        executeTask: async () => ({
          success: true,
          output: '',
          latency: 0,
        }),
        healthCheck: async () => true,
      };

      expect(service.name).toBe('test');
      expect(typeof service.executeTask).toBe('function');
      expect(typeof service.healthCheck).toBe('function');
    });
  });
});
