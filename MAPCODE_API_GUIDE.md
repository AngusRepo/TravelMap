# 日本 MapCode API 集成指南

## 概述

MapCode 是一個空間參考系統，由 Denso 開發，用於日本導航。每個位置在日本都有對應的 MapCode，精度可達 3 米。

### 關鍵特性

- **精度**：精確到 3 米內的位置
- **格式**：7-10 位數字代碼
- **覆蓋範圍**：全日本
- **應用場景**：GPS 導航、租車 GPS、旅遊規劃

---

## Mapcode REST API

### 官方服務

**基礎 URL**：`https://api.mapcode.com/mapcode`

**說明**：Mapcode Foundation 提供的免費 REST API 服務，用於演示目的。

### 主要 API 端點

#### 1. 坐標轉 MapCode

```
GET /mapcode/codes/{lat},{lon}[/{mapcodes|local|international}]
```

**參數**：
- `lat`：緯度 [-90, 90]
- `lon`：經度 [-180, 180]
- `precision`：精度 [0..8]（默認 0）
- `territory`：限制領土（國家或州代碼）
- `country`：限制國家（ISO-3166 代碼）
- `include`：包含選項（offset、territory、alphabet、rectangle）

**示例**：

```bash
# 轉換東京坐標
curl "https://api.mapcode.com/mapcode/codes/35.6762,139.6503"

# 帶精度和領土限制
curl "https://api.mapcode.com/mapcode/codes/35.6762,139.6503?precision=2&territory=JP"

# 返回本地 MapCode
curl "https://api.mapcode.com/mapcode/codes/35.6762,139.6503/local"
```

**響應示例**：

```json
{
  "mapcodes": [
    {
      "mapcode": "JP-36 4M.VD",
      "territory": "JP",
      "type": "local"
    }
  ]
}
```

#### 2. MapCode 轉坐標

```
GET /mapcode/coords/{code}[?context={territory}]
```

**參數**：
- `code`：MapCode 代碼（本地或國際）
- `context`：可選領土上下文（用於消除歧義）
- `include`：包含選項（rectangle）

**示例**：

```bash
# 轉換 MapCode 為坐標
curl "https://api.mapcode.com/mapcode/coords/JP-36%204M.VD"

# 帶上下文
curl "https://api.mapcode.com/mapcode/coords/36%204M.VD?context=JP"
```

**響應示例**：

```json
{
  "latitude": 35.6762,
  "longitude": 139.6503,
  "territory": "JP",
  "mapcode": "JP-36 4M.VD"
}
```

#### 3. 獲取領土信息

```
GET /mapcode/territories[?offset={offset}&count={count}]
GET /mapcode/territories/{territory}
```

**示例**：

```bash
# 列出所有領土
curl "https://api.mapcode.com/mapcode/territories"

# 獲取日本信息
curl "https://api.mapcode.com/mapcode/territories/JP"
```

#### 4. 獲取字母表

```
GET /mapcode/alphabets[?offset={offset}&count={count}]
GET /mapcode/alphabets/{alphabet}
```

---

## 集成到 SmartTravelMap

### 後端集成

#### 1. 創建 MapCode 服務模組

**文件**：`server/routers/mapcode.ts`

```typescript
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";

const MAPCODE_API = "https://api.mapcode.com/mapcode";

export const mapcodeRouter = router({
  // 坐標轉 MapCode
  coordsToMapcode: publicProcedure
    .input(
      z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        precision: z.number().min(0).max(8).optional(),
        territory: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const { latitude, longitude, precision = 0, territory } = input;
      
      let url = `${MAPCODE_API}/codes/${latitude},${longitude}`;
      const params = new URLSearchParams();
      
      if (precision) params.append("precision", precision.toString());
      if (territory) params.append("territory", territory);
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await fetch(url, {
        headers: { "Accept": "application/json" },
      });
      
      if (!response.ok) {
        throw new Error(`MapCode API error: ${response.statusText}`);
      }
      
      return response.json();
    }),

  // MapCode 轉坐標
  mapcodeToCoords: publicProcedure
    .input(
      z.object({
        mapcode: z.string(),
        context: z.string().optional(),
      })
    )
    .query(async ({ input }) => {
      const { mapcode, context } = input;
      
      let url = `${MAPCODE_API}/coords/${encodeURIComponent(mapcode)}`;
      
      if (context) {
        url += `?context=${encodeURIComponent(context)}`;
      }
      
      const response = await fetch(url, {
        headers: { "Accept": "application/json" },
      });
      
      if (!response.ok) {
        throw new Error(`MapCode API error: ${response.statusText}`);
      }
      
      return response.json();
    }),

  // 獲取領土信息
  getTerritories: publicProcedure.query(async () => {
    const response = await fetch(`${MAPCODE_API}/territories`, {
      headers: { "Accept": "application/json" },
    });
    
    if (!response.ok) {
      throw new Error(`MapCode API error: ${response.statusText}`);
    }
    
    return response.json();
  }),

  // 獲取領土詳情
  getTerritoryInfo: publicProcedure
    .input(z.object({ territory: z.string() }))
    .query(async ({ input }) => {
      const response = await fetch(
        `${MAPCODE_API}/territories/${input.territory}`,
        { headers: { "Accept": "application/json" } }
      );
      
      if (!response.ok) {
        throw new Error(`MapCode API error: ${response.statusText}`);
      }
      
      return response.json();
    }),
});
```

#### 2. 在主路由中註冊

**文件**：`server/routers.ts`

```typescript
import { mapcodeRouter } from "./routers/mapcode";

export const appRouter = router({
  // ... 其他路由
  mapcode: mapcodeRouter,
});
```

### 前端集成

#### 1. MapCode 轉換組件

**文件**：`client/src/components/MapCodeConverter.tsx`

```typescript
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export function MapCodeConverter() {
  const [latitude, setLatitude] = useState("35.6762");
  const [longitude, setLongitude] = useState("139.6503");
  const [mapcode, setMapcode] = useState("");

  const coordsToMapcode = trpc.mapcode.coordsToMapcode.useQuery(
    {
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      precision: 2,
      territory: "JP",
    },
    { enabled: false }
  );

  const mapcodeToCoords = trpc.mapcode.mapcodeToCoords.useQuery(
    { mapcode, context: "JP" },
    { enabled: false }
  );

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">MapCode 轉換工具</h3>
      
      <div className="space-y-4">
        {/* 坐標轉 MapCode */}
        <div>
          <label className="block text-sm font-medium mb-2">
            坐標轉 MapCode
          </label>
          <div className="flex gap-2">
            <Input
              type="number"
              placeholder="緯度"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              step="0.0001"
            />
            <Input
              type="number"
              placeholder="經度"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              step="0.0001"
            />
            <Button
              onClick={() => coordsToMapcode.refetch()}
              disabled={coordsToMapcode.isLoading}
            >
              轉換
            </Button>
          </div>
          {coordsToMapcode.data && (
            <div className="mt-2 p-3 bg-blue-50 rounded">
              <p className="text-sm">
                MapCode: <strong>{coordsToMapcode.data.mapcodes?.[0]?.mapcode}</strong>
              </p>
            </div>
          )}
        </div>

        {/* MapCode 轉坐標 */}
        <div>
          <label className="block text-sm font-medium mb-2">
            MapCode 轉坐標
          </label>
          <div className="flex gap-2">
            <Input
              placeholder="輸入 MapCode"
              value={mapcode}
              onChange={(e) => setMapcode(e.target.value)}
            />
            <Button
              onClick={() => mapcodeToCoords.refetch()}
              disabled={mapcodeToCoords.isLoading}
            >
              轉換
            </Button>
          </div>
          {mapcodeToCoords.data && (
            <div className="mt-2 p-3 bg-green-50 rounded">
              <p className="text-sm">
                緯度: <strong>{mapcodeToCoords.data.latitude}</strong>
              </p>
              <p className="text-sm">
                經度: <strong>{mapcodeToCoords.data.longitude}</strong>
              </p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
```

#### 2. 在行程詳情頁面集成

**文件**：`client/src/pages/TripDetail.tsx`

```typescript
import { MapCodeConverter } from "@/components/MapCodeConverter";

export default function TripDetail() {
  return (
    <div>
      {/* ... 其他內容 */}
      <MapCodeConverter />
    </div>
  );
}
```

---

## 使用場景

### 1. 景點標記

將用戶保存的景點轉換為 MapCode，便於在日本租車 GPS 中使用。

```typescript
// 保存景點時
const placeWithMapcode = {
  ...place,
  mapcode: await convertCoordsToMapcode(place.latitude, place.longitude),
};
```

### 2. 行程規劃

在行程規劃中顯示 MapCode，方便用戶在導航設備中輸入。

```typescript
// 行程詳情中
const tripWithMapcodes = trip.places.map((place) => ({
  ...place,
  mapcode: convertCoordsToMapcode(place.latitude, place.longitude),
}));
```

### 3. 地圖互動

點擊地圖上的位置時自動生成 MapCode。

```typescript
// 地圖點擊事件
map.on("click", async (e) => {
  const { lat, lng } = e.latlng;
  const mapcode = await convertCoordsToMapcode(lat, lng);
  showPopup(mapcode);
});
```

---

## 性能優化

### 1. 緩存 MapCode 結果

```typescript
const mapcodeCache = new Map<string, string>();

async function getCachedMapcode(lat: number, lon: number): Promise<string> {
  const key = `${lat},${lon}`;
  
  if (mapcodeCache.has(key)) {
    return mapcodeCache.get(key)!;
  }
  
  const result = await convertCoordsToMapcode(lat, lon);
  mapcodeCache.set(key, result);
  
  return result;
}
```

### 2. 批量轉換

```typescript
// 批量轉換多個坐標
async function batchConvertToMapcode(
  coordinates: Array<{ lat: number; lon: number }>
): Promise<string[]> {
  return Promise.all(
    coordinates.map((coord) =>
      convertCoordsToMapcode(coord.lat, coord.lon)
    )
  );
}
```

---

## 錯誤處理

```typescript
try {
  const mapcode = await convertCoordsToMapcode(lat, lon);
} catch (error) {
  if (error instanceof Error) {
    console.error("MapCode 轉換失敗:", error.message);
    // 降級方案：直接使用坐標
    return { latitude: lat, longitude: lon };
  }
}
```

---

## 相關資源

- [Mapcode 官方網站](https://www.mapcode.com/)
- [Mapcode REST API 文檔](https://api.mapcode.com/mapcode)
- [Denso MapCode 服務](https://www.denso-solution.com/mapcode/en/)
- [日本 MapCode 搜尋](https://japanmapcode.com/en)
- [GitHub - Mapcode REST Service](https://github.com/mapcode-foundation/mapcode-rest-service)

---

## 許可證

Mapcode 系統由 Denso 開發，API 服務由 Mapcode Foundation 提供。使用時請遵守相應的許可條款。
