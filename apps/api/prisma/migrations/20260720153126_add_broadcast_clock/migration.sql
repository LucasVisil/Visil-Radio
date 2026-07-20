-- AlterTable
ALTER TABLE `announcement` ADD COLUMN `durationMs` INTEGER NULL;

-- AlterTable
ALTER TABLE `playlist` ADD COLUMN `startedAt` DATETIME(3) NULL;
