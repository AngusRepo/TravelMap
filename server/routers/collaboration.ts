import { router, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import * as db from "../db";
import { TRPCError } from "@trpc/server";

export const collaborationRouter = router({
  // 添加協作者
  addCollaborator: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        collaboratorId: z.number(),
        role: z.enum(["viewer", "editor"]).default("viewer"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });
      if (trip.userId !== ctx.user.id) throw new TRPCError({ code: "FORBIDDEN" });

      return {
        id: Math.random(),
        tripId: input.tripId,
        userId: input.collaboratorId,
        role: input.role,
      };
    }),

  // 移除協作者
  removeCollaborator: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        collaboratorId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });
      if (trip.userId !== ctx.user.id) throw new TRPCError({ code: "FORBIDDEN" });

      return { success: true };
    }),

  // 獲取協作者列表
  getCollaborators: protectedProcedure
    .input(z.object({ tripId: z.number() }))
    .query(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        const collaborators = await db.getTripCollaborators(trip.id);
        const isCollaborator = collaborators.some((c) => c.userId === ctx.user.id);
        if (!isCollaborator) throw new TRPCError({ code: "FORBIDDEN" });
      }

      const collaborators = await db.getTripCollaborators(input.tripId);
      return collaborators || [];
    }),

  // 更新協作者權限
  updateCollaboratorRole: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        collaboratorId: z.number(),
        role: z.enum(["viewer", "editor"]),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });
      if (trip.userId !== ctx.user.id) throw new TRPCError({ code: "FORBIDDEN" });

      return { success: true, role: input.role };
    }),

  // 獲取編輯歷史
  getEditHistory: protectedProcedure
    .input(z.object({ tripId: z.number() }))
    .query(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        const collaborators = await db.getTripCollaborators(trip.id);
        const isCollaborator = collaborators.some((c) => c.userId === ctx.user.id);
        if (!isCollaborator) throw new TRPCError({ code: "FORBIDDEN" });
      }

      return [];
    }),

  // 獲取實時編輯狀態
  getEditingUsers: protectedProcedure
    .input(z.object({ tripId: z.number() }))
    .query(async ({ input }) => {
      return {
        editingUsers: [],
        lastUpdate: new Date(),
      };
    }),

  // 廣播編輯事件
  broadcastEdit: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        type: z.enum(["place_added", "place_removed", "place_updated", "day_updated"]),
        data: z.any(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        const collaborators = await db.getTripCollaborators(trip.id);
        const collaborator = collaborators.find((c) => c.userId === ctx.user.id);
        if (!collaborator || collaborator.role !== "editor") {
          throw new TRPCError({ code: "FORBIDDEN" });
        }
      }

      return {
        success: true,
        timestamp: new Date(),
        eventType: input.type,
      };
    }),
});
