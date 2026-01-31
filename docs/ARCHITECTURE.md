# 架构设计文档

## 1. 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        Unified AI SDK Web Platform              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐    ┌─────────────────────────────────────┐    │
│  │   Browser   │    │          Frontend (SPA)             │    │
│  │  (Client)   │    │  ┌─────────┬─────────┬─────────┐   │    │
│  │             │    │  │  Input  │  Model  │ Output  │   │    │
│  │  React App  │◄───►│  │  Panel  │Selector │ Panel   │   │    │
│  │             │    │  └─────────┴─────────┴─────────┘   │    │
│  └─────────────┘    └─────────────────────────────────────┘    │
│         │                          │                             │
│         │         REST API         │                             │
│         └──────────────────────────┘                             │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                     Backend (Node.js)                      │  │
│  │  ┌─────────────────────────────────────────────────────┐   │  │
│  │  │                  API Layer                          │   │  │
│  │  │  ┌─────────────────────────────────────────────┐   │   │  │
│  │  │  │           Orchestrator                      │   │   │  │
│  │  │  │  (Task Dispatch & Result Aggregation)       │   │   │  │
│  │  │  └─────────────────────────────────────────────┘   │   │  │
│  │  │                      │                             │   │  │
│  │  │  ┌───────────────────┼───────────────────┐        │   │  │
│  │  │  ▼                   ▼                   ▼        │   │  │
│  │  │ ┌─────────┐    ┌─────────┐    ┌─────────┐       │   │  │
│  │  │ │ Claude  │    │ Codex   │    │ Gemini  │       │   │  │
│  │  │ │ Service │    │ Service │    │ Service │       │   │  │
│  │  │ └────┬────┘    └────┬────┘    └────┬────┘       │   │  │
│  │  │      │              │              │             │   │  │
│  │  │      └──────────────┼──────────────┘             │   │  │
│  │  │                     ▼                             │   │  │
│  │  │              SDK Adapters                         │   │  │
│  │  │    (Unified Interface per Provider)               │   │  │
│  │  └─────────────────────────────────────────────────────┘   │  │
│  │                         │                                 │  │
│  │  ┌──────────────────────┼──────────────────────┐        │  │
│  │  ▼                      ▼                      ▼        │  │
│  │ ┌────────────┐    ┌────────────┐    ┌────────────┐     │  │
│  │ │ Claude SDK │    │ Codex SDK  │    │ Gemini SDK │     │  │
│  │ └────────────┘    └────────────┘    └────────────┘     │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## 2. 前后端职责边界

### Frontend (React SPA)

| 模块 | 职责 |
|------|------|
| InputPanel | 用户输入框、任务类型选择 |
| ModelSelector | 模型多选、预设组合 |
| OutputPanel | 结果展示、Markdown 渲染、代码高亮 |
| App | 状态管理、API 调用协调 |

### Backend (Node.js + TypeScript)

| 模块 | 职责 |
|------|------|
| API Routes | REST 接口定义、参数校验 |
| Orchestrator | 任务分发、结果聚合、错误处理 |
| Services | SDK 封装、统一调用接口 |
| Config | 环境变量管理、类型定义 |

## 3. 数据流设计

### 3.1 单模型调用流程

```
User Input → Frontend → POST /api/task/execute → API Route
                                                         │
                         ┌───────────────────────────────┘
                         ▼
                    Orchestrator
                         │
                         ▼
                 ClaudeService.execute()
                         │
                         ▼
                  Claude SDK API
                         │
                         ▼
              Service Result → Orchestrator
                         │
                         ▼
              Response { output, latency }
                         │
                         ▼
              Frontend → Render Output
```

### 3.2 多模型并行调用流程

```
User Input → Frontend → POST /api/task/execute (mode: parallel)
                                                         │
                         ┌───────────────────────────────┘
                         ▼
                    Orchestrator
                         │
          ┌──────────────┼──────────────┐
          ▼              ▼              ▼
    ClaudeService  CodexService  GeminiService
          │              │              │
          └──────────────┼──────────────┘
                         │
                         ▼
              Promise.all([...results])
                         │
                         ▼
    { claude: {...}, codex: {...}, gemini: {...} }
                         │
                         ▼
              Frontend → Multi-Column Render
```

### 3.3 顺序调用流程（Pipeline）

```
User Input → Claude Service → Claude Output
                                   │
                                   ▼
                           Codex Service → Final Output
```

## 4. 统一服务接口设计

### 4.1 Service Interface

```typescript
// backend/src/services/base.interface.ts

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
```

### 4.2 Claude Service 实现

```typescript
// backend/src/services/claude.service.ts

import { AIService, TaskOptions, TaskResult } from './base.interface';
import { Anthropic } from '@anthropic-ai/sdk';

export class ClaudeService implements AIService {
  name = 'claude';
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async executeTask(options: TaskOptions): Promise<TaskResult> {
    const startTime = Date.now();
    try {
      const response = await this.client.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        messages: [{ role: 'user', content: options.input }],
      });

      return {
        success: true,
        output: response.content[0].text,
        latency: Date.now() - startTime,
      };
    } catch (error) {
      return {
        success: false,
        output: '',
        latency: Date.now() - startTime,
        error: error.message,
      };
    }
  }

  async healthCheck(): Promise<boolean> {
    // 实现健康检查
    return true;
  }
}
```

### 4.3 统一 Orchestrator

```typescript
// backend/src/orchestrator/task.orchestrator.ts

import { TaskOptions, TaskResult } from '../services/base.interface';
import { ClaudeService } from '../services/claude.service';
import { CodexService } from '../services/codex.service';
import { GeminiService } from '../services/gemini.service';

export type ModelType = 'claude' | 'codex' | 'gemini';

interface MultiModelResult {
  results: Record<ModelType, TaskResult>;
  meta: {
    latency: Record<ModelType, number>;
    errors: Record<ModelType, string | null>;
  };
}

export class TaskOrchestrator {
  private services: Record<ModelType, AIService>;

  constructor() {
    this.services = {
      claude: new ClaudeService(process.env.CLAUDE_API_KEY!),
      codex: new CodexService(process.env.CODEX_API_KEY!),
      gemini: new GeminiService(process.env.GEMINI_API_KEY!),
    };
  }

  async executeSingle(
    model: ModelType,
    options: TaskOptions
  ): Promise<TaskResult> {
    return this.services[model].executeTask(options);
  }

  async executeParallel(
    models: ModelType[],
    options: TaskOptions
  ): Promise<MultiModelResult> {
    const startTime = Date.now();
    const results: Record<ModelType, TaskResult> = {} as Record<ModelType, TaskResult>;

    await Promise.all(
      models.map(async (model) => {
        results[model] = await this.services[model].executeTask(options);
      })
    );

    const meta = {
      latency: {} as Record<ModelType, number>,
      errors: {} as Record<ModelType, string | null>,
    };

    for (const model of models) {
      meta.latency[model] = results[model].latency;
      meta.errors[model] = results[model].error || null;
    }

    return {
      results,
      meta: {
        ...meta,
        totalLatency: Date.now() - startTime,
      },
    };
  }

  async executeSequential(
    models: ModelType[],
    options: TaskOptions
  ): Promise<MultiModelResult> {
    // 顺序执行实现
    const results: Record<ModelType, TaskResult> = {} as Record<ModelType, TaskResult>;
    const startTime = Date.now();

    for (const model of models) {
      results[model] = await this.services[model].executeTask(options);
    }

    return {
      results,
      meta: {
        latency: { ...results },
        errors: {},
        totalLatency: Date.now() - startTime,
      },
    };
  }
}
```

## 5. 目录结构详解

```
unified-ai-sdk-web/
├── frontend/                          # React 前端项目
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── InputPanel.tsx        # 输入面板组件
│   │   │   ├── ModelSelector.tsx     # 模型选择器组件
│   │   │   ├── OutputPanel.tsx       # 输出展示组件
│   │   │   └── LoadingSpinner.tsx    # 加载动画
│   │   ├── hooks/
│   │   │   ├── useTaskExecution.ts   # 任务执行 Hook
│   │   │   └── useModelConfig.ts     # 模型配置 Hook
│   │   ├── pages/
│   │   │   └── HomePage.tsx          # 首页
│   │   ├── services/
│   │   │   └── api.ts                # API 调用封装
│   │   ├── styles/
│   │   │   ├── App.css
│   │   │   └── components.css
│   │   ├── App.tsx
│   │   └── index.tsx
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/                           # Node.js 后端项目
│   ├── src/
│   │   ├── services/
│   │   │   ├── base.interface.ts     # 服务接口定义
│   │   │   ├── claude.service.ts     # Claude SDK 封装
│   │   │   ├── codex.service.ts      # Codex SDK 封装
│   │   │   └── gemini.service.ts     # Gemini SDK 封装
│   │   ├── orchestrator/
│   │   │   └── task.orchestrator.ts  # 任务编排器
│   │   ├── routes/
│   │   │   └── task.routes.ts        # 任务相关路由
│   │   ├── config/
│   │   │   └── env.ts                # 环境变量配置
│   │   ├── middleware/
│   │   │   └── errorHandler.ts       # 错误处理中间件
│   │   └── index.ts                  # 入口文件
│   ├── package.json
│   └── tsconfig.json
│
├── docs/                              # 文档目录
│   ├── PRD.md                         # 产品需求文档
│   ├── ARCHITECTURE.md                # 架构设计文档
│   └── API.md                         # API 接口文档
│
├── scripts/
│   └── setup.sh                       # 环境初始化脚本
│
├── .env.example                       # 环境变量模板
├── .gitignore
├── README.md
└── package.json                       # 根目录 package.json（可选）
```

## 6. 技术选型理由

### 6.1 前端技术栈

| 技术 | 选择理由 |
|------|----------|
| **React** | 生态成熟、组件化开发友好、状态管理灵活 |
| **TypeScript** | 类型安全、代码可维护性强 |
| **Vite** | 开发启动快、构建优化好 |
| **Axios** | HTTP 请求封装简洁、拦截器支持 |
| **react-markdown** | Markdown 渲染、代码高亮支持 |

### 6.2 后端技术栈

| 技术 | 选择理由 |
|------|----------|
| **Node.js + Express** | 轻量、异步 I/O 适合 I/O 密集型 AI 调用 |
| **TypeScript** | 类型安全、与前端统一语言 |
| **dotenv** | 环境变量管理简洁 |
| **官方 SDK** | 稳定性好、文档完善 |

## 7. 安全性设计

### 7.1 API Key 管理

```
┌─────────────────────────────────────────┐
│           Environment Variables          │
├─────────────────────────────────────────┤
│ CLAUDE_API_KEY=sk-...                   │
│ CODEX_API_KEY=sk-...                    │
│ GEMINI_API_KEY=AIza...                  │
│                                         │
│ ⚠️ Keys NEVER exposed to frontend       │
└─────────────────────────────────────────┘
```

### 7.2 请求流程安全

```
Browser → API Route → Orchestrator → Services → SDKs
   │           │            │           │
   │           │            │           │
   └── HTTPS ──┴── HTTPS ───┴── HTTPS ──┘
```

所有通信走 HTTPS，API Key 仅存在于服务端环境变量。

## 8. 扩展性考虑

### 8.1 新增模型支持

```typescript
// 1. 创建新服务
export class NewModelService implements AIService {
  name = 'newmodel';
  async executeTask(options: TaskOptions): Promise<TaskResult> {
    // 实现
  }
}

// 2. 注册到 Orchestrator
this.services.newmodel = new NewModelService(process.env.NEWMODEL_API_KEY!);

// 3. 前端 ModelSelector 添加新选项
```

### 8.2 新增执行模式

```typescript
// Orchestrator 可扩展
async executeAgentMode(prompt: string): Promise<TaskResult> {
  // Agent 模式实现
}
```

---

*文档版本：V1.0*
*最后更新：2025-01-31*
