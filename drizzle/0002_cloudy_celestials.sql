CREATE TABLE `trip_shares` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tripId` int NOT NULL,
	`shareCode` varchar(50) NOT NULL,
	`createdBy` int NOT NULL,
	`allowEdit` boolean NOT NULL DEFAULT false,
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trip_shares_id` PRIMARY KEY(`id`),
	CONSTRAINT `trip_shares_shareCode_unique` UNIQUE(`shareCode`)
);
--> statement-breakpoint
CREATE INDEX `trip_shares_shareCode_idx` ON `trip_shares` (`shareCode`);--> statement-breakpoint
CREATE INDEX `trip_shares_tripId_idx` ON `trip_shares` (`tripId`);