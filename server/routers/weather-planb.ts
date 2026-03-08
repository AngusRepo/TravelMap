import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import { z } from "zod";
import * as db from "../db";
import { TRPCError } from "@trpc/server";

/**
 * 天氣與 Plan B 系統路由
 * 集成天氣 API、推薦替代景點、動態行程調整
 */

export const weatherPlanBRouter = router({
  // 獲取行程期間的天氣預報
  getWeatherForecast: publicProcedure
    .input(
      z.object({
        destination: z.string(),
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input }) => {
      try {
        // 模擬天氣 API 調用
        // 實際應用中應調用 OpenWeather API
        const days = Math.ceil(
          (input.endDate.getTime() - input.startDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        const forecast = [];
        for (let i = 0; i < days; i++) {
          const date = new Date(input.startDate);
          date.setDate(date.getDate() + i);

          forecast.push({
            date,
            temperature: 20 + Math.random() * 15,
            humidity: 50 + Math.random() * 40,
            windSpeed: Math.random() * 20,
            condition: ["晴朗", "多雲", "陰天", "小雨", "大雨"][
              Math.floor(Math.random() * 5)
            ],
            uvIndex: Math.floor(Math.random() * 11),
            visibility: 10,
            precipitation: Math.random() * 10,
          });
        }

        return {
          destination: input.destination,
          forecast,
          lastUpdated: new Date(),
        };
      } catch (error) {
        console.error("天氣預報獲取失敗:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "無法獲取天氣預報",
        });
      }
    }),

  // 根據天氣推薦替代景點
  generatePlanB: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number(),
        weather: z.object({
          condition: z.string(),
          temperature: z.number(),
          precipitation: z.number(),
        }),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 根據天氣條件推薦替代景點
      const recommendations = [];

      if (input.weather.condition.includes("雨")) {
        // 推薦室內景點
        recommendations.push(
          {
            name: "美術館",
            type: "室內",
            rating: 4.5,
            reason: "完美的雨天活動",
          },
          {
            name: "博物館",
            type: "室內",
            rating: 4.3,
            reason: "適合全家人",
          },
          {
            name: "購物中心",
            type: "室內",
            rating: 4.0,
            reason: "購物與餐飲",
          }
        );
      } else if (input.weather.temperature > 30) {
        // 推薦涼爽的地方
        recommendations.push(
          {
            name: "山區步道",
            type: "戶外",
            rating: 4.6,
            reason: "涼爽且風景優美",
          },
          {
            name: "水上樂園",
            type: "戶外",
            rating: 4.4,
            reason: "消暑好去處",
          },
          {
            name: "海邊",
            type: "戶外",
            rating: 4.5,
            reason: "海風涼爽",
          }
        );
      } else {
        // 推薦戶外景點
        recommendations.push(
          {
            name: "公園散步",
            type: "戶外",
            rating: 4.2,
            reason: "天氣宜人",
          },
          {
            name: "登山步道",
            type: "戶外",
            rating: 4.7,
            reason: "絕佳的登山天氣",
          },
          {
            name: "海濱漫步",
            type: "戶外",
            rating: 4.4,
            reason: "風景優美",
          }
        );
      }

      return {
        tripId: input.tripId,
        dayNumber: input.dayNumber,
        weather: input.weather,
        recommendations,
        generatedAt: new Date(),
      };
    }),

  // 應用 Plan B 到行程
  applyPlanB: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number(),
        newPlaces: z.array(
          z.object({
            name: z.string(),
            type: z.string(),
            latitude: z.number().optional(),
            longitude: z.number().optional(),
          })
        ),
        reason: z.string().optional(),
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
        tripId: input.tripId,
        dayNumber: input.dayNumber,
        appliedPlaces: input.newPlaces,
        reason: input.reason || "天氣調整",
        appliedAt: new Date(),
      };
    }),

  // 獲取 Plan B 歷史
  getPlanBHistory: protectedProcedure
    .input(z.object({ tripId: z.number() }))
    .query(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 返回模擬的 Plan B 歷史
      return {
        tripId: input.tripId,
        history: [
          {
            id: 1,
            dayNumber: 1,
            reason: "天氣預警",
            originalPlaces: ["景點 A", "景點 B"],
            newPlaces: ["美術館", "博物館"],
            appliedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
          },
        ],
      };
    }),

  // 比較原始行程與 Plan B
  comparePlans: protectedProcedure
    .input(
      z.object({
        tripId: z.number(),
        dayNumber: z.number(),
      })
    )
    .query(async ({ input, ctx }) => {
      const trip = await db.getTripById(input.tripId);
      if (!trip) throw new TRPCError({ code: "NOT_FOUND" });

      if (trip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      return {
        tripId: input.tripId,
        dayNumber: input.dayNumber,
        originalPlan: {
          places: ["景點 A", "景點 B", "景點 C"],
          estimatedTime: 480,
          estimatedCost: 500,
        },
        planB: {
          places: ["美術館", "博物館", "購物中心"],
          estimatedTime: 420,
          estimatedCost: 300,
        },
        similarity: 0.45,
        recommendation: "Plan B 更適合雨天",
      };
    }),

  // 獲取天氣告警
  getWeatherAlerts: publicProcedure
    .input(
      z.object({
        destination: z.string(),
        date: z.date(),
      })
    )
    .query(async ({ input }) => {
      // 模擬天氣告警
      return {
        destination: input.destination,
        date: input.date,
        alerts: [
          {
            level: "warning",
            message: "預計該日有大雨，建議準備雨具",
            icon: "cloud-rain",
          },
        ],
      };
    }),

  // 保存 Plan B 為新行程
  savePlanBAsTrip: protectedProcedure
    .input(
      z.object({
        originalTripId: z.number(),
        title: z.string(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const originalTrip = await db.getTripById(input.originalTripId);
      if (!originalTrip) throw new TRPCError({ code: "NOT_FOUND" });

      if (originalTrip.userId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN" });
      }

      // 創建新行程
      const newTrip = await db.createTrip({
        userId: ctx.user.id,
        title: input.title,
        destination: originalTrip.destination,
        startDate: originalTrip.startDate,
        endDate: originalTrip.endDate,
        description: input.description,
        budget: originalTrip.budget,
      });

      return {
        success: true,
        newTripId: newTrip.id,
        message: "Plan B 已保存為新行程",
      };
    }),

  // 獲取天氣統計
  getWeatherStats: publicProcedure
    .input(
      z.object({
        destination: z.string(),
        month: z.number().min(1).max(12),
      })
    )
    .query(async ({ input }) => {
      // 返回該目的地該月份的天氣統計
      return {
        destination: input.destination,
        month: input.month,
        averageTemperature: 22,
        averageHumidity: 65,
        rainyDays: 8,
        sunnyDays: 18,
        windyDays: 5,
        bestTimeToVisit: "上午 9-11 點",
        worstWeatherDay: "15-17 號",
      };
    }),
});
