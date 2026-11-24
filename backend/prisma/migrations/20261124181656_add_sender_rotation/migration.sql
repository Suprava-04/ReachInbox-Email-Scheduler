-- AlterTable
ALTER TABLE "Recipient" ADD COLUMN     "senderId" TEXT;

-- AlterTable
ALTER TABLE "Sender" ADD COLUMN     "lastUsedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Recipient_senderId_idx" ON "Recipient"("senderId");

-- AddForeignKey
ALTER TABLE "Recipient" ADD CONSTRAINT "Recipient_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "Sender"("id") ON DELETE SET NULL ON UPDATE CASCADE;
