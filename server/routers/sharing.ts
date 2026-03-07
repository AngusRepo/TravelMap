import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { getDb } from "../db";
import { trips, tripShares } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

export const sharingRouter = router({
  // 生成分享連結
  generateShareLink: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        expiresIn: z.number().optional(), // 天數，不設定則永不過期
        allowEdit: z.boolean().default(false),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 驗證所有權
      const trip = await db.select().from(trips).where(eq(trips.id, input.tripId)).limit(1);

      if (trip.length === 0 || trip[0].userId !== ctx.user.id) {
        throw new Error("無權限分享此行程");
      }

      // 生成唯一的分享碼
      const shareCode = nanoid(10);
      const expiresAt = input.expiresIn
        ? new Date(Date.now() + input.expiresIn * 24 * 60 * 60 * 1000)
        : null;

      await db.insert(tripShares).values({
        tripId: input.tripId,
        shareCode,
        createdBy: ctx.user.id,
        expiresAt: expiresAt as any,
        allowEdit: input.allowEdit,
      });

      return {
        shareCode,
        shareUrl: `${process.env.VITE_FRONTEND_URL || "https://smarttravelmap.com"}/shared/${shareCode}`,
        expiresAt,
      };
    }),

  // 獲取分享的行程
  getSharedTrip: publicProcedure
    .input(z.object({ shareCode: z.string() }))
    .query(async ({ input }) => {
      const db = await getDb();
      if (!db) return null;

      const share = await db
        .select()
        .from(tripShares)
        .where(eq(tripShares.shareCode, input.shareCode))
        .limit(1);

      if (share.length === 0) {
        return null;
      }

      const shareRecord = share[0];

      // 檢查是否過期
      if (shareRecord.expiresAt && new Date(shareRecord.expiresAt) < new Date()) {
        return null;
      }

      // 獲取行程詳情
      const tripData = await db
        .select()
        .from(trips)
        .where(eq(trips.id, shareRecord.tripId))
        .limit(1);

      if (tripData.length === 0) {
        return null;
      }

      return {
        trip: tripData[0],
        canEdit: shareRecord.allowEdit,
      };
    }),

  // 撤銷分享
  revokeShare: protectedProcedure
    .input(z.object({ shareCode: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 驗證所有權
      const share = await db
        .select()
        .from(tripShares)
        .where(eq(tripShares.shareCode, input.shareCode))
        .limit(1);

      if (share.length === 0 || share[0].createdBy !== ctx.user.id) {
        throw new Error("無權限撤銷此分享");
      }

      await db.delete(tripShares).where(eq(tripShares.shareCode, input.shareCode));

      return { success: true };
    }),

  // 列出所有分享
  listShares: protectedProcedure
    .input(z.object({ tripId: z.number() }))
    .query(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) return [];

      // 驗證所有權
      const trip = await db.select().from(trips).where(eq(trips.id, input.tripId)).limit(1);

      if (trip.length === 0 || trip[0].userId !== ctx.user.id) {
        return [];
      }

      const shares = await db
        .select()
        .from(tripShares)
        .where(eq(tripShares.tripId, input.tripId));

      return shares.map((share) => ({
        shareCode: share.shareCode,
        shareUrl: `${process.env.VITE_FRONTEND_URL || "https://smarttravelmap.com"}/shared/${share.shareCode}`,
        allowEdit: share.allowEdit,
        expiresAt: share.expiresAt,
        createdAt: share.createdAt,
        isExpired: share.expiresAt ? new Date(share.expiresAt) < new Date() : false,
      }));
    }),

  // 複製行程
  duplicateTrip: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        newTitle: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      // 獲取原始行程
      const originalTrip = await db
        .select()
        .from(trips)
        .where(eq(trips.id, input.tripId))
        .limit(1);

      if (originalTrip.length === 0) {
        throw new Error("行程不存在");
      }

      const trip = originalTrip[0];

      // 建立新行程
      await db.insert(trips).values({
        userId: ctx.user.id,
        title: input.newTitle || `${trip.title} (副本)`,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        description: trip.description,
        budget: trip.budget,
        currency: trip.currency,
        status: "planning",
        visibility: "private",
        metadata: trip.metadata,
      });

      // 獲取新建立的行程
      const newTrips = await db
        .select()
        .from(trips)
        .where(eq(trips.userId, ctx.user.id))
        .orderBy(trips.createdAt)
        .limit(1);

      return newTrips.length > 0 ? newTrips[0] : null;
    }),
});
