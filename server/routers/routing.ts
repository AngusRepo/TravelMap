import { protectedProcedure, router } from "../_core/trpc";
import { z } from "zod";

export const routingRouter = router({
  // 優化多個景點的訪問順序
  optimizeRoute: protectedProcedure
    .input(
      z.object({
        places: z.array(
          z.object({
            id: z.number(),
            latitude: z.number(),
            longitude: z.number(),
            name: z.string(),
            estimatedTime: z.number().optional(), // 分鐘
          })
        ),
        startPoint: z.object({
          latitude: z.number(),
          longitude: z.number(),
        }).optional(),
        transportMode: z.enum(["driving", "walking", "transit"]).default("driving"),
      })
    )
    .query(async ({ input }) => {
      // 計算兩點之間的距離（Haversine 公式）
      const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 6371; // 地球半徑（公里）
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLon = ((lon2 - lon1) * Math.PI) / 180;
        const a =
          Math.sin(dLat / 2) * Math.sin(dLat / 2) +
          Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
      };

      // 估算旅行時間（基於距離和交通方式）
      const estimateTravelTime = (distanceKm: number, mode: string) => {
        switch (mode) {
          case "driving":
            return Math.ceil(distanceKm / 50 * 60); // 平均時速 50 km/h
          case "walking":
            return Math.ceil(distanceKm / 5 * 60); // 平均時速 5 km/h
          case "transit":
            return Math.ceil(distanceKm / 30 * 60); // 平均時速 30 km/h
          default:
            return Math.ceil(distanceKm / 50 * 60);
        }
      };

      // 使用最近鄰演算法進行路線優化
      const optimizeByNearestNeighbor = (places: any[], start: any) => {
        const unvisited = [...places];
        const route = [];
        let currentLocation = start;
        let totalDistance = 0;
        let totalTime = 0;

        while (unvisited.length > 0) {
          let nearestIndex = 0;
          let minDistance = Infinity;

          // 找到最近的未訪問景點
          for (let i = 0; i < unvisited.length; i++) {
            const distance = calculateDistance(
              currentLocation.latitude,
              currentLocation.longitude,
              unvisited[i].latitude,
              unvisited[i].longitude
            );
            if (distance < minDistance) {
              minDistance = distance;
              nearestIndex = i;
            }
          }

          const nextPlace = unvisited[nearestIndex];
          const travelTime = estimateTravelTime(minDistance, input.transportMode);

          route.push({
            ...nextPlace,
            distanceFromPrevious: minDistance,
            travelTimeFromPrevious: travelTime,
            order: route.length + 1,
          });

          totalDistance += minDistance;
          totalTime += travelTime + (nextPlace.estimatedTime || 60); // 加上景點停留時間

          currentLocation = nextPlace;
          unvisited.splice(nearestIndex, 1);
        }

        return {
          route,
          totalDistance: Math.round(totalDistance * 100) / 100,
          totalTime,
          transportMode: input.transportMode,
        };
      };

      const startPoint = input.startPoint || {
        latitude: input.places[0]?.latitude || 0,
        longitude: input.places[0]?.longitude || 0,
      };

      const optimizedRoute = optimizeByNearestNeighbor(input.places, startPoint);

      return optimizedRoute;
    }),

  // 計算兩點之間的路線
  calculateRoute: protectedProcedure
    .input(
      z.object({
        origin: z.object({
          latitude: z.number(),
          longitude: z.number(),
        }),
        destination: z.object({
          latitude: z.number(),
          longitude: z.number(),
        }),
        transportMode: z.enum(["driving", "walking", "transit"]).default("driving"),
      })
    )
    .query(async ({ input }) => {
      // 計算距離
      const R = 6371;
      const dLat = ((input.destination.latitude - input.origin.latitude) * Math.PI) / 180;
      const dLon = ((input.destination.longitude - input.origin.longitude) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((input.origin.latitude * Math.PI) / 180) *
          Math.cos((input.destination.latitude * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;

      // 估算時間
      let duration = 0;
      switch (input.transportMode) {
        case "driving":
          duration = Math.ceil((distance / 50) * 60);
          break;
        case "walking":
          duration = Math.ceil((distance / 5) * 60);
          break;
        case "transit":
          duration = Math.ceil((distance / 30) * 60);
          break;
      }

      return {
        distance: Math.round(distance * 100) / 100,
        duration,
        transportMode: input.transportMode,
        polyline: [], // 實際應用中應調用 Google Directions API
      };
    }),

  // 計算每日行程的最佳時間分配
  optimizeDailySchedule: protectedProcedure
    .input(
      z.object({
        places: z.array(
          z.object({
            id: z.number(),
            name: z.string(),
            estimatedTime: z.number(), // 分鐘
            latitude: z.number(),
            longitude: z.number(),
          })
        ),
        availableHours: z.number().default(8), // 可用時間（小時）
        startTime: z.string().default("09:00"), // HH:mm 格式
      })
    )
    .query(async ({ input }) => {
      const availableMinutes = input.availableHours * 60;
      let totalTime = 0;

      // 計算總需要時間
      for (const place of input.places) {
        totalTime += place.estimatedTime;
      }

      // 簡單的時間分配：按比例縮放
      const timeScale = totalTime > availableMinutes ? availableMinutes / totalTime : 1;

      const schedule = input.places.map((place, index) => {
        const adjustedTime = Math.round(place.estimatedTime * timeScale);
        const startHour = parseInt(input.startTime.split(":")[0]);
        const startMin = parseInt(input.startTime.split(":")[1]);

        let cumulativeMinutes = 0;
        for (let i = 0; i < index; i++) {
          cumulativeMinutes += Math.round(input.places[i].estimatedTime * timeScale);
        }

        const totalMinutes = startHour * 60 + startMin + cumulativeMinutes;
        const hour = Math.floor(totalMinutes / 60);
        const minute = totalMinutes % 60;

        return {
          ...place,
          allocatedTime: adjustedTime,
          startTime: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
          endTime: `${String(Math.floor((totalMinutes + adjustedTime) / 60)).padStart(2, "0")}:${String((totalMinutes + adjustedTime) % 60).padStart(2, "0")}`,
        };
      });

      return {
        schedule,
        totalTime: Math.round(totalTime * timeScale),
        isOptimized: timeScale < 1,
      };
    }),
});
