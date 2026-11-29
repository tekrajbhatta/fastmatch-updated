-- The email check (DeBounce, 29 Nov 2026): addresses it couldn't confirm are
-- held back from email blasts, and what it said is kept for the admin.
ALTER TABLE `Member` ADD COLUMN `emailHeldBack` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `emailCheck` VARCHAR(191) NULL;
