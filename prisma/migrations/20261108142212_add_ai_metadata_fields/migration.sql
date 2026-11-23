-- AlterTable
ALTER TABLE "complaints" ADD COLUMN     "aiClassificationStatus" TEXT DEFAULT 'PENDING',
ADD COLUMN     "aiClassifiedAt" TIMESTAMP(3),
ADD COLUMN     "aiModelVersion" TEXT;
