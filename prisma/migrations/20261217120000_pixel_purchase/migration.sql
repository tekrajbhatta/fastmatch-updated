-- When a booking's Purchase was sent to the Meta Pixel (sent once only).
ALTER TABLE `Booking` ADD COLUMN `pixelPurchaseAt` DATETIME(3) NULL;
