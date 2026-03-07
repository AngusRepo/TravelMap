import { protectedProcedure, router } from "../_core/trpc";
import { z } from "zod";
import { invokeLLM } from "../_core/llm";

export const aiRecommendationsRouter = router({
  // 根據偏好推薦景點
  recommendPlaces: protectedProcedure
    .input(
      z.object({
        destination: z.string(),
        interests: z.array(z.string()), // 例如: ["美食", "文化", "自然"]
        budget: z.enum(["budget", "moderate", "expensive"]).optional(),
        travelStyle: z.string().optional(), // 例如: "親子", "文青", "冒險"
        count: z.number().default(5),
      })
    )
    .mutation(async ({ input }) => {
      const prompt = `
根據以下條件，為用戶推薦 ${input.count} 個景點：

目的地: ${input.destination}
興趣: ${input.interests.join(", ")}
預算等級: ${input.budget || "不限"}
旅遊風格: ${input.travelStyle || "通用"}

請以 JSON 格式返回推薦的景點，包含以下信息：
- name: 景點名稱
- category: 景點類別 (restaurant, museum, park, temple, shopping, etc.)
- description: 簡短描述
- reason: 推薦原因
- priceLevel: 價格等級 (free, budget, moderate, expensive, luxury)
- tags: 相關標籤

返回格式：
{
  "recommendations": [
    {
      "name": "景點名稱",
      "category": "類別",
      "description": "描述",
      "reason": "推薦原因",
      "priceLevel": "價格",
      "tags": ["標籤1", "標籤2"]
    }
  ]
}
`;

      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: "你是一個專業的旅遊規劃助手，擅長根據用戶偏好推薦景點。",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "place_recommendations",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  recommendations: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        category: { type: "string" },
                        description: { type: "string" },
                        reason: { type: "string" },
                        priceLevel: { type: "string" },
                        tags: { type: "array", items: { type: "string" } },
                      },
                      required: ["name", "category", "description", "reason"],
                    },
                  },
                },
                required: ["recommendations"],
              },
            },
          },
        });

        const content = response.choices[0]?.message?.content;
        if (!content) {
          return { recommendations: [] };
        }

        const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
        const parsed = JSON.parse(contentStr);
        return parsed;
      } catch (error) {
        console.error("AI 推薦失敗:", error);
        return { recommendations: [] };
      }
    }),

  // 生成行程建議
  generateItinerary: protectedProcedure
    .input(
      z.object({
        destination: z.string(),
        days: z.number(),
        interests: z.array(z.string()),
        budget: z.enum(["budget", "moderate", "expensive"]).optional(),
        travelStyle: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const prompt = `
為用戶生成一個 ${input.days} 天的 ${input.destination} 行程：

興趣: ${input.interests.join(", ")}
預算等級: ${input.budget || "中等"}
旅遊風格: ${input.travelStyle || "通用"}

請以 JSON 格式返回詳細的每日行程，包含：
- 每天的主題
- 推薦的景點（按訪問順序）
- 每個景點的停留時間（分鐘）
- 用餐建議
- 交通建議

返回格式：
{
  "itinerary": [
    {
      "day": 1,
      "theme": "第一天主題",
      "places": [
        {
          "name": "景點名稱",
          "time": 60,
          "description": "描述"
        }
      ],
      "meals": ["早餐建議", "午餐建議", "晚餐建議"],
      "transport": "交通建議"
    }
  ]
}
`;

      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: "你是一個專業的旅遊規劃師，擅長設計完整的旅遊行程。",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "itinerary_plan",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  itinerary: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        day: { type: "number" },
                        theme: { type: "string" },
                        places: {
                          type: "array",
                          items: {
                            type: "object",
                            properties: {
                              name: { type: "string" },
                              time: { type: "number" },
                              description: { type: "string" },
                            },
                          },
                        },
                        meals: { type: "array", items: { type: "string" } },
                        transport: { type: "string" },
                      },
                    },
                  },
                },
                required: ["itinerary"],
              },
            },
          },
        });

        const content = response.choices[0]?.message?.content;
        if (!content) {
          return { itinerary: [] };
        }

        const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
        const parsed = JSON.parse(contentStr);
        return parsed;
      } catch (error) {
        console.error("行程生成失敗:", error);
        return { itinerary: [] };
      }
    }),

  // Plan B 替代方案推薦
  suggestAlternatives: protectedProcedure
    .input(
      z.object({
        originalPlace: z.string(),
        reason: z.string(), // 例如: "天氣不好", "已關閉", "人太多"
        destination: z.string(),
        interests: z.array(z.string()),
        count: z.number().default(3),
      })
    )
    .mutation(async ({ input }) => {
      const prompt = `
原計劃景點 "${input.originalPlace}" 因為 "${input.reason}" 無法訪問。

請推薦 ${input.count} 個替代景點，位於 ${input.destination}，符合以下興趣：
${input.interests.join(", ")}

請以 JSON 格式返回替代方案，包含：
- name: 景點名稱
- reason: 為什麼這是好的替代方案
- similarity: 與原景點的相似度 (0-100)

返回格式：
{
  "alternatives": [
    {
      "name": "景點名稱",
      "reason": "替代原因",
      "similarity": 85
    }
  ]
}
`;

      try {
        const response = await invokeLLM({
          messages: [
            {
              role: "system",
              content: "你是一個旅遊規劃專家，擅長找到完美的替代景點。",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: {
              name: "alternative_suggestions",
              strict: true,
              schema: {
                type: "object",
                properties: {
                  alternatives: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        reason: { type: "string" },
                        similarity: { type: "number" },
                      },
                      required: ["name", "reason", "similarity"],
                    },
                  },
                },
                required: ["alternatives"],
              },
            },
          },
        });

        const content = response.choices[0]?.message?.content;
        if (!content) {
          return { alternatives: [] };
        }

        const contentStr = typeof content === 'string' ? content : JSON.stringify(content);
        const parsed = JSON.parse(contentStr);
        return parsed;
      } catch (error) {
        console.error("替代方案推薦失敗:", error);
        return { alternatives: [] };
      }
    }),
});
