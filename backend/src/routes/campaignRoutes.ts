
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { emailQueue } from "../queues/emailQueue";

const router = Router();
const prisma = new PrismaClient();
router.get("/", async (req, res) => {
  try {
    const campaigns = await prisma.campaign.findMany({
      include: {
        recipients: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(campaigns);
  } catch (error) {
    console.error("Error fetching campaigns:", error);

    res.status(500).json({
      message: "Could not fetch campaigns.",
    });
  }
});
router.post("/", async (req, res) => {
  try {
    const {
      subject,
      body,
      recipients,
      scheduledAt,
      minDelaySeconds,
      hourlyLimit,
    } = req.body;

    if (
      !subject ||
      !body ||
      !Array.isArray(recipients) ||
      recipients.length === 0 ||
      !scheduledAt
    ) {
      return res.status(400).json({
        message: "Please provide subject, body, recipients and scheduled time.",
      });
    }

    const uniqueRecipients = [
      ...new Set(
        recipients
          .map((email: string) => email.trim().toLowerCase())
          .filter((email: string) =>
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          )
      ),
    ];

    if (uniqueRecipients.length === 0) {
      return res.status(400).json({
        message: "No valid email addresses found.",
      });
    }

    const scheduleDate = new Date(scheduledAt);

    if (Number.isNaN(scheduleDate.getTime())) {
      return res.status(400).json({
        message: "Invalid scheduled date.",
      });
    }

    const campaign = await prisma.campaign.create({
      data: {
        subject,
        body,
        scheduledAt: scheduleDate,
        minDelaySeconds: Number(minDelaySeconds) || 10,
        hourlyLimit: Number(hourlyLimit) || 100,
        status: "SCHEDULED",
        recipients: {
          create: uniqueRecipients.map((email) => ({ email })),
        },
      },
      include: {
        recipients: true,
      },
    });

    const delay = Math.max(0, scheduleDate.getTime() - Date.now());

    for (const recipient of campaign.recipients) {
      await emailQueue.add(
        "send-email",
        {
          recipientId: recipient.id,
          email: recipient.email,
          subject: campaign.subject,
          body: campaign.body,
        },
        {
          delay,
          jobId: recipient.id,
          attempts: 3,
          backoff: {
            type: "exponential",
            delay: 5000,
          },
        }
      );

      await prisma.recipient.update({
        where: { id: recipient.id },
        data: { status: "QUEUED" },
      });
    }

    res.status(201).json({
      message: "Campaign scheduled successfully!",
      campaignId: campaign.id,
      recipientCount: campaign.recipients.length,
    });
  } catch (error) {
    console.error("Campaign creation error:", error);

    res.status(500).json({
      message: "Could not create campaign.",
    });
  }
});

export default router;
