CREATE TABLE `expenses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tripId` int NOT NULL,
	`tripDayId` int,
	`category` varchar(100) NOT NULL,
	`description` varchar(255) NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`currency` varchar(3) DEFAULT 'USD',
	`paidBy` int NOT NULL,
	`splitAmong` json,
	`receipt` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `expenses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `inspiration_sources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`sourceUrl` text NOT NULL,
	`sourceType` varchar(50) NOT NULL,
	`imageUrl` text,
	`extractedPlaces` json,
	`tags` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `inspiration_sources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `places` (
	`id` int AUTO_INCREMENT NOT NULL,
	`googlePlaceId` varchar(255),
	`name` varchar(255) NOT NULL,
	`description` text,
	`address` text,
	`latitude` decimal(10,8) NOT NULL,
	`longitude` decimal(11,8) NOT NULL,
	`category` varchar(100),
	`rating` decimal(3,2),
	`reviewCount` int DEFAULT 0,
	`phoneNumber` varchar(20),
	`website` text,
	`openingHours` json,
	`photos` json,
	`priceLevel` enum('free','budget','moderate','expensive','luxury'),
	`tags` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `places_id` PRIMARY KEY(`id`),
	CONSTRAINT `places_googlePlaceId_unique` UNIQUE(`googlePlaceId`)
);
--> statement-breakpoint
CREATE TABLE `saved_places` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`placeId` int NOT NULL,
	`category` varchar(100),
	`tags` json,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `saved_places_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trip_collaborators` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tripId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','editor','viewer') DEFAULT 'viewer',
	`invitedAt` timestamp NOT NULL DEFAULT (now()),
	`acceptedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trip_collaborators_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trip_days` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tripId` int NOT NULL,
	`dayNumber` int NOT NULL,
	`date` timestamp NOT NULL,
	`title` varchar(255),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trip_days_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trip_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tripId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text,
	`style` varchar(100),
	`generatedAt` timestamp NOT NULL DEFAULT (now()),
	`isPublished` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trip_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trip_photos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tripId` int NOT NULL,
	`tripDayId` int,
	`placeId` int,
	`photoUrl` text NOT NULL,
	`caption` text,
	`uploadedBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `trip_photos_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trip_places` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tripDayId` int NOT NULL,
	`placeId` int NOT NULL,
	`order` int NOT NULL,
	`arrivalTime` timestamp,
	`departureTime` timestamp,
	`estimatedDuration` int,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trip_places_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trips` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(255) NOT NULL,
	`description` text,
	`destination` varchar(255) NOT NULL,
	`startDate` timestamp NOT NULL,
	`endDate` timestamp NOT NULL,
	`budget` decimal(10,2),
	`currency` varchar(3) DEFAULT 'USD',
	`status` enum('planning','ongoing','completed') DEFAULT 'planning',
	`visibility` enum('private','shared','public') DEFAULT 'private',
	`coverImage` text,
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trips_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_preferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`interests` json,
	`travelStyles` json,
	`budgetPreference` varchar(50),
	`dietaryRestrictions` json,
	`accessibility` json,
	`lastUpdated` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_preferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_preferences_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `users` ADD `avatar` text;--> statement-breakpoint
ALTER TABLE `users` ADD `preferences` json;--> statement-breakpoint
CREATE INDEX `expenses_tripId_idx` ON `expenses` (`tripId`);--> statement-breakpoint
CREATE INDEX `expenses_paidBy_idx` ON `expenses` (`paidBy`);--> statement-breakpoint
CREATE INDEX `inspiration_sources_sourceType_idx` ON `inspiration_sources` (`sourceType`);--> statement-breakpoint
CREATE INDEX `places_googlePlaceId_idx` ON `places` (`googlePlaceId`);--> statement-breakpoint
CREATE INDEX `places_category_idx` ON `places` (`category`);--> statement-breakpoint
CREATE INDEX `saved_places_userId_idx` ON `saved_places` (`userId`);--> statement-breakpoint
CREATE INDEX `saved_places_placeId_idx` ON `saved_places` (`placeId`);--> statement-breakpoint
CREATE INDEX `trip_collaborators_tripId_idx` ON `trip_collaborators` (`tripId`);--> statement-breakpoint
CREATE INDEX `trip_collaborators_userId_idx` ON `trip_collaborators` (`userId`);--> statement-breakpoint
CREATE INDEX `trip_days_tripId_idx` ON `trip_days` (`tripId`);--> statement-breakpoint
CREATE INDEX `trip_logs_tripId_idx` ON `trip_logs` (`tripId`);--> statement-breakpoint
CREATE INDEX `trip_photos_tripId_idx` ON `trip_photos` (`tripId`);--> statement-breakpoint
CREATE INDEX `trip_photos_uploadedBy_idx` ON `trip_photos` (`uploadedBy`);--> statement-breakpoint
CREATE INDEX `trip_places_tripDayId_idx` ON `trip_places` (`tripDayId`);--> statement-breakpoint
CREATE INDEX `trip_places_placeId_idx` ON `trip_places` (`placeId`);--> statement-breakpoint
CREATE INDEX `trips_userId_idx` ON `trips` (`userId`);--> statement-breakpoint
CREATE INDEX `user_preferences_userId_idx` ON `user_preferences` (`userId`);