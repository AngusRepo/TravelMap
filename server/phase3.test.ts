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

describe("Phase 3 - Collaboration Features", () => {
  describe("collaboration.addCollaborator", () => {
    it("should add a collaborator to trip", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Collaboration Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.collaboration.addCollaborator({
        tripId: trip.id,
        collaboratorId: 2,
        role: "editor",
      });

      expect(result).toBeDefined();
      expect(result.role).toBe("editor");
      expect(result.userId).toBe(2);
    });
  });

  describe("collaboration.getCollaborators", () => {
    it("should get collaborators for a trip", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Get Collaborators Test",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.collaboration.getCollaborators({
        tripId: trip.id,
      });

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("collaboration.broadcastEdit", () => {
    it("should broadcast edit event", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Broadcast Test Trip",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      const result = await caller.collaboration.broadcastEdit({
        tripId: trip.id,
        type: "place_added",
        data: {
          placeId: 1,
          placeName: "Test Place",
        },
      });

      expect(result.success).toBe(true);
      expect(result.eventType).toBe("place_added");
      expect(result.timestamp).toBeDefined();
    });
  });

  describe("collaboration.updateCollaboratorRole", () => {
    it("should update collaborator role", async () => {
      const { ctx } = createAuthContext(1);
      const caller = appRouter.createCaller(ctx);

      const trip = await caller.trips.create({
        title: "Update Role Test",
        destination: "台北",
        startDate: new Date("2026-04-01"),
        endDate: new Date("2026-04-07"),
      });

      await caller.collaboration.addCollaborator({
        tripId: trip.id,
        collaboratorId: 2,
        role: "viewer",
      });

      const result = await caller.collaboration.updateCollaboratorRole({
        tripId: trip.id,
        collaboratorId: 2,
        role: "editor",
      });

      expect(result.success).toBe(true);
      expect(result.role).toBe("editor");
    });
  });
});

describe("Phase 3 - Map & Places", () => {
  describe("places.search", () => {
    it("should search for places", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.places.search({
        query: "台北",
      });

      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe("places.create", () => {
    it("should create a new place", async () => {
      const { ctx } = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.places.create({
        name: "Test Place",
        latitude: 25.0,
        longitude: 121.0,
        category: "restaurant",
      });

      expect(result).toBeDefined();
      expect(result.name).toBe("Test Place");
      expect(Number(result.latitude)).toBeCloseTo(25.0, 5);
      expect(Number(result.longitude)).toBeCloseTo(121.0, 5);
    });
  });
});
