/*
  Warnings:

  - You are about to drop the column `organizationId` on the `users` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "users_organizationId_idx";

-- AlterTable
ALTER TABLE "users" DROP COLUMN "organizationId";
