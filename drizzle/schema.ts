import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
  index,
  foreignKey,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"), // URL to profile picture
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  preferences: json("preferences").$type<{
    theme?: "light" | "dark";
    language?: string;
    notificationsEnabled?: boolean;
  }>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Trips table - stores travel itineraries
 */
export const trips = mysqlTable(
  "trips",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    destination: varchar("destination", { length: 255 }).notNull(),
    startDate: timestamp("startDate").notNull(),
    endDate: timestamp("endDate").notNull(),
    budget: decimal("budget", { precision: 10, scale: 2 }),
    currency: varchar("currency", { length: 3 }).default("USD"),
    status: mysqlEnum("status", ["planning", "ongoing", "completed"]).default("planning"),
    visibility: mysqlEnum("visibility", ["private", "shared", "public"]).default("private"),
    coverImage: text("coverImage"), // URL to cover image
    metadata: json("metadata").$type<{
      travelStyle?: string; // e.g., "relaxed", "adventure", "cultural"
      companions?: string[]; // e.g., ["family", "friends", "solo"]
      interests?: string[]; // e.g., ["nature", "food", "history"]
    }>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdIdx: index("trips_userId_idx").on(table.userId),
  })
);

export type Trip = typeof trips.$inferSelect;
export type InsertTrip = typeof trips.$inferInsert;

/**
 * Trip days - stores daily itineraries within a trip
 */
export const tripDays = mysqlTable(
  "trip_days",
  {
    id: int("id").autoincrement().primaryKey(),
    tripId: int("tripId").notNull(),
    dayNumber: int("dayNumber").notNull(), // 1-indexed
    date: timestamp("date").notNull(),
    title: varchar("title", { length: 255 }),
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    tripIdIdx: index("trip_days_tripId_idx").on(table.tripId),
  })
);

export type TripDay = typeof tripDays.$inferSelect;
export type InsertTripDay = typeof tripDays.$inferInsert;

/**
 * Places - stores POI (Points of Interest) with geographic data
 */
export const places = mysqlTable(
  "places",
  {
    id: int("id").autoincrement().primaryKey(),
    googlePlaceId: varchar("googlePlaceId", { length: 255 }).unique(), // Google Places API ID
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    address: text("address"),
    latitude: decimal("latitude", { precision: 10, scale: 8 }).notNull(),
    longitude: decimal("longitude", { precision: 11, scale: 8 }).notNull(),
    category: varchar("category", { length: 100 }), // e.g., "restaurant", "museum", "park"
    rating: decimal("rating", { precision: 3, scale: 2 }), // 0-5
    reviewCount: int("reviewCount").default(0),
    phoneNumber: varchar("phoneNumber", { length: 20 }),
    website: text("website"),
    openingHours: json("openingHours").$type<{
      monday?: string;
      tuesday?: string;
      wednesday?: string;
      thursday?: string;
      friday?: string;
      saturday?: string;
      sunday?: string;
    }>(),
    photos: json("photos").$type<string[]>(), // Array of photo URLs
    priceLevel: mysqlEnum("priceLevel", ["free", "budget", "moderate", "expensive", "luxury"]),
    tags: json("tags").$type<string[]>(), // e.g., ["vegetarian", "family-friendly", "instagram-worthy"]
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    googlePlaceIdIdx: index("places_googlePlaceId_idx").on(table.googlePlaceId),
    categoryIdx: index("places_category_idx").on(table.category),
  })
);

export type Place = typeof places.$inferSelect;
export type InsertPlace = typeof places.$inferInsert;

/**
 * Trip places - junction table linking places to trip days
 */
export const tripPlaces = mysqlTable(
  "trip_places",
  {
    id: int("id").autoincrement().primaryKey(),
    tripDayId: int("tripDayId").notNull(),
    placeId: int("placeId").notNull(),
    order: int("order").notNull(), // Order within the day
    arrivalTime: timestamp("arrivalTime"),
    departureTime: timestamp("departureTime"),
    estimatedDuration: int("estimatedDuration"), // in minutes
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    tripDayIdIdx: index("trip_places_tripDayId_idx").on(table.tripDayId),
    placeIdIdx: index("trip_places_placeId_idx").on(table.placeId),
  })
);

export type TripPlace = typeof tripPlaces.$inferSelect;
export type InsertTripPlace = typeof tripPlaces.$inferInsert;

/**
 * Saved places - user's inspiration pool / wishlist
 */
export const savedPlaces = mysqlTable(
  "saved_places",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull(),
    placeId: int("placeId").notNull(),
    category: varchar("category", { length: 100 }), // e.g., "inspiration", "wishlist", "visited"
    tags: json("tags").$type<string[]>(),
    notes: text("notes"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    userIdIdx: index("saved_places_userId_idx").on(table.userId),
    placeIdIdx: index("saved_places_placeId_idx").on(table.placeId),
  })
);

export type SavedPlace = typeof savedPlaces.$inferSelect;
export type InsertSavedPlace = typeof savedPlaces.$inferInsert;

/**
 * Trip collaborators - manages shared access to trips
 */
export const tripCollaborators = mysqlTable(
  "trip_collaborators",
  {
    id: int("id").autoincrement().primaryKey(),
    tripId: int("tripId").notNull(),
    userId: int("userId").notNull(),
    role: mysqlEnum("role", ["owner", "editor", "viewer"]).default("viewer"),
    invitedAt: timestamp("invitedAt").defaultNow().notNull(),
    acceptedAt: timestamp("acceptedAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    tripIdIdx: index("trip_collaborators_tripId_idx").on(table.tripId),
    userIdIdx: index("trip_collaborators_userId_idx").on(table.userId),
  })
);

export type TripCollaborator = typeof tripCollaborators.$inferSelect;
export type InsertTripCollaborator = typeof tripCollaborators.$inferInsert;

/**
 * Expenses - tracks spending during trips
 */
export const expenses = mysqlTable(
  "expenses",
  {
    id: int("id").autoincrement().primaryKey(),
    tripId: int("tripId").notNull(),
    tripDayId: int("tripDayId"),
    category: varchar("category", { length: 100 }).notNull(), // e.g., "food", "transport", "accommodation"
    description: varchar("description", { length: 255 }).notNull(),
    amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 3 }).default("USD"),
    paidBy: int("paidBy").notNull(), // User ID
    splitAmong: json("splitAmong").$type<number[]>(), // Array of user IDs
    receipt: text("receipt"), // URL to receipt image
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    tripIdIdx: index("expenses_tripId_idx").on(table.tripId),
    paidByIdx: index("expenses_paidBy_idx").on(table.paidBy),
  })
);

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = typeof expenses.$inferInsert;

/**
 * Trip photos - stores photos associated with trips
 */
export const tripPhotos = mysqlTable(
  "trip_photos",
  {
    id: int("id").autoincrement().primaryKey(),
    tripId: int("tripId").notNull(),
    tripDayId: int("tripDayId"),
    placeId: int("placeId"),
    photoUrl: text("photoUrl").notNull(),
    caption: text("caption"),
    uploadedBy: int("uploadedBy").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    tripIdIdx: index("trip_photos_tripId_idx").on(table.tripId),
    uploadedByIdx: index("trip_photos_uploadedBy_idx").on(table.uploadedBy),
  })
);

export type TripPhoto = typeof tripPhotos.$inferSelect;
export type InsertTripPhoto = typeof tripPhotos.$inferInsert;

/**
 * User preferences - stores AI-learned preferences for recommendations
 */
export const userPreferences = mysqlTable(
  "user_preferences",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("userId").notNull().unique(),
    interests: json("interests").$type<Record<string, number>>(), // e.g., {"nature": 0.8, "food": 0.6}
    travelStyles: json("travelStyles").$type<Record<string, number>>(), // e.g., {"adventure": 0.7, "relaxed": 0.5}
    budgetPreference: varchar("budgetPreference", { length: 50 }), // e.g., "budget", "moderate", "luxury"
    dietaryRestrictions: json("dietaryRestrictions").$type<string[]>(),
    accessibility: json("accessibility").$type<string[]>(),
    lastUpdated: timestamp("lastUpdated").defaultNow().onUpdateNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    userIdIdx: index("user_preferences_userId_idx").on(table.userId),
  })
);

export type UserPreference = typeof userPreferences.$inferSelect;
export type InsertUserPreference = typeof userPreferences.$inferInsert;

/**
 * Trip logs - stores auto-generated travel logs/journals
 */
export const tripLogs = mysqlTable(
  "trip_logs",
  {
    id: int("id").autoincrement().primaryKey(),
    tripId: int("tripId").notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content"), // Markdown or HTML content
    style: varchar("style", { length: 100 }), // e.g., "vlog", "journal", "photo-essay"
    generatedAt: timestamp("generatedAt").defaultNow().notNull(),
    isPublished: boolean("isPublished").default(false),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  (table) => ({
    tripIdIdx: index("trip_logs_tripId_idx").on(table.tripId),
  })
);

export type TripLog = typeof tripLogs.$inferSelect;
export type InsertTripLog = typeof tripLogs.$inferInsert;

/**
 * Inspiration sources - stores content from external sources (blogs, social media, etc.)
 */
export const inspirationSources = mysqlTable(
  "inspiration_sources",
  {
    id: int("id").autoincrement().primaryKey(),
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    sourceUrl: text("sourceUrl").notNull(),
    sourceType: varchar("sourceType", { length: 50 }).notNull(), // e.g., "blog", "instagram", "youtube"
    imageUrl: text("imageUrl"),
    extractedPlaces: json("extractedPlaces").$type<Array<{
      name: string;
      latitude: number;
      longitude: number;
      confidence: number;
    }>>(),
    tags: json("tags").$type<string[]>(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    sourceTypeIdx: index("inspiration_sources_sourceType_idx").on(table.sourceType),
  })
);

export type InspirationSource = typeof inspirationSources.$inferSelect;
export type InsertInspirationSource = typeof inspirationSources.$inferInsert;


/**
 * Trip Shares table - stores shared trip links
 */
export const tripShares = mysqlTable(
  "trip_shares",
  {
    id: int("id").autoincrement().primaryKey(),
    tripId: int("tripId").notNull(),
    shareCode: varchar("shareCode", { length: 50 }).notNull().unique(),
    createdBy: int("createdBy").notNull(),
    allowEdit: boolean("allowEdit").default(false).notNull(),
    expiresAt: timestamp("expiresAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  (table) => ({
    shareCodeIdx: index("trip_shares_shareCode_idx").on(table.shareCode),
    tripIdIdx: index("trip_shares_tripId_idx").on(table.tripId),
  })
);

export type TripShare = typeof tripShares.$inferSelect;
export type InsertTripShare = typeof tripShares.$inferInsert;
