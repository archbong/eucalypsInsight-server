-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "size" TEXT DEFAULT 'small',
ALTER COLUMN "plan" SET DEFAULT 'free';
