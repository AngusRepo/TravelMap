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

describe("trips router", () => {
  describe("create", () => {
    it("should create a trip with valid input", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const startDate = new Date("2026-04-01");
      const endDate = new Date("2026-04-07");

      const result = await caller.trips.create({
        title: "東京之旅",
        destination: "東京",
        startDate,
        endDate,
        budget: "5000",
        description: "春季東京遊",
      });

      expect(result).toBeDefined();
      expect(result.title).toBe("東京之旅");
      expect(result.destination).toBe("東京");
      expect(result.userId).toBe(ctx.user.id);
    });
  });

  describe("list", () => {
    it("should return list of trips", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const trips = await caller.trips.list();
      expect(Array.isArray(trips)).toBe(true);
    });
  });

  describe("get", () => {
    it("should throw error for non-existent trip", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      try {
        await caller.trips.get({ tripId: 99999 });
        expect.fail("Should have thrown error");
      } catch (error: any) {
        expect(error.code).toBe("NOT_FOUND");
      }
    });
  });
});

describe("saved places router", () => {
  describe("list", () => {
    it("should list saved places for user", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const places = await caller.savedPlaces.list({});
      expect(Array.isArray(places)).toBe(true);
    });
  });
});

describe("user preferences router", () => {
  describe("get", () => {
    it("should get user preferences", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const prefs = await caller.userPreferences.get();
      // May be undefined if not set yet
      expect(prefs === undefined || typeof prefs === "object").toBe(true);
    });
  });
});
