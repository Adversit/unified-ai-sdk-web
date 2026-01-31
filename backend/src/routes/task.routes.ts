// 任务相关路由
import { Router, Request, Response } from 'express';
import { TaskOrchestrator, ModelType, PRESETS } from '../orchestrator/task.orchestrator';
import { TaskOptions } from '../services/base.interface';

const router = Router();
const orchestrator = new TaskOrchestrator();

// 请求类型定义
interface ExecuteRequest {
  input: string;
  models: ModelType[];
  mode: 'parallel' | 'sequential';
  taskType: TaskOptions['taskType'];
}

interface SingleExecuteRequest {
  input: string;
  model: ModelType;
  taskType: TaskOptions['taskType'];
}

interface PresetExecuteRequest {
  input: string;
  preset: string;
}

// POST /api/task/execute - 执行任务（多模型）
router.post('/execute', async (req: Request, res: Response) => {
  try {
    const { input, models, mode, taskType } = req.body as ExecuteRequest;

    // 参数校验
    if (!input || typeof input !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid input: input is required',
      });
    }

    if (!models || !Array.isArray(models) || models.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'Invalid models: models array is required',
      });
    }

    const validModels = models.filter((m): m is ModelType =>
      ['claude', 'codex', 'gemini'].includes(m)
    );

    if (validModels.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'No valid models specified',
      });
    }

    const options: TaskOptions = {
      input,
      taskType: taskType || 'generate',
    };

    let result;
    if (mode === 'sequential') {
      result = await orchestrator.executeSequential(validModels, options);
    } else {
      result = await orchestrator.executeParallel(validModels, options);
    }

    res.json({
      success: true,
      ...result,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message,
    });
  }
});

// POST /api/task/execute-single - 执行单模型任务
router.post('/execute-single', async (req: Request, res: Response) => {
  try {
    const { input, model, taskType } = req.body as SingleExecuteRequest;

    if (!input || !model) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'input and model are required',
      });
    }

    const result = await orchestrator.executeSingle(model, {
      input,
      taskType: taskType || 'generate',
    });

    res.json({
      success: true,
      result: {
        model,
        ...result,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message,
    });
  }
});

// POST /api/task/execute-preset - 执行预设组合
router.post('/execute-preset', async (req: Request, res: Response) => {
  try {
    const { input, preset } = req.body as PresetExecuteRequest;

    if (!input || !preset) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: 'input and preset are required',
      });
    }

    if (!PRESETS[preset]) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_ERROR',
        message: `Unknown preset: ${preset}`,
        availablePresets: Object.keys(PRESETS),
      });
    }

    const result = await orchestrator.executePreset(preset, input, 'generate');

    res.json({
      success: true,
      preset,
      ...result,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message,
    });
  }
});

// GET /api/task/presets - 获取可用预设列表
router.get('/presets', (_req: Request, res: Response) => {
  res.json({
    success: true,
    presets: orchestrator.getAvailablePresets(),
  });
});

// GET /api/task/models - 获取模型状态
router.get('/models', async (_req: Request, res: Response) => {
  try {
    const status = await orchestrator.getModelStatus();
    res.json({
      success: true,
      models: status,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message,
    });
  }
});

export default router;
