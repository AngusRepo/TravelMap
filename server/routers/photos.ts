import { router, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import * as db from "../db";
import { storagePut, storageGet } from "../storage";
import { TRPCError } from "@trpc/server";

export const photosRouter = router({
  // 上傳照片
  uploadPhoto: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number().optional(),
        placeId: z.number().optional(),
        photoData: z.string(), // Base64 編碼的照片數據
        fileName: z.string(),
        caption: z.string().optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 將 Base64 轉換為 Buffer
      const buffer = Buffer.from(input.photoData, "base64");

      // 上傳到 S3
      const fileKey = `trips/${input.tripId}/photos/${Date.now()}-${input.fileName}`;
      const { url } = await storagePut(fileKey, buffer, "image/jpeg");

      return {
        success: true,
        photoId: Math.random(),
        tripId: input.tripId,
        dayNumber: input.dayNumber,
        placeId: input.placeId,
        url,
        fileName: input.fileName,
        caption: input.caption,
        tags: input.tags || [],
        uploadedAt: new Date(),
      };
    }),

  // 獲取行程照片
  getPhotos: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number().optional(),
        placeId: z.number().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 返回模擬照片數據
      return {
        tripId: input.tripId,
        photos: [
          {
            photoId: 1,
            url: "https://example.com/photo1.jpg",
            caption: "美麗的風景",
            dayNumber: input.dayNumber,
            placeId: input.placeId,
            uploadedAt: new Date(),
          },
        ],
      };
    }),

  // 刪除照片
  deletePhoto: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        photoId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return {
        success: true,
        photoId: input.photoId,
        deletedAt: new Date(),
      };
    }),

  // 更新照片信息
  updatePhoto: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        photoId: z.number(),
        caption: z.string().optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return {
        success: true,
        photoId: input.photoId,
        caption: input.caption,
        tags: input.tags,
        updatedAt: new Date(),
      };
    }),

  // 生成照片相冊
  generatePhotoAlbum: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        albumName: z.string().optional(),
        format: z.enum(["pdf", "html", "zip"]).default("pdf"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return {
        success: true,
        albumName: input.albumName || `${trip.title} 相冊`,
        format: input.format,
        downloadUrl: `https://example.com/albums/${input.tripId}.${input.format}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };
    }),

  // 獲取照片統計
  getPhotoStats: protectedProcedure
    .input(z.object({ tripId: z.number() }))
    .query(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return {
        tripId: input.tripId,
        totalPhotos: 0,
        photosByDay: [],
        photosByPlace: [],
        totalSize: "0 MB",
      };
    }),
});
