import React, { useEffect, useRef, useState } from "react";
import { MapPin, X, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface Place {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  category?: string;
  description?: string;
  address?: string;
}

interface MapWithPlacesProps {
  places: Place[];
  onPlaceClick?: (place: Place) => void;
  onAddPlace?: (lat: number, lng: number) => void;
  optimizedRoute?: Array<Place & { order: number }>;
  center?: { lat: number; lng: number };
  zoom?: number;
}

export const MapWithPlaces: React.FC<MapWithPlacesProps> = ({
  places,
  onPlaceClick,
  onAddPlace,
  optimizedRoute,
  center = { lat: 25.0, lng: 121.0 },
  zoom = 13,
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<any[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 初始化地圖
  useEffect(() => {
    if (!mapContainer.current) return;

    // 檢查 Google Maps API 是否已加載
    if (typeof window.google === "undefined") {
      console.error("Google Maps API not loaded");
      setIsLoading(false);
      return;
    }

    try {
      map.current = new window.google.maps.Map(mapContainer.current, {
        zoom,
        center,
        mapTypeControl: true,
        fullscreenControl: true,
        streetViewControl: true,
      });

      setIsLoading(false);
    } catch (error) {
      console.error("Error initializing map:", error);
      setIsLoading(false);
    }
  }, []);

  // 添加景點標記
  useEffect(() => {
    if (!map.current || isLoading) return;

    // 清除舊標記
    markers.current.forEach((marker) => marker.setMap(null));
    markers.current = [];

    // 添加優化路線的標記（如果存在）
    if (optimizedRoute && optimizedRoute.length > 0) {
      optimizedRoute.forEach((place) => {
        const marker = new window.google.maps.Marker({
          position: { lat: place.latitude, lng: place.longitude },
          map: map.current,
          title: place.name,
          label: {
            text: String(place.order),
            color: "white",
            fontSize: "14px",
            fontWeight: "bold",
          },
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 12,
            fillColor: "#3B82F6",
            fillOpacity: 1,
            strokeColor: "white",
            strokeWeight: 2,
          },
        });

        marker.addListener("click", () => {
          setSelectedPlace(place);
          onPlaceClick?.(place);
        });

        markers.current.push(marker);
      });

      // 繪製路線
      if (optimizedRoute.length > 1) {
        const polyline = new window.google.maps.Polyline({
          path: optimizedRoute.map((p) => ({
            lat: p.latitude,
            lng: p.longitude,
          })),
          geodesic: true,
          strokeColor: "#3B82F6",
          strokeOpacity: 0.7,
          strokeWeight: 3,
          map: map.current,
        });
      }
    } else {
      // 添加普通景點標記
      places.forEach((place) => {
        const marker = new window.google.maps.Marker({
          position: { lat: place.latitude, lng: place.longitude },
          map: map.current,
          title: place.name,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: "#10B981",
            fillOpacity: 1,
            strokeColor: "white",
            strokeWeight: 2,
          },
        });

        marker.addListener("click", () => {
          setSelectedPlace(place);
          onPlaceClick?.(place);
        });

        markers.current.push(marker);
      });
    }

    // 自動調整地圖邊界以顯示所有標記
    if (markers.current.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      markers.current.forEach((marker) => {
        bounds.extend(marker.getPosition());
      });
      map.current.fitBounds(bounds);
    }
  }, [places, optimizedRoute, isLoading]);

  // 地圖點擊事件 - 添加新景點
  useEffect(() => {
    if (!map.current || isLoading) return;

    const clickListener = map.current.addListener("click", (e: any) => {
      onAddPlace?.(e.latLng.lat(), e.latLng.lng());
    });

    return () => {
      window.google.maps.event.removeListener(clickListener);
    };
  }, [onAddPlace, isLoading]);

  return (
    <div className="relative w-full h-full">
      {/* 地圖容器 */}
      <div
        ref={mapContainer}
        className="w-full h-full rounded-lg shadow-lg"
        style={{ minHeight: "500px" }}
      />

      {/* 景點詳情卡片 */}
      {selectedPlace && (
        <Card className="absolute bottom-4 left-4 right-4 md:right-auto md:w-80 p-4 shadow-xl">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-start gap-2">
              <MapPin className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-gray-900">{selectedPlace.name}</h3>
                {selectedPlace.category && (
                  <p className="text-xs text-gray-500">{selectedPlace.category}</p>
                )}
              </div>
            </div>
            <button
              onClick={() => setSelectedPlace(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {selectedPlace.address && (
            <p className="text-sm text-gray-600 mb-2">{selectedPlace.address}</p>
          )}

          {selectedPlace.description && (
            <p className="text-sm text-gray-700 mb-3">{selectedPlace.description}</p>
          )}

          <div className="flex gap-2">
            <Button size="sm" variant="default" className="flex-1">
              <Navigation className="w-4 h-4 mr-2" />
              導航
            </Button>
            <Button size="sm" variant="outline" className="flex-1">
              詳情
            </Button>
          </div>
        </Card>
      )}

      {/* 加載狀態 */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/50 flex items-center justify-center rounded-lg">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">加載地圖中...</p>
          </div>
        </div>
      )}

      {/* 地圖控制按鈕 */}
      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (map.current) {
              map.current.setZoom(map.current.getZoom() + 1);
            }
          }}
          className="w-10 h-10 p-0"
        >
          +
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (map.current) {
              map.current.setZoom(map.current.getZoom() - 1);
            }
          }}
          className="w-10 h-10 p-0"
        >
          −
        </Button>
      </div>
    </div>
  );
};

export default MapWithPlaces;
