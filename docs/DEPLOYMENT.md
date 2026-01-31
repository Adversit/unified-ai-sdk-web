# 部署指南

## 目录

- [环境要求](#环境要求)
- [本地开发](#本地开发)
- [Docker 部署](#docker-部署)
- [生产环境配置](#生产环境配置)
- [监控与日志](#监控与日志)
- [故障排查](#故障排查)

---

## 环境要求

| 组件 | 最低版本 | 推荐版本 |
|------|---------|---------|
| Node.js | 18.0.0 | 20.x LTS |
| npm | 9.0.0 | 10.x |
| Redis | 7.0 | 7.2 |
| Docker | 20.10 | 24.x |

---

## 本地开发

### 1. 克隆项目

```bash
git clone https://github.com/Adversit/unified-ai-sdk-web.git
cd unified-ai-sdk-web
```

### 2. 安装依赖

```bash
# 安装所有依赖
npm run install:all

# 或分别安装
cd frontend && npm install
cd ../backend && npm install
```

### 3. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，填入你的 API Keys
```

```env
# 必需
CLAUDE_API_KEY=sk-ant-api03-...
CODEX_API_KEY=sk-...
GEMINI_API_KEY=AIza...

# Redis（开发环境可选）
REDIS_URL=redis://localhost:6379

# 服务器配置
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

### 4. 启动 Redis（可选）

```bash
# 使用 Docker
docker run -d --name redis \
  -p 6379:6379 \
  redis:7-alpine

# 或本地安装
brew install redis && redis-server
```

### 5. 启动开发服务器

```bash
# 同时启动前后端
npm run dev

# 分别启动
npm run dev:frontend  # http://localhost:5173
npm run dev:backend   # http://localhost:3000
```

---

## Docker 部署

### 1. 构建并运行

```bash
# 基础部署（无 Redis）
docker-compose up -d

# 完整部署（含 Redis）
docker-compose -f docker-compose.yml up -d
```

### 2. 查看日志

```bash
docker-compose logs -f

# 仅查看应用日志
docker-compose logs -f unified-ai-sdk
```

### 3. 停止服务

```bash
docker-compose down

# 清除数据卷
docker-compose down -v
```

### 4. 生产环境构建

```bash
# 构建生产镜像
docker build -t unified-ai-sdk:latest .

# 或使用 docker-compose
docker-compose -f docker-compose.yml build
```

---

## 生产环境配置

### 1. 环境变量

```env
# API Keys（必需）
CLAUDE_API_KEY=sk-ant-api03-...
CODEX_API_KEY=sk-...
GEMINI_API_KEY=AIza...

# Redis（生产环境推荐）
REDIS_URL=redis://your-redis-host:6379

# 服务器配置
PORT=3000
NODE_ENV=production
CORS_ORIGIN=https://your-domain.com

# 日志级别
LOG_LEVEL=warn
```

### 2. Nginx 配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 重定向到 HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/ssl/certs/your-domain.crt;
    ssl_certificate_key /etc/ssl/private/your-domain.key;

    # 前端静态文件
    location / {
        root /var/www/unified-ai-sdk/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket 代理
    location /socket.io/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### 3. Systemd 服务配置

```ini
# /etc/systemd/system/unified-ai-sdk.service
[Unit]
Description=Unified AI SDK Web Platform
After=network.target redis.service
Wants=redis.service

[Service]
Type=simple
User=www-data
Group=www-data
WorkingDirectory=/opt/unified-ai-sdk
ExecStart=/opt/unified-ai-sdk/backend/dist/index.js
Restart=always
RestartSec=10
Environment=NODE_ENV=production
EnvironmentFile=/opt/unified-ai-sdk/.env

[Install]
WantedBy=multi-user.target
```

```bash
# 启用并启动服务
sudo systemctl daemon-reload
sudo systemctl enable unified-ai-sdk
sudo systemctl start unified-ai-sdk
sudo systemctl status unified-ai-sdk
```

---

## 监控与日志

### 1. 健康检查

```bash
# REST API 健康检查
curl http://localhost:3000/api/health

# 预期响应
{
  "status": "healthy",
  "services": {
    "redis": "connected",
    "websocket": { "connections": 5 }
  }
}
```

### 2. 日志位置

| 日志类型 | 位置 |
|---------|------|
| 应用日志 | `./backend/logs/combined.log` |
| 错误日志 | `./backend/logs/error.log` |
| Docker 日志 | `docker-compose logs` |

### 3. 日志级别

| 级别 | 说明 |
|------|------|
| `error` | 仅错误 |
| `warn` | 警告和错误 |
| `info` | 信息（默认） |
| `debug` | 调试信息 |

### 4. 监控指标

- **API 响应时间**: `GET /api/health` 返回 `totalLatency`
- **WebSocket 连接数**: `GET /api/ws/stats`
- **模型可用性**: `GET /api/task/models`
- **Redis 连接状态**: `GET /api/health`

---

## 故障排查

### 1. 常见问题

#### Q: WebSocket 无法连接

```bash
# 检查端口是否开放
netstat -tlnp | grep 3000

# 检查防火墙
ufw status
```

#### Q: Redis 连接失败

```bash
# 测试 Redis 连接
redis-cli -h localhost -p 6379 ping
# 预期响应: PONG

# 检查 Docker Redis
docker exec -it ai-sdk-redis redis-cli ping
```

#### Q: API 请求返回 429

减少请求频率，或配置更高的速率限制：

```env
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW=60000
```

#### Q: 模型返回错误

```bash
# 检查模型状态
curl http://localhost:3000/api/task/models

# 检查 API Keys
# 确认 .env 文件中的密钥正确
```

### 2. 调试模式

```bash
# 启用详细日志
LOG_LEVEL=debug npm run dev:backend
```

### 3. 重置缓存

```bash
# 通过 API 清除缓存
curl -X DELETE http://localhost:3000/api/task/cache

# 清除 Redis 数据
redis-cli FLUSHALL
```

### 4. 查看实时日志

```bash
# 使用 tail
tail -f backend/logs/combined.log

# 使用 Docker
docker-compose logs -f --tail=100
```

---

## 性能优化

### 1. Redis 缓存

- 缓存 TTL: 1 小时
- 按输入内容哈希生成缓存键
- 相同请求直接返回缓存结果

### 2. 连接池

- HTTP 连接超时: 30 秒
- 最大并发请求: 10
- WebSocket ping 间隔: 25 秒

### 3. 资源限制

```yaml
# docker-compose.yml 中添加
deploy:
  resources:
    limits:
      cpus: '2'
      memory: 1G
    reservations:
      cpus: '0.5'
      memory: 512M
```

---

*文档版本：V1.0*
*最后更新：2025-01-31*
