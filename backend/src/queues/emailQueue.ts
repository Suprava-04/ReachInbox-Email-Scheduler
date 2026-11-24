
import { Queue } from "bullmq";
import IORedis from "ioredis";

const connection = process.env.REDIS_URL
  ? new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
    })
  : new IORedis({
      host: "127.0.0.1",
      port: 6379,
      maxRetriesPerRequest: null,
    });

export const emailQueue = new Queue("email-queue", {
  connection,
});

console.log("Email queue connected to Redis");
