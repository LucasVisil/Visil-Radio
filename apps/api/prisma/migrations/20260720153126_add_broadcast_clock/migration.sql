-- AlterTable
ALTER TABLE `Announcement` ADD COLUMN `durationMs` INTEGER NULL;

-- AlterTable
ALTER TABLE `Playlist` ADD COLUMN `startedAt` DATETIME(3) NULL;
