/*
  Warnings:

  - You are about to drop the column `userId` on the `organizations` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "organizations_userId_idx";

-- AlterTable
ALTER TABLE "organizations" DROP COLUMN "userId";
