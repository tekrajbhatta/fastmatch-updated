-- AlterTable
ALTER TABLE `Event` ADD COLUMN `keywords` VARCHAR(1000) NULL,
    ADD COLUMN `metaDescription` VARCHAR(500) NULL,
    ADD COLUMN `metaTitle` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `PageSeo` (
    `pageKey` VARCHAR(191) NOT NULL,
    `metaTitle` VARCHAR(191) NULL,
    `metaDescription` VARCHAR(500) NULL,
    `keywords` VARCHAR(1000) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`pageKey`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

