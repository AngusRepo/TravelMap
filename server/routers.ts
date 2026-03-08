import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { placesRouter } from "./routers/places";
import { routingRouter } from "./routers/routing";
import { aiRecommendationsRouter } from "./routers/ai-recommendations";
import { expenseSplittingRouter } from "./routers/expense-splitting";
import { sharingRouter } from "./routers/sharing";
import { collaborationRouter } from "./routers/collaboration";
import { travelJournalRouter } from "./routers/travel-journal";
import { photosRouter } from "./routers/photos";
import { weatherPlanBRouter } from "./routers/weather-planb";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // ============ TRIPS ============
  trips: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return await db.getUserTrips(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ tripId: z.number() }))
      .query(async ({ input, ctx }) => {
        const trip = await db.getTripById(input.tripId);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

        // Check access permission
        if (trip.userId !== ctx.user.id) {
          const collaborators = await db.getTripCollaborators(trip.id);
          const isCollaborator = collaborators.some((c) => c.userId === ctx.user.id);
          if (!isCollaborator) {
            throw new TRPCError({ code: "FORBIDDEN" });
          }
        }

        return trip;
      }),

    create: protectedProcedure
      .input(
        z.object({
          title: z.string().min(1),
          destination: z.string().min(1),
          startDate: z.date(),
          endDate: z.date(),
          budget: z.string().optional(),
          description: z.string().optional(),
          travelStyle: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const trip = await db.createTrip({
          userId: ctx.user.id,
          title: input.title,
          destination: input.destination,
          startDate: input.startDate,
          endDate: input.endDate,
          budget: input.budget ? input.budget : undefined,
          description: input.description,
          metadata: {
            travelStyle: input.travelStyle,
          },
        });

        // Create trip days - skip for now, will be handled in TripDetail
        return trip;
      }),

    update: protectedProcedure
      .input(
        z.object({
          tripId: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          budget: z.string().optional(),
          status: z.enum(["planning", "ongoing", "completed"]).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const trip = await db.getTripById(input.tripId);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND" });
        if (trip.userId !== ctx.user.id) throw new TRPCError({ code: "FORBIDDEN" });

        await db.updateTrip(input.tripId, {
          title: input.title,
          description: input.description,
          budget: input.budget ? input.budget : undefined,
          status: input.status,
        });

        return await db.getTripById(input.tripId);
      }),

    delete: protectedProcedure
      .input(z.object({ tripId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        const trip = await db.getTripById(input.tripId);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND" });
        if (trip.userId !== ctx.user.id) throw new TRPCError({ code: "FORBIDDEN" });

        await db.deleteTrip(input.tripId);
        return { success: true };
      }),
  }),

  // ============ TRIP DAYS ============
  tripDays: router({
    list: protectedProcedure
      .input(z.object({ tripId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTripDays(input.tripId);
      }),
  }),

  // ============ PLACES ============
  places: router({
    search: publicProcedure
      .input(
        z.object({
          query: z.string(),
          latitude: z.number().optional(),
          longitude: z.number().optional(),
        })
      )
      .query(async ({ input }) => {
        // This will integrate with Google Places API in the frontend
        // For now, return empty array
        return [];
      }),

    getDetails: publicProcedure
      .input(z.object({ placeId: z.number() }))
      .query(async ({ input }) => {
        return await db.getPlaceById(input.placeId);
      }),

    create: protectedProcedure
      .input(
        z.object({
          name: z.string(),
          address: z.string().optional(),
          latitude: z.number(),
          longitude: z.number(),
          category: z.string().optional(),
          googlePlaceId: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.getOrCreatePlace({
          name: input.name,
          address: input.address,
          latitude: input.latitude as any,
          longitude: input.longitude as any,
          category: input.category,
          googlePlaceId: input.googlePlaceId,
        });
      }),
  }),

  // ============ SAVED PLACES ============
  savedPlaces: router({
    list: protectedProcedure
      .input(z.object({ category: z.string().optional() }))
      .query(async ({ input, ctx }) => {
        return await db.getUserSavedPlaces(ctx.user.id, input.category);
      }),

    save: protectedProcedure
      .input(
        z.object({
          placeId: z.number(),
          category: z.string().default("inspiration"),
          notes: z.string().optional(),
          tags: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.savePlaceForUser({
          userId: ctx.user.id,
          placeId: input.placeId,
          category: input.category,
          notes: input.notes,
          tags: input.tags,
        });
      }),

    remove: protectedProcedure
      .input(z.object({ savedPlaceId: z.number() }))
      .mutation(async ({ input }) => {
        await db.removeSavedPlace(input.savedPlaceId);
        return { success: true };
      }),
  }),

  // ============ TRIP PLACES ============
  tripPlaces: router({
    list: protectedProcedure
      .input(z.object({ tripDayId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTripPlacesByDay(input.tripDayId);
      }),

    add: protectedProcedure
      .input(
        z.object({
          tripDayId: z.number(),
          placeId: z.number(),
          order: z.number(),
          estimatedDuration: z.number().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return await db.addPlaceToTrip({
          tripDayId: input.tripDayId,
          placeId: input.placeId,
          order: input.order,
          estimatedDuration: input.estimatedDuration,
          notes: input.notes,
        });
      }),

    remove: protectedProcedure
      .input(z.object({ tripPlaceId: z.number() }))
      .mutation(async ({ input }) => {
        await db.removePlaceFromTrip(input.tripPlaceId);
        return { success: true };
      }),
  }),

  // ============ EXPENSES ============
  expenses: router({
    list: protectedProcedure
      .input(z.object({ tripId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTripExpenses(input.tripId);
      }),

    add: protectedProcedure
      .input(
        z.object({
          tripId: z.number(),
          tripDayId: z.number().optional(),
          category: z.string(),
          description: z.string(),
          amount: z.string(),
          currency: z.string().default("USD"),
          splitAmong: z.array(z.number()).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.addExpense({
          tripId: input.tripId,
          tripDayId: input.tripDayId,
          category: input.category,
          description: input.description,
          amount: input.amount as any,
          currency: input.currency,
          paidBy: ctx.user.id,
          splitAmong: input.splitAmong,
        });
      }),
  }),

  // ============ COLLABORATORS ============
  collaborators: router({
    list: protectedProcedure
      .input(z.object({ tripId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTripCollaborators(input.tripId);
      }),

    add: protectedProcedure
      .input(
        z.object({
          tripId: z.number(),
          userId: z.number(),
          role: z.enum(["editor", "viewer"]).default("viewer"),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const trip = await db.getTripById(input.tripId);
        if (!trip) throw new TRPCError({ code: "NOT_FOUND" });
        if (trip.userId !== ctx.user.id) throw new TRPCError({ code: "FORBIDDEN" });

        return await db.addTripCollaborator({
          tripId: input.tripId,
          userId: input.userId,
          role: input.role,
        });
      }),
  }),

  // ============ USER PREFERENCES ============
  userPreferences: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      return await db.getUserPreferences(ctx.user.id);
    }),

    update: protectedProcedure
      .input(
        z.object({
          interests: z.record(z.string(), z.number()).optional(),
          travelStyles: z.record(z.string(), z.number()).optional(),
          budgetPreference: z.string().optional(),
          dietaryRestrictions: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        await db.upsertUserPreferences(ctx.user.id, input);
        return await db.getUserPreferences(ctx.user.id);
      }),
  }),

  // ============ TRIP PHOTOS ============
  tripPhotos: router({
    list: protectedProcedure
      .input(z.object({ tripId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTripPhotos(input.tripId);
      }),

    add: protectedProcedure
      .input(
        z.object({
          tripId: z.number(),
          tripDayId: z.number().optional(),
          placeId: z.number().optional(),
          photoUrl: z.string(),
          caption: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await db.addTripPhoto({
          tripId: input.tripId,
          tripDayId: input.tripDayId,
          placeId: input.placeId,
          photoUrl: input.photoUrl,
          caption: input.caption,
          uploadedBy: ctx.user.id,
        });
      }),
  }),

  // ============ TRIP LOGS ============
  tripLogs: router({
    list: protectedProcedure
      .input(z.object({ tripId: z.number() }))
      .query(async ({ input }) => {
        return await db.getTripLogs(input.tripId);
      }),

    create: protectedProcedure
      .input(
        z.object({
          tripId: z.number(),
          title: z.string(),
          content: z.string(),
          style: z.string().default("journal"),
        })
      )
      .mutation(async ({ input }) => {
        return await db.createTripLog({
          tripId: input.tripId,
          title: input.title,
          content: input.content,
          style: input.style,
        });
      }),
   }),

  // ============ ROUTING & OPTIMIZATION ============
  routing: routingRouter,

  // ============ AI RECOMMENDATIONS ============
  aiRecommendations: aiRecommendationsRouter,

  // ============ EXPENSE SPLITTING ============
  expenseSplitting: expenseSplittingRouter,

  // ============ SHARING ============
  sharing: sharingRouter,

  // ============ COLLABORATION ============
  collaboration: collaborationRouter,

  // ============ TRAVEL JOURNAL ============
  travelJournal: travelJournalRouter,

  // ============ PHOTOS ============
  photos: photosRouter,
  // ============ WEATHER & PLAN B ============
  weatherPlanB: weatherPlanBRouter,
});

export type AppRouter = typeof appRouter;
