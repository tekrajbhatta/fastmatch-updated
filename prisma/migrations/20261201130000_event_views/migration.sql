-- CreateTable
CREATE TABLE `EventView` (
    `memberId` VARCHAR(191) NOT NULL,
    `eventId` VARCHAR(191) NOT NULL,
    `firstViewedAt` DATETIME(3) NOT NULL,
    `lastViewedAt` DATETIME(3) NOT NULL,
    `viewCount` INTEGER NOT NULL DEFAULT 1,

    INDEX `EventView_eventId_idx`(`eventId`),
    PRIMARY KEY (`memberId`, `eventId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `EventView` ADD CONSTRAINT `EventView_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `Member`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `EventView` ADD CONSTRAINT `EventView_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

