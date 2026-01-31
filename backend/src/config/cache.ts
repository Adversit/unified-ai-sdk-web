// Redis 缓存配置
import Redis from 'ioredis';
import { logger } from './logger.js';

export interface CacheOptions {
  ttl: number; // 过期时间（秒）
  prefix: string;
}

// 默认配置
const defaultOptions: CacheOptions = {
  ttl: 3600, // 1小时
  prefix: 'ai-sdk:',
};

class RedisCache {
  private client: Redis | null = null;
  private options: CacheOptions;
  private connected: boolean = false;

  constructor(options: Partial<CacheOptions> = {}) {
    this.options = { ...defaultOptions, ...options };
  }

  // 连接 Redis
  async connect(url?: string): Promise<void> {
    const redisUrl = url || process.env.REDIS_URL;

    if (!redisUrl) {
      logger.warn('Redis URL not configured, caching disabled');
      return;
    }

    try {
      this.client = new Redis(redisUrl, {
        maxRetriesPerRequest: 3,
        retryDelayOnFailover: 100,
        enableReadyCheck: true,
        lazyConnect: true,
      });

      await this.client.connect();
      this.connected = true;
      logger.info('Redis connected successfully');

      // 错误处理
      this.client.on('error', (err) => {
        logger.error('Redis error:', err);
        this.connected = false;
      });

      this.client.on('connect', () => {
        this.connected = true;
      });
    } catch (error) {
      logger.error('Failed to connect Redis:', error);
      this.connected = false;
    }
  }

  // 生成缓存键
  private getKey(key: string): string {
    return `${this.options.prefix}${key}`;
  }

  // 获取值
  async get<T>(key: string): Promise<T | null> {
    if (!this.connected || !this.client) return null;

    try {
      const value = await this.client.get(this.getKey(key));
      if (value) {
        logger.debug(`Cache hit: ${key}`);
        return JSON.parse(value) as T;
      }
      logger.debug(`Cache miss: ${key}`);
      return null;
    } catch (error) {
      logger.error(`Cache get error for ${key}:`, error);
      return null;
    }
  }

  // 设置值
  async set<T>(key: string, value: T, ttl?: number): Promise<boolean> {
    if (!this.connected || !this.client) return false;

    try {
      const serialized = JSON.stringify(value);
      const expiry = ttl || this.options.ttl;
      await this.client.setex(this.getKey(key), expiry, serialized);
      logger.debug(`Cache set: ${key} (TTL: ${expiry}s)`);
      return true;
    } catch (error) {
      logger.error(`Cache set error for ${key}:`, error);
      return false;
    }
  }

  // 删除值
  async delete(key: string): Promise<boolean> {
    if (!this.connected || !this.client) return false;

    try {
      await this.client.del(this.getKey(key));
      logger.debug(`Cache deleted: ${key}`);
      return true;
    } catch (error) {
      logger.error(`Cache delete error for ${key}:`, error);
      return false;
    }
  }

  // 清空前缀匹配的所有键
  async clearPattern(pattern: string): Promise<boolean> {
    if (!this.connected || !this.client) return false;

    try {
      const keys = await this.client.keys(`${this.options.prefix}${pattern}*`);
      if (keys.length > 0) {
        await this.client.del(...keys);
        logger.info(`Cache cleared ${keys.length} keys matching: ${pattern}*`);
      }
      return true;
    } catch (error) {
      logger.error(`Cache clear error for pattern ${pattern}:`, error);
      return false;
    }
  }

  // 健康检查
  async ping(): Promise<boolean> {
    if (!this.connected || !this.client) return false;

    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }

  // 断开连接
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.connected = false;
      logger.info('Redis disconnected');
    }
  }

  // 检查是否已连接
  isConnected(): boolean {
    return this.connected;
  }
}

// 单例实例
export const cache = new RedisCache();

// 便捷函数
export const cacheGet = <T>(key: string) => cache.get<T>(key);
export const cacheSet = <T>(key: string, value: T, ttl?: number) =>
  cache.set(key, value, ttl);
export const cacheDelete = (key: string) => cache.delete(key);
