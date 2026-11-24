
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

// Add a new sender account
router.post("/", async (req, res) => {
  try {
    const {
      name,
      email,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPassword,
      hourlyLimit,
    } = req.body;

    if (
      !name ||
      !email ||
      !smtpHost ||
      !smtpUser ||
      !smtpPassword
    ) {
      return res.status(400).json({
        message: "Please provide all required sender details.",
      });
    }

    const sender = await prisma.sender.create({
      data: {
        name,
        email: email.trim().toLowerCase(),
        smtpHost,
        smtpPort: Number(smtpPort) || 587,
        smtpUser,
        smtpPassword,
        hourlyLimit: Number(hourlyLimit) || 100,
      },
    });

    res.status(201).json({
      message: "Sender added successfully",
      sender: {
        id: sender.id,
        name: sender.name,
        email: sender.email,
        hourlyLimit: sender.hourlyLimit,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Could not add sender. Check whether the email already exists.",
    });
  }
});

// Get all sender accounts
router.get("/", async (_req, res) => {
  try {
    const senders = await prisma.sender.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        hourlyLimit: true,
        enabled: true,
        lastUsedAt: true,
      },
    });

    res.json(senders);
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch senders.",
    });
  }
});

export default router;
