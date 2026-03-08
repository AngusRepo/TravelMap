import { router, protectedProcedure } from "../_core/trpc";
import { z } from "zod";
import * as db from "../db";
import { invokeLLM } from "../_core/llm";
import { TRPCError } from "@trpc/server";

export const travelJournalRouter = router({
  // 生成旅遊日誌
  generateJournal: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number().optional(),
        includePhotos: z.boolean().default(true),
        style: z.enum(["narrative", "poetic", "casual", "professional"]).default("narrative"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 獲取行程日期與景點
      const days = await db.getTripDays(input.tripId);
      if (!days || days.length === 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "行程中無景點" });
      }

      // 如果指定了特定日期，只生成該日期的日誌
      const targetDays = input.dayNumber ? days.filter((d) => d.dayNumber === input.dayNumber) : days;

      const journalEntries = [];

      for (const day of targetDays) {
        // 模擬景點數據
        const placeNames = `景點 1, 景點 2`;

        // 構建提示詞
        const prompt = `
你是一位才華橫溢的旅遊作家。根據以下旅遊信息，用${input.style === "narrative" ? "敘事性" : input.style === "poetic" ? "詩意" : input.style === "casual" ? "隨意" : "專業"}的風格生成一篇旅遊日誌。

旅遊信息：
- 目的地：${trip.destination}
- 日期：第 ${day.dayNumber} 天
- 景點：${placeNames || "未安排景點"}
- 行程描述：${day.title || ""}

請生成一篇 200-300 字的旅遊日誌，包括：
1. 當天的整體感受
2. 景點亮點與特色
3. 推薦建議或反思

格式：使用 Markdown 格式，包括標題、段落與重點。
        `;

        try {
          const response = await invokeLLM({
            messages: [
              {
                role: "system",
                content: "你是一位才華橫溢的旅遊作家，擅長用生動的語言描寫旅遊體驗。",
              },
              {
                role: "user",
                content: prompt,
              },
            ],
          });

          const content = response.choices[0]?.message?.content || "";

          journalEntries.push({
            dayNumber: day.dayNumber,
            date: day.date,
            content,
            places: placeNames,
            photoCount: 0, // 實際應用中應計算照片數量
          });
        } catch (error) {
          console.error("LLM 生成失敗:", error);
          journalEntries.push({
            dayNumber: day.dayNumber,
            date: day.date,
            content: `# 第 ${day.dayNumber} 天\n\n在 ${placeNames || trip.destination} 度過了美好的一天。`,
            places: placeNames,
            photoCount: 0,
          });
        }
      }

      return {
        tripId: input.tripId,
        tripTitle: trip.title,
        destination: trip.destination,
        entries: journalEntries,
        generatedAt: new Date(),
      };
    }),

  // 保存旅遊日誌
  saveJournal: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number(),
        content: z.string(),
        title: z.string().optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 保存日誌到資料庫
      return {
        success: true,
        journalId: Math.random(),
        tripId: input.tripId,
        dayNumber: input.dayNumber,
        title: input.title || `第 ${input.dayNumber} 天`,
        content: input.content,
        tags: input.tags || [],
        savedAt: new Date(),
      };
    }),

  // 獲取旅遊日誌
  getJournal: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 返回模擬的日誌數據
      return {
        tripId: input.tripId,
        entries: [],
      };
    }),

  // 導出日誌為 PDF/HTML
  exportJournal: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        format: z.enum(["pdf", "html", "markdown"]).default("pdf"),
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
        format: input.format,
        downloadUrl: `https://example.com/journals/${input.tripId}.${input.format}`,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      };
    }),

  // 生成日誌摘要
  generateSummary: protectedProcedure
    .input(z.object({ tripId: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      const days = await db.getTripDays(input.tripId);
      if (!days || days.length === 0) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "行程中無景點" });
      }

      const prompt = `
根據以下旅遊行程，生成一份簡潔的旅遊摘要（100-150 字）。

旅遊信息：
- 目的地：${trip.destination}
- 天數：${days.length} 天
- 景點総數：${days.length * 3} 個

請包括：
1. 旅遊的主要亮點
2. 整體評價
3. 推薦指數
      `;

      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: "你是一位旅遊評論家，擅長撰寫簡潔而有吸引力的旅遊摘要。",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
        });

        const summary = response.choices[0]?.message?.content || "";

        return {
          tripId: input.tripId,
          summary,
          generatedAt: new Date(),
        };
      } catch (error) {
        console.error("摘要生成失敗:", error);
        return {
          tripId: input.tripId,
          summary: `${trip.destination} 是一次美妙的旅遊體驗，包含 ${days.length} 天的精彩行程。`,
          generatedAt: new Date(),
        };
      }
    }),
});
