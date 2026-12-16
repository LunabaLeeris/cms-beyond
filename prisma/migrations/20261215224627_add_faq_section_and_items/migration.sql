-- AlterEnum
ALTER TYPE "SectionKey" ADD VALUE 'FAQ';

-- AlterTable
ALTER TABLE "site_settings" ADD COLUMN     "faqItems" JSONB;
