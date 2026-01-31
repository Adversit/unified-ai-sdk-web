#!/bin/bash

# 创建必要的目录
mkdir -p logs
mkdir -p backend/dist
mkdir -p frontend/dist

# 检查 .env 文件
if [ ! -f .env ]; then
  echo "⚠️  .env 文件不存在，已创建模板"
  cp .env.example .env
  echo "请编辑 .env 文件填入 API Keys"
fi

echo "✅ 项目初始化完成！"
echo ""
echo "启动命令："
echo "  开发模式: npm run dev"
echo "  前端:     npm run dev:frontend"
echo "  后端:     npm run dev:backend"
echo ""
echo "Docker 部署："
echo "  docker-compose up -d"
