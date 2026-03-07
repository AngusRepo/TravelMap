import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { getDb } from "../db";
import { places, savedPlaces } from "../../drizzle/schema";
import { eq, like, and, inArray } from "drizzle-orm";

export const placesRouter = router({
  // 搜尋景點
  search: publicProcedure
    .input(
      z.object({
        query: z.string().min(1),
        category: z.string().optional(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      let whereCondition = like(places.name, `%${input.query}%`);

      if (input.category) {
        whereCondition = and(
          like(places.name, `%${input.query}%`),
          eq(places.category, input.category)
        ) as any;
      }

      const queryBuilder = db
        .select()
        .from(places)
        .where(whereCondition);

      const results = await queryBuilder
        .limit(input.limit)
        .offset(input.offset) as any;

      return results;
    }),

  // 按類別搜尋
  searchByCategory: publicProcedure
    .input(
      z.object({
        category: z.string(),
        limit: z.number().default(20),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      const results = await db
        .select()
        .from(places)
        .where(eq(places.category, input.category))
        .limit(input.limit)
        .offset(input.offset);

      return results;
    }),

  // 按標籤搜尋
  searchByTags: publicProcedure
    .input(
      z.object({
        tags: z.array(z.string()),
        limit: z.number().default(20),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      // 簡化實現：搜尋包含任何標籤的景點
      const results = await db
        .select()
        .from(places)
        .limit(input.limit)
        .offset(input.offset);

      // 過濾包含標籤的景點
      return results.filter((place) => {
        const placeTags = (place.tags as string[]) || [];
        return input.tags.some((tag) => placeTags.includes(tag));
      });
    }),

  // 獲取景點詳情
  getDetail: publicProcedure
    .input(z.object({ placeId: z.number() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;

      const result = await db
        .select()
        .from(places)
        .where(eq(places.id, input.placeId))
        .limit(1);

      return result.length > 0 ? result[0] : null;
    }),

  // 獲取附近景點
  getNearby: publicProcedure
    .input(
      z.object({
        latitude: z.number(),
        longitude: z.number(),
        radiusKm: z.number().default(5),
        limit: z.number().default(20),
      })
    )
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return [];

      // 簡化實現：返回所有景點，前端進行距離計算
      const results = await db
        .select()
        .from(places)
        .limit(input.limit);

      // 計算距離（Haversine 公式）
      const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371; // 地球半徑（公里）
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLon = ((lon2 - lon1) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
      };

      return results
        .map((place) => ({
          ...place,
          distance: calculateDistance(
            input.latitude,
            input.longitude,
            Number(place.latitude),
            Number(place.longitude)
          ),
        }))
        .filter((place) => place.distance <= input.radiusKm)
        .sort((a, b) => a.distance - b.distance);
    }),

  // 建立景點
  create: protectedProcedure
    .input(
      z.object({
        name: z.string(),
        address: z.string().optional(),
        latitude: z.number(),
        longitude: z.number(),
        category: z.string().optional(),
        googlePlaceId: z.string().optional(),
        description: z.string().optional(),
        phoneNumber: z.string().optional(),
        website: z.string().optional(),
        priceLevel: z.enum(["free", "budget", "moderate", "expensive", "luxury"]).optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 檢查是否已存在
      if (input.googlePlaceId) {
        const existing = await db
          .select()
          .from(places)
          .where(eq(places.googlePlaceId, input.googlePlaceId))
          .limit(1);

        if (existing.length > 0) {
          return existing[0];
        }
      }

      await db.insert(places).values({
        name: input.name,
        address: input.address,
        latitude: input.latitude as any,
        longitude: input.longitude as any,
        category: input.category,
        googlePlaceId: input.googlePlaceId,
        description: input.description,
        phoneNumber: input.phoneNumber,
        website: input.website,
        priceLevel: input.priceLevel,
        tags: input.tags,
      });

      const result = await db
        .select()
        .from(places)
        .where(eq(places.name, input.name))
        .orderBy(places.createdAt)
        .limit(1);

      return result.length > 0 ? result[0] : null;
    }),

  // 更新景點
  update: protectedProcedure
    .input(
      z.object({
        placeId: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        tags: z.array(z.string()).optional(),
        rating: z.number().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const updates: any = {};
      if (input.name) updates.name = input.name;
      if (input.description) updates.description = input.description;
      if (input.tags) updates.tags = input.tags;
      if (input.rating) updates.rating = input.rating as any;

      await db.update(places).set(updates).where(eq(places.id, input.placeId));

      const result = await db
        .select()
        .from(places)
        .where(eq(places.id, input.placeId))
        .limit(1);

      return result.length > 0 ? result[0] : null;
    }),
});
