# API 接口文档

## 概述

| 项目 | 值 |
|------|-----|
| **REST API Base URL** | `http://localhost:3000/api` |
| **WebSocket URL** | `ws://localhost:3000` |
| **Content-Type** | `application/json` |
| **认证方式** | 无（API Key 存于服务端环境变量） |

---

## 目录

1. [REST API](#1-rest-api)
   - [执行任务](#11-post-apitaskexecute)
   - [健康检查](#12-get-apihealth)
   - [单模型调用](#13-post-apitaskexecute-single)
   - [预设组合](#14-post-apitaskexecute-preset)
   - [获取预设列表](#15-get-apitaskpresets)
   - [获取模型状态](#16-get-apitaskmodels)
   - [WebSocket 统计](#17-get-apiwsstats)
2. [WebSocket API](#2-websocket-api)
3. [错误码](#3-错误码)
4. [速率限制](#4-速率限制)

---

## 1. REST API

### 1.1 POST /api/task/execute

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
    "input": "解释以下代码的作用",
    "models": ["claude", "codex", "gemini"],
    "mode": "parallel",
    "taskType": "explain"
  }'
```

#### 响应参数

```typescript
{
  success: boolean;
  results: {
    claude: TaskResult;
    codex: TaskResult;
    gemini: TaskResult;
  };
  meta: {
    latency: Record<string, number>;
    errors: Record<string, string | null>;
    totalLatency: number;
  };
}

interface TaskResult {
  success: boolean;
  output: string;
  latency: number;
  error?: string;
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
    "codex": { "success": true, "output": "...", "latency": 567 },
    "gemini": { "success": true, "output": "...", "latency": 890 }
  },
  "meta": {
    "latency": { "claude": 1234, "codex": 567, "gemini": 890 },
    "errors": {},
    "totalLatency": 1234
  }
}
```

---

### 1.2 GET /api/health

检查服务健康状态。

#### 响应示例

```json
{
  "status": "healthy",
  "timestamp": "2025-01-31T10:00:00.000Z",
  "version": "1.0.0",
  "services": {
    "redis": "connected",
    "websocket": {
      "connections": 5,
      "uptime": 3600000
    }
  }
}
```

---

### 1.3 POST /api/task/execute-single

调用单个模型。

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

### 1.4 POST /api/task/execute-preset

使用预设的模型组合。

#### 预设类型

| 预设键 | 名称 | 模型组合 | 模式 |
|-------|------|---------|------|
| `plan-execute` | Plan + Execute | claude → codex | sequential |
| `full-comparison` | Full Comparison | claude + codex + gemini | parallel |
| `quick-review` | Quick Review | claude + gemini | parallel |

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

### 1.5 GET /api/task/presets

获取可用预设列表。

#### 响应示例

```json
{
  "success": true,
  "presets": [
    {
      "name": "Plan + Execute",
      "models": ["claude", "codex"],
      "mode": "sequential",
      "description": "Claude 规划 → Codex 执行"
    }
  ]
}
```

---

### 1.6 GET /api/task/models

获取各模型的可用状态。

#### 响应示例

```json
{
  "success": true,
  "models": {
    "claude": true,
    "codex": true,
    "gemini": false
  }
}
```

---

### 1.7 GET /api/ws/stats

获取 WebSocket 连接统计。

#### 响应示例

```json
{
  "success": true,
  "stats": {
    "totalConnections": 5,
    "uptime": 3600000
  }
}
```

---

## 2. WebSocket API

### 2.1 连接

```javascript
const ws = new WebSocket('ws://localhost:3000');

ws.onopen = () => {
  console.log('Connected!');
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  // 处理消息
};
```

### 2.2 事件类型

#### 连接确认

```json
{
  "event": "connected",
  "clientId": "abc123",
  "timestamp": "2025-01-31T10:00:00.000Z"
}
```

#### 任务进度

```json
{
  "event": "task:progress",
  "taskId": "task-123456-1",
  "model": "claude",
  "status": "started" | "progress" | "completed" | "error",
  "message": "Starting Claude task...",
  "data": { "output": "...", "latency": 1234 }
}
```

#### 任务完成

```json
{
  "event": "task:completed",
  "taskId": "task-123456-1",
  "model": "claude",
  "success": true,
  "output": "...",
  "latency": 1234
}
```

### 2.3 订阅任务

```javascript
// 发送订阅消息
ws.send(JSON.stringify({
  action: 'subscribe-task',
  taskId: 'task-123456-1'
}));
```

### 2.4 前端集成示例

```typescript
import { ws, wsConnect, wsOnProgress, wsOnCompleted } from './services/api';

// 连接
wsConnect();

// 监听进度
const unsubProgress = wsOnProgress((data) => {
  console.log('Progress:', data.model, data.message);
});

// 监听完成
const unsubCompleted = wsOnCompleted((data) => {
  console.log('Completed:', data.model, data.latency, 'ms');
});

// 清理
// unsubProgress();
// unsubCompleted();
```

---

## 3. 错误码

| 错误码 | HTTP 状态码 | 说明 |
|-------|------------|------|
| `VALIDATION_ERROR` | 400 | 请求参数校验失败 |
| `MODEL_NOT_FOUND` | 400 | 请求的模型不存在 |
| `MODEL_ERROR` | 500 | 模型调用失败 |
| `RATE_LIMIT_EXCEEDED` | 429 | 超出速率限制 |
| `TIMEOUT_ERROR` | 504 | 请求超时 |
| `INTERNAL_ERROR` | 500 | 服务器内部错误 |
| `NOT_FOUND` | 404 | 资源不存在 |

#### 错误响应示例

```json
{
  "success": false,
  "error": "VALIDATION_ERROR",
  "message": "Invalid input: input is required"
}
```

---

## 4. 速率限制

| 端点 | 限制 | 窗口 |
|-----|------|------|
| POST /api/task/* | 60 请求/分钟 | 滑动窗口 |
| GET /api/health | 无限制 | - |
| GET /api/ws/stats | 30 请求/分钟 | 滑动窗口 |

#### 超限响应

```json
{
  "success": false,
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "请求过于频繁，请稍后再试",
  "retryAfter": 30
}
```

---

## 5. 缓存策略

### 5.1 Redis 缓存

- **TTL**: 1 小时（3600 秒）
- **缓存键**: `ai-sdk:{hash}`
- **缓存内容**: 成功的任务结果

### 5.2 缓存命中

当发送相同输入到相同模型时，直接返回缓存结果（毫秒级响应）。

### 5.3 清除缓存

```bash
# 清除所有缓存
curl -X DELETE http://localhost:3000/api/task/cache

# 清除特定模型缓存
curl -X DELETE http://localhost:3000/api/task/cache?model=claude
```

---

## 6. 完整使用流程

### 6.1 同步调用（REST）

```bash
# 1. 执行任务
curl -X POST http://localhost:3000/api/task/execute \
  -H "Content-Type: application/json" \
  -d '{
    "input": "解释这个函数",
    "models": ["claude"],
    "mode": "parallel",
    "taskType": "explain"
  }'

# 2. 检查健康
curl http://localhost:3000/api/health
```

### 6.2 实时调用（WebSocket + REST）

```javascript
// 1. 建立 WebSocket 连接
const ws = new WebSocket('ws://localhost:3000');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (data.event === 'task:progress') {
    console.log('Progress:', data);
  }
};

// 2. 发送 REST 请求
const response = await fetch('/api/task/execute', {
  method: 'POST',
  body: JSON.stringify({
    input: '解释这个函数',
    models: ['claude', 'codex'],
    mode: 'parallel',
    taskType: 'explain'
  })
});

const result = await response.json();
// 实时进度通过 WebSocket 推送
```

---

*文档版本：V2.0*
*最后更新：2025-01-31*
