// Orchestrator 测试
import { TaskOrchestrator, ModelType, PRESETS } from '../src/orchestrator/task.orchestrator';

describe('TaskOrchestrator', () => {
  let orchestrator: TaskOrchestrator;

  beforeEach(() => {
    orchestrator = new TaskOrchestrator();
  });

  describe('getAvailablePresets', () => {
    it('should return all presets', () => {
      const presets = orchestrator.getAvailablePresets();

      expect(presets).toHaveLength(3);
      expect(presets.map(p => p.name)).toContain('Plan + Execute');
      expect(presets.map(p => p.name)).toContain('Full Comparison');
      expect(presets.map(p => p.name)).toContain('Quick Review');
    });

    it('should have correct preset configurations', () => {
      const presets = orchestrator.getAvailablePresets();
      const planExecute = presets.find(p => p.name === 'Plan + Execute');

      expect(planExecute).toBeDefined();
      expect(planExecute?.models).toContain('claude');
      expect(planExecute?.models).toContain('codex');
      expect(planExecute?.mode).toBe('sequential');
    });
  });

  describe('PRESETS constant', () => {
    it('should define plan-execute preset', () => {
      const preset = PRESETS['plan-execute'];
      expect(preset).toBeDefined();
      expect(preset.models).toEqual(['claude', 'codex']);
      expect(preset.mode).toBe('sequential');
    });

    it('should define full-comparison preset', () => {
      const preset = PRESETS['full-comparison'];
      expect(preset).toBeDefined();
      expect(preset.models).toContain('claude');
      expect(preset.models).toContain('codex');
      expect(preset.models).toContain('gemini');
      expect(preset.mode).toBe('parallel');
    });
  });

  describe('ModelType', () => {
    it('should accept valid model types', () => {
      const models: ModelType[] = ['claude', 'codex', 'gemini'];
      expect(models).toHaveLength(3);
    });
  });
});
