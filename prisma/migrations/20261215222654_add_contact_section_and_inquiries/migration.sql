-- AlterEnum
ALTER TYPE "SectionKey" ADD VALUE 'CONTACT';

-- CreateTable
CREATE TABLE "contact_inquiry" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "adultConsent" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contact_inquiry_createdAt_idx" ON "contact_inquiry"("createdAt");
