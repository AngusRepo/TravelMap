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

describe("Phase 2 - Routing & Optimization", () => {
  describe("routing.optimizeRoute", () => {
    it("should optimize route with nearest neighbor algorithm", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const places = [
        { id: 1, name: "A", latitude: 25.0, longitude: 121.0, estimatedTime: 60 },
        { id: 2, name: "B", latitude: 25.1, longitude: 121.1, estimatedTime: 60 },
        { id: 3, name: "C", latitude: 25.05, longitude: 121.05, estimatedTime: 60 },
      ];

      const result = await caller.routing.optimizeRoute({
        places,
        transportMode: "driving",
      });

      expect(result.route).toBeDefined();
      expect(result.route.length).toBe(3);
      expect(result.totalDistance).toBeGreaterThan(0);
      expect(result.totalTime).toBeGreaterThan(0);
    });
  });

  describe("routing.calculateRoute", () => {
    it("should calculate distance and duration between two points", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.routing.calculateRoute({
        origin: { latitude: 25.0, longitude: 121.0 },
        destination: { latitude: 25.1, longitude: 121.1 },
        transportMode: "driving",
      });

      expect(result.distance).toBeGreaterThan(0);
      expect(result.duration).toBeGreaterThan(0);
      expect(result.transportMode).toBe("driving");
    });
  });

  describe("routing.optimizeDailySchedule", () => {
    it("should allocate time for daily schedule", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const places = [
        { id: 1, name: "A", latitude: 25.0, longitude: 121.0, estimatedTime: 120 },
        { id: 2, name: "B", latitude: 25.1, longitude: 121.1, estimatedTime: 120 },
      ];

      const result = await caller.routing.optimizeDailySchedule({
        places,
        availableHours: 8,
        startTime: "09:00",
      });

      expect(result.schedule).toBeDefined();
      expect(result.schedule.length).toBe(2);
      expect(result.schedule[0].allocatedTime).toBeGreaterThan(0);
    });
  });
});

describe("Phase 2 - Expense Splitting", () => {
  describe("expenseSplitting.checkBudget", () => {
    it("should check budget status", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Budget Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
        budget: "5000",
      });

      const result = await caller.expenseSplitting.checkBudget({
        tripId: trip.id,
        budget: 5000,
      });

      expect(result.budget).toBe(5000);
      expect(result.spent).toBeGreaterThanOrEqual(0);
      expect(result.remaining).toBeLessThanOrEqual(5000);
      expect(result.status).toBeDefined();
    });
  });
});

describe("Phase 2 - Sharing", () => {
  describe("sharing.generateShareLink", () => {
    it("should generate a share link for trip", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Share Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.sharing.generateShareLink({
        tripId: trip.id,
        allowEdit: false,
      });

      expect(result.shareCode).toBeDefined();
      expect(result.shareUrl).toContain("/shared/");
      expect(result.shareCode.length).toBe(10);
    });
  });
});
