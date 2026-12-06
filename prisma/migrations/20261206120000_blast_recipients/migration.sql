-- Who each blast reached (Dec 2026): one row per blast and member, so a later
-- send can leave out members it has already been sent to (the Send tab's
-- "Leave out members this blast has already been sent to").

-- CreateTable
CREATE TABLE `BlastRecipient` (
    `campaignId` VARCHAR(191) NOT NULL,
    `memberId` VARCHAR(191) NOT NULL,
    `firstSentAt` DATETIME(3) NOT NULL,

    INDEX `BlastRecipient_memberId_idx`(`memberId`),
    PRIMARY KEY (`campaignId`, `memberId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `BlastRecipient` ADD CONSTRAINT `BlastRecipient_campaignId_fkey` FOREIGN KEY (`campaignId`) REFERENCES `Campaign`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `BlastRecipient` ADD CONSTRAINT `BlastRecipient_memberId_fkey` FOREIGN KEY (`memberId`) REFERENCES `Member`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Sends made before this, filled in from their own lists. A send reached the
-- members it got through (the first sentCount of its list), except:
--   - those whose email the mail server kept refusing for now (emailFailedIds:
--     "Send to the N who missed out" was offered for them instead);
--   - on those missed-out resends, members the email check had just marked
--     (bounced as dead, or held back): the resends of 30 Nov 2026 ran right
--     after the check and skipped them, and their flags haven't changed since.
-- A member in several sends of a blast keeps the first (the earliest is
-- inserted first; the rest are ignored as duplicates).
INSERT IGNORE INTO `BlastRecipient` (`campaignId`, `memberId`, `firstSentAt`)
SELECT s.`campaignId`, m.`id`, s.`startedAt`
FROM `CampaignSend` s
JOIN JSON_TABLE(s.`recipientIds`, '$[*]' COLUMNS (`n` FOR ORDINALITY, `mid` VARCHAR(191) PATH '$')) j
JOIN `Member` m ON m.`id` = j.`mid` COLLATE utf8mb4_unicode_ci
WHERE j.`n` <= s.`sentCount`
  AND NOT JSON_CONTAINS(COALESCE(s.`emailFailedIds`, JSON_ARRAY()), JSON_QUOTE(m.`id`))
  AND NOT (s.`retryOfId` IS NOT NULL AND (m.`emailHeldBack` = 1 OR COALESCE(m.`bounceReason`, '') LIKE 'Email check%'))
ORDER BY s.`startedAt`, j.`n`;
