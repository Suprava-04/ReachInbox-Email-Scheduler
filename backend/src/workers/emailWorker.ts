
import "dotenv/config";
import { Worker, DelayedError } from "bullmq";
import IORedis from "ioredis";
import nodemailer from "nodemailer";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const connection = process.env.REDIS_URL
  ? new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: null,
    })
  : new IORedis({
      host: "127.0.0.1",
      port: 6379,
      maxRetriesPerRequest: null,
    });

// Atomically enforces minimum delay and hourly limit per campaign.
const rateLimitScript = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local minDelay = tonumber(ARGV[2])
local hourlyLimit = tonumber(ARGV[3])
local jobId = ARGV[4]

redis.call("ZREMRANGEBYSCORE", key, "-inf", now - 3600000)

local count = redis.call("ZCARD", key)
local wait = 0

local latest = redis.call("ZREVRANGE", key, 0, 0, "WITHSCORES")

if #latest > 0 then
  local lastTime = tonumber(latest[2])
  wait = math.max(wait, lastTime + minDelay - now)
end

if count >= hourlyLimit then
  local oldest = redis.call("ZRANGE", key, 0, 0, "WITHSCORES")
  if #oldest > 0 then
    local oldestTime = tonumber(oldest[2])
    wait = math.max(wait, oldestTime + 3600000 - now)
  end
end

if wait > 0 then
  return wait
end

redis.call("ZADD", key, now, jobId)
redis.call("EXPIRE", key, 7200)

return 0
`;

const emailWorker = new Worker(
  "email-queue",
  async (job, token) => {
    const { recipientId, email, subject, body } = job.data;

    const recipient = await prisma.recipient.findUnique({
      where: { id: recipientId },
      include: { campaign: true },
    });

    if (!recipient) {
      throw new Error("Recipient not found in database.");
    }

    // Prevent sending an email that was already marked as sent.
    if (recipient.status === "SENT") {
      console.log("Already sent, skipping:", email);
      return;
    }

    // Select the least recently used enabled sender.
    const sender = await prisma.sender.findFirst({
      where: { enabled: true },
      orderBy: [
        { lastUsedAt: "asc" },
        { createdAt: "asc" },
      ],
    });

    if (!sender) {
      throw new Error("No enabled sender accounts available.");
    }

    const campaign = recipient.campaign;
    const now = Date.now();

    // Apply campaign-level rate limiting.
    const waitMs = Number(
      await connection.eval(
        rateLimitScript,
        1,
        `campaign-rate:${campaign.id}`,
        now,
        campaign.minDelaySeconds * 1000,
        campaign.hourlyLimit,
        String(job.id)
      )
    );

    if (waitMs > 0) {
      console.log(
        `Rate limit reached. Retrying in ${Math.ceil(waitMs / 1000)} seconds.`
      );

      await job.moveToDelayed(Date.now() + waitMs, token);
      throw new DelayedError();
    }

    // Create a transporter using the selected sender's credentials.
    const transporter = nodemailer.createTransport({
      host: sender.smtpHost,
      port: sender.smtpPort,
      secure: sender.smtpPort === 465,
      auth: {
        user: sender.smtpUser,
        pass: sender.smtpPassword,
      },
    });

    try {
      const info = await transporter.sendMail({
        from: sender.email,
        to: email,
        subject,
        text: body,
      });

      await prisma.$transaction([
        prisma.recipient.update({
          where: { id: recipientId },
          data: {
            status: "SENT",
            sentAt: new Date(),
            error: null,
            senderId: sender.id,
          },
        }),
        prisma.sender.update({
          where: { id: sender.id },
          data: { lastUsedAt: new Date() },
        }),
      ]);

      console.log(`Email sent to ${email} using ${sender.email}`);
      console.log(
        "Ethereal preview:",
        nodemailer.getTestMessageUrl(info)
      );
    } catch (error) {
      await prisma.recipient.update({
        where: { id: recipientId },
        data: {
          status: "FAILED",
          error:
            error instanceof Error
              ? error.message
              : "Unknown error",
        },
      });

      throw error;
    } finally {
      transporter.close();
    }
  },
  {
    connection,
    concurrency: 1,
  }
);

emailWorker.on("completed", (job) => {
  console.log(`Email job ${job.id} completed`);
});

emailWorker.on("failed", (job, error) => {
  console.error(`Email job ${job?.id} failed:`, error.message);
});

console.log("Email worker is ready!");
