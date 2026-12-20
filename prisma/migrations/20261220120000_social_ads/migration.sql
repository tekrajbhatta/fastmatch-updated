-- Saved ads from the Ad Maker (the Social Ads page).
-- CreateTable
CREATE TABLE `SocialAd` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `design` JSON NOT NULL,
    `picture` MEDIUMBLOB NULL,
    `eventId` VARCHAR(191) NULL,
    `createdById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `SocialAd_updatedAt_idx`(`updatedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `SocialAd` ADD CONSTRAINT `SocialAd_eventId_fkey` FOREIGN KEY (`eventId`) REFERENCES `Event`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `SocialAd` ADD CONSTRAINT `SocialAd_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `Member`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

