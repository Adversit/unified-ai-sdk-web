# API 接口文档

## 概述

- **Base URL:** `http://localhost:3000/api`
- **Content-Type:** `application/json`
- **认证方式:** 无（API Key 存于服务端环境变量）

---

## 1. 执行任务接口

### POST /api/task/execute

在指定模式下执行 AI 任务，支持单模型或多模型调用。

#### 请求参数

```typescript
{
  // 用户输入的任务内容
  input: string;

  // 要调用的模型列表
  models: ('claude' | 'codex' | 'gemini')[];

  // 执行模式
  mode: 'parallel' | 'sequential';

  // 任务类型（用于 prompt 优化）
  taskType: 'explain' | 'generate' | 'refactor' | 'review';
}
```

#### 请求示例

```bash
curl -X POST http://localhost:3000/api/task/execute \
  -H "Content-Type: application/json" \
  -d '{
    "input": "解释以下代码的作用：function add(a, b) { return a + b; }",
    "models": ["claude", "codex", "gemini"],
    "mode": "parallel",
    "taskType": "explain"
  }'
```

#### 响应参数

```typescript
{
  // 任务执行状态
  success: boolean;

  // 各模型执行结果
  results: {
    claude: {
      success: boolean;
      output: string;
      latency: number;  // ms
      error?: string;
    };
    codex: { ... };
    gemini: { ... };
  };

  // 元信息
  meta: {
    // 各模型延迟
    latency: {
      claude: number;
      codex: number;
      gemini: number;
    };

    // 错误信息
    errors: {
      claude?: string;
      codex?: string;
      gemini?: string;
    };

    // 总耗时
    totalLatency: number;
  };
}
```

#### 响应示例

```json
{
  "success": true,
  "results": {
    "claude": {
      "success": true,
      "output": "这是一个简单的加法函数...",
      "latency": 1234
    },
    "codex": {
      "success": true,
      "output": "该函数接受两个参数 a 和 b，返回它们的和。",
      "latency": 567
    },
    "gemini": {
      "success": true,
      "output": "这是一个基础的数学运算函数...",
      "latency": 890
    }
  },
  "meta": {
    "latency": {
      "claude": 1234,
      "codex": 567,
      "gemini": 890
    },
    "errors": {},
    "totalLatency": 1234
  }
}
```

#### 错误响应

```json
{
  "success": false,
  "error": "VALIDATION_ERROR",
  "message": "Invalid input: input is required",
  "details": {
    "field": "input",
    "reason": "Input cannot be empty"
  }
}
```

---

## 2. 健康检查接口

### GET /api/health

检查服务健康状态。

#### 响应示例

```json
{
  "status": "healthy",
  "timestamp": "2025-01-31T10:00:00.000Z",
  "services": {
    "claude": "available",
    "codex": "available",
    "gemini": "available"
  }
}
```

---

## 3. 单模型调用接口

### POST /api/task/execute-single

调用单个模型（适用于特定场景）。

#### 请求参数

```typescript
{
  input: string;
  model: 'claude' | 'codex' | 'gemini';
  taskType: 'explain' | 'generate' | 'refactor' | 'review';
}
```

#### 响应示例

```json
{
  "success": true,
  "result": {
    "model": "claude",
    "output": "...",
    "latency": 1234
  }
}
```

---

## 4. 预设组合接口

### POST /api/task/execute-preset

使用预设的模型组合和执行模式。

#### 预设类型

| 预设名称 | 模型组合 | 模式 | 说明 |
|---------|---------|------|------|
| `plan-execute` | claude + codex | sequential | 规划 + 执行 |
| `full-comparison` | claude + codex + gemini | parallel | 三模型对比 |
| `quick-review` | claude + gemini | parallel | 快速审查 |

#### 请求参数

```typescript
{
  input: string;
  preset: 'plan-execute' | 'full-comparison' | 'quick-review';
}
```

#### 响应示例

```json
{
  "success": true,
  "preset": "plan-execute",
  "results": { ... },
  "meta": { ... }
}
```

---

## 5. 错误码定义

| 错误码 | 说明 |
|-------|------|
| `VALIDATION_ERROR` | 请求参数校验失败 |
| `MODEL_NOT_FOUND` | 请求的模型不存在 |
| `MODEL_ERROR` | 模型调用失败 |
| `TIMEOUT_ERROR` | 请求超时 |
| `INTERNAL_ERROR` | 服务器内部错误 |

---

## 6. 速率限制

| 端点 | 限制 |
|-----|------|
| POST /api/task/execute | 60 请求/分钟 |
| GET /api/health | 无限制 |

---

*文档版本：V1.0*
*最后更新：2025-01-31*
