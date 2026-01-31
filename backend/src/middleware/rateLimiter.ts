// 速率限制中间件
import { Request, Response, NextFunction } from 'express';

interface RateLimitConfig {
  windowMs: number; // 时间窗口（毫秒）
  maxRequests: number; // 最大请求数
  message: string;
}

interface RateLimitInfo {
  count: number;
  resetTime: number;
}

// 内存存储（生产环境建议用 Redis）
const rateLimitStore = new Map<string, RateLimitInfo>();

export function createRateLimiter(config: RateLimitConfig) {
  const { windowMs, maxRequests, message } = config;

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.connection.remoteAddress || 'unknown';
    const now = Date.now();

    // 获取或创建记录
    let info = rateLimitStore.get(key);
    
    if (!info || now > info.resetTime) {
      // 新窗口
      info = {
        count: 1,
        resetTime: now + windowMs,
      };
    } else {
      info.count++;
    }

    rateLimitStore.set(key, info);

    // 设置响应头
    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - info.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(info.resetTime / 1000));

    // 检查是否超出限制
    if (info.count > maxRequests) {
      return res.status(429).json({
        success: false,
        error: 'RATE_LIMIT_EXCEEDED',
        message,
        retryAfter: Math.ceil((info.resetTime - now) / 1000),
      });
    }

    next();
  };
}

// 清理过期记录（每分钟）
setInterval(() => {
  const now = Date.now();
  for (const [key, info] of rateLimitStore.entries()) {
    if (now > info.resetTime) {
      rateLimitStore.delete(key);
    }
  }
}, 60000);

// 预设配置
export const rateLimiters = {
  // 默认限制：60 请求/分钟
  default: createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 60,
    message: '请求过于频繁，请稍后再试',
  }),

  // 严格限制：10 请求/分钟
  strict: createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 10,
    message: '请求过于频繁，请稍后再试',
  }),

  // 健康检查无限制
  healthCheck: (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-RateLimit-Limit', 'unlimited');
    next();
  },
};
