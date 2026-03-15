import { Queue } from "bullmq";
import { getRedisConnection } from "./redis";

const connection = getRedisConnection();

export const dnsCheckQueue = new Queue("dns-check", {
  connection,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

export const blacklistQueue = new Queue("blacklist-check", {
  connection,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

export const alertQueue = new Queue("alert", {
  connection,
  defaultJobOptions: {
    removeOnComplete: 100,
    removeOnFail: 50,
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
  },
});
