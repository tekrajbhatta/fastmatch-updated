-- AlterTable
ALTER TABLE `Member` ADD COLUMN `lastLoginAt` DATETIME(3) NULL,
    ADD COLUMN `profileUpdatedAt` DATETIME(3) NULL;

-- CreateIndex
CREATE INDEX `Member_lastLoginAt_idx` ON `Member`(`lastLoginAt`);

-- CreateIndex
CREATE INDEX `Member_profileUpdatedAt_idx` ON `Member`(`profileUpdatedAt`);

