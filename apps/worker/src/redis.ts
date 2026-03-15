import IORedis from "ioredis";

let _redis: IORedis | null = null;

export function getRedis(): IORedis {
  if (!_redis) {
    _redis = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
      maxRetriesPerRequest: null,
    });
  }
  return _redis;
}

// Returns a plain connection options object for BullMQ
// (avoids dual-version IORedis type mismatch)
export function getRedisConnection(): { url: string } {
  return { url: process.env.REDIS_URL ?? "redis://localhost:6379" };
}
