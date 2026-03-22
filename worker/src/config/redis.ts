import IORedis from "ioredis";

import { env } from "./env";

export const redisConnection = {
  url: env.REDIS_URL,
};

export const verifyRedisConnection = async () => {
  const client = new IORedis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });

  try {
    await client.connect();
    await client.ping();
  } finally {
    client.disconnect();
  }
};
