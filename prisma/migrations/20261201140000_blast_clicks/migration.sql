-- CreateTable
CREATE TABLE `BlastLink` (
    `id` VARCHAR(191) NOT NULL,
    `campaignId` VARCHAR(191) NOT NULL,
    `url` VARCHAR(2048) NOT NULL,
    `urlHash` CHAR(64) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `BlastLink_campaignId_urlHash_key`(`campaignId`, `urlHash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `BlastClick` (
    `memberId` VARCHAR(191) NOT NULL,
    `linkId` VARCHAR(191) NOT NULL,
    `firstClickedAt` DATETIME(3) NOT NULL,
    `lastClickedAt` DATETIME(3) NOT NULL,
    `clickCount` INTEGER NOT NULL DEFAULT 1,

    INDEX `BlastClick_linkId_idx`(`linkId`),
    PRIMARY KEY (`memberId`, `linkId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BlastLink` ADD CONSTRAINT `BlastLink_campaignId_fkey` FOREIGN KEY (`campaignId`) REFERENCES `Campaign`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BlastClick` ADD CONSTRAINT `BlastClick_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `Member`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BlastClick` ADD CONSTRAINT `BlastClick_linkId_fkey` FOREIGN KEY (`linkId`) REFERENCES `BlastLink`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

