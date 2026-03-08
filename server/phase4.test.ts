import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1): { ctx: TrpcContext } {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `test${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "test",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return { ctx };
}

describe("Phase 4 - Travel Journal & Photos", () => {
  describe("travelJournal.exportJournal", () => {
    it("should export journal to PDF", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Export Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.travelJournal.exportJournal({
        tripId: trip.id,
        format: "pdf",
      });

      expect(result.success).toBe(true);
      expect(result.format).toBe("pdf");
      expect(result.downloadUrl).toBeDefined();
    });
  });

  describe("photos.getPhotos", () => {
    it("should get photos for trip", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Get Photos Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.photos.getPhotos({
        tripId: trip.id,
      });

      expect(result).toBeDefined();
      expect(result.tripId).toBe(trip.id);
      expect(Array.isArray(result.photos)).toBe(true);
    });
  });

  describe("photos.generatePhotoAlbum", () => {
    it("should generate photo album", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Album Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.photos.generatePhotoAlbum({
        tripId: trip.id,
        format: "pdf",
      });

      expect(result.success).toBe(true);
      expect(result.format).toBe("pdf");
      expect(result.downloadUrl).toBeDefined();
    });
  });

  describe("photos.deletePhoto", () => {
    it("should delete photo from trip", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Delete Photo Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.photos.deletePhoto({
        tripId: trip.id,
        photoId: 1,
      });

      expect(result.success).toBe(true);
      expect(result.photoId).toBe(1);
    });
  });

  describe("photos.getPhotoStats", () => {
    it("should get photo statistics", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Photo Stats Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.photos.getPhotoStats({
        tripId: trip.id,
      });

      expect(result).toBeDefined();
      expect(result.tripId).toBe(trip.id);
      expect(result.totalPhotos).toBe(0);
    });
  });
});
