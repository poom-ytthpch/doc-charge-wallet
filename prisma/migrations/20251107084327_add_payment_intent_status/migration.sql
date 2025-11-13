/*
  Warnings:

  - The `status` column on the `PaymentIntent` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "PaymentIntentStatus" AS ENUM ('SUCCESS', 'FAILED', 'PENDING', 'CANCELLED');

-- AlterTable
ALTER TABLE "PaymentIntent" DROP COLUMN "status",
ADD COLUMN     "status" "PaymentIntentStatus" NOT NULL DEFAULT 'PENDING';
