import Redis from 'ioredis';
import { RedisMemoryServer } from 'redis-memory-server';

const globalForRedis = globalThis as typeof globalThis & {
  __E2E_REDIS__?: RedisMemoryServer;
};

export default async function globalSetup(): Promise<void> {
  const redisServer = new RedisMemoryServer();
  const host = await redisServer.getHost();
  const port = await redisServer.getPort();
  const url = `redis://${host}:${port}`;
  process.env.REDIS_URL = url;
  globalForRedis.__E2E_REDIS__ = redisServer;

  const client = new Redis(url, { maxRetriesPerRequest: null });
  try {
    await client.ping();
  } finally {
    await client.quit();
  }
}
