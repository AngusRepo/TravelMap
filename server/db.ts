import { eq, and, desc, asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  trips,
  tripDays,
  places,
  tripPlaces,
  savedPlaces,
  tripCollaborators,
  expenses,
  tripPhotos,
  userPreferences,
  tripLogs,
  inspirationSources,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ TRIP QUERIES ============

export async function getUserTrips(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(trips).where(eq(trips.userId, userId)).orderBy(desc(trips.createdAt));
}

export async function getTripById(tripId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(trips).where(eq(trips.id, tripId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createTrip(tripData: typeof trips.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(trips).values(tripData);
  // Fetch the created trip by title and user
  const result = await db
    .select()
    .from(trips)
    .where(and(eq(trips.userId, tripData.userId), eq(trips.title, tripData.title)))
    .orderBy(desc(trips.createdAt))
    .limit(1);
  return result.length > 0 ? result[0] : (tripData as any);
}

export async function updateTrip(tripId: number, updates: Partial<typeof trips.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(trips).set(updates).where(eq(trips.id, tripId));
}

export async function deleteTrip(tripId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(trips).where(eq(trips.id, tripId));
}

// ============ TRIP DAYS QUERIES ============

export async function getTripDays(tripId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(tripDays)
    .where(eq(tripDays.tripId, tripId))
    .orderBy(asc(tripDays.dayNumber));
}

export async function createTripDay(dayData: typeof tripDays.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(tripDays).values(dayData);
  // Fetch the created trip day
  const result = await db
    .select()
    .from(tripDays)
    .where(and(eq(tripDays.tripId, dayData.tripId), eq(tripDays.dayNumber, dayData.dayNumber)))
    .limit(1);
  return result.length > 0 ? result[0] : (dayData as any);
}

// ============ PLACES QUERIES ============

export async function getPlaceById(placeId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(places).where(eq(places.id, placeId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getOrCreatePlace(placeData: typeof places.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  if (placeData.googlePlaceId) {
    const existing = await db
      .select()
      .from(places)
      .where(eq(places.googlePlaceId, placeData.googlePlaceId))
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }
  }

  await db.insert(places).values(placeData);
  // Fetch the created place
  const result = await db
    .select()
    .from(places)
    .where(eq(places.name, placeData.name))
    .limit(1);
  return result.length > 0 ? result[0] : (placeData as any);
}

// ============ TRIP PLACES QUERIES ============

export async function getTripPlacesByDay(tripDayId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(tripPlaces)
    .where(eq(tripPlaces.tripDayId, tripDayId))
    .orderBy(asc(tripPlaces.order));
}

export async function addPlaceToTrip(tripPlaceData: typeof tripPlaces.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tripPlaces).values(tripPlaceData);
  return result[0];
}

export async function removePlaceFromTrip(tripPlaceId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(tripPlaces).where(eq(tripPlaces.id, tripPlaceId));
}

// ============ SAVED PLACES QUERIES ============

export async function getUserSavedPlaces(userId: number, category?: string) {
  const db = await getDb();
  if (!db) return [];

  if (category) {
    return await db
      .select()
      .from(savedPlaces)
      .where(and(eq(savedPlaces.userId, userId), eq(savedPlaces.category, category)))
      .orderBy(desc(savedPlaces.createdAt));
  }

  return await db
    .select()
    .from(savedPlaces)
    .where(eq(savedPlaces.userId, userId))
    .orderBy(desc(savedPlaces.createdAt));
}

export async function savePlaceForUser(saveData: typeof savedPlaces.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(savedPlaces).values(saveData);
  // Fetch the created saved place
  const result = await db
    .select()
    .from(savedPlaces)
    .where(and(eq(savedPlaces.userId, saveData.userId), eq(savedPlaces.placeId, saveData.placeId)))
    .limit(1);
  return result.length > 0 ? result[0] : (saveData as any);
}

export async function removeSavedPlace(savedPlaceId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(savedPlaces).where(eq(savedPlaces.id, savedPlaceId));
}

// ============ TRIP COLLABORATORS QUERIES ============

export async function getTripCollaborators(tripId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(tripCollaborators).where(eq(tripCollaborators.tripId, tripId));
}

export async function addTripCollaborator(collaboratorData: typeof tripCollaborators.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tripCollaborators).values(collaboratorData);
  return result[0];
}

// ============ EXPENSES QUERIES ============

export async function getTripExpenses(tripId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(expenses)
    .where(eq(expenses.tripId, tripId))
    .orderBy(desc(expenses.createdAt));
}

export async function addExpense(expenseData: typeof expenses.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(expenses).values(expenseData);
  // Fetch the created expense
  const result = await db
    .select()
    .from(expenses)
    .where(and(eq(expenses.tripId, expenseData.tripId), eq(expenses.paidBy, expenseData.paidBy)))
    .orderBy(desc(expenses.createdAt))
    .limit(1);
  return result.length > 0 ? result[0] : (expenseData as any);
}

// ============ TRIP PHOTOS QUERIES ============

export async function getTripPhotos(tripId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(tripPhotos)
    .where(eq(tripPhotos.tripId, tripId))
    .orderBy(desc(tripPhotos.createdAt));
}

export async function addTripPhoto(photoData: typeof tripPhotos.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tripPhotos).values(photoData);
  return result[0];
}

// ============ USER PREFERENCES QUERIES ============

export async function getUserPreferences(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function upsertUserPreferences(userId: number, prefs: Partial<typeof userPreferences.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getUserPreferences(userId);

  if (existing) {
    await db.update(userPreferences).set(prefs).where(eq(userPreferences.userId, userId));
  } else {
    await db.insert(userPreferences).values({
      userId,
      ...prefs,
    });
  }
}

// ============ TRIP LOGS QUERIES ============

export async function getTripLogs(tripId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(tripLogs)
    .where(eq(tripLogs.tripId, tripId))
    .orderBy(desc(tripLogs.generatedAt));
}

export async function createTripLog(logData: typeof tripLogs.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(tripLogs).values(logData);
  return result[0];
}
