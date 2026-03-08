import React, { useState, useCallback, useEffect } from "react";
import { Search, Filter, X, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface Place {
  id: number;
  name: string;
  category?: string;
  description?: string;
  latitude: number;
  longitude: number;
  rating?: number;
  priceLevel?: string;
  tags?: string[];
}

interface PlaceSearchProps {
  onSelectPlace?: (place: Place) => void;
  onAddToTrip?: (place: Place) => void;
}

const CATEGORIES = [
  "restaurant",
  "museum",
  "park",
  "temple",
  "shopping",
  "cafe",
  "hotel",
  "attraction",
];

const TAGS = ["美食", "文化", "親子", "文青", "自然", "購物", "夜生活", "歷史"];

// 模擬景點數據
const MOCK_PLACES: Place[] = [
  {
    id: 1,
    name: "台北101",
    category: "attraction",
    description: "台灣最高的建築，提供360度城市景觀",
    latitude: 25.0337,
    longitude: 121.5645,
    rating: 4.5,
    tags: ["文化", "景觀", "購物"],
  },
  {
    id: 2,
    name: "故宮博物院",
    category: "museum",
    description: "世界三大博物館之一，收藏豐富的中華文物",
    latitude: 25.0207,
    longitude: 121.5474,
    rating: 4.6,
    tags: ["文化", "歷史", "教育"],
  },
  {
    id: 3,
    name: "九份老街",
    category: "attraction",
    description: "懷舊的山城街道，充滿傳統小吃和紀念品",
    latitude: 25.1096,
    longitude: 121.8451,
    rating: 4.3,
    tags: ["文青", "美食", "懷舊"],
  },
  {
    id: 4,
    name: "鼎泰豐",
    category: "restaurant",
    description: "著名的小籠包餐廳，享譽國際",
    latitude: 25.0339,
    longitude: 121.5645,
    rating: 4.7,
    tags: ["美食", "台灣"],
  },
  {
    id: 5,
    name: "象山公園",
    category: "park",
    description: "登山步道，可俯瞰台北市景",
    latitude: 25.0327,
    longitude: 121.5707,
    rating: 4.4,
    tags: ["自然", "運動", "景觀"],
  },
];

export const PlaceSearch: React.FC<PlaceSearchProps> = ({
  onSelectPlace,
  onAddToTrip,
}) => {
  const [query, setQuery] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<Place[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // 搜尋景點
  const searchPlaces = useCallback(() => {
    setIsLoading(true);

    setTimeout(() => {
      let filtered = MOCK_PLACES;

      // 按查詢字符串篩選
      if (query.trim()) {
        filtered = filtered.filter(
          (place) =>
            place.name.toLowerCase().includes(query.toLowerCase()) ||
            place.description?.toLowerCase().includes(query.toLowerCase())
        );
      }

      // 按類別篩選
      if (selectedCategories.length > 0) {
        filtered = filtered.filter((place) =>
          selectedCategories.includes(place.category || "")
        );
      }

      // 按標籤篩選
      if (selectedTags.length > 0) {
        filtered = filtered.filter((place) =>
          selectedTags.some((tag) => place.tags?.includes(tag))
        );
      }

      setResults(filtered);
      setIsLoading(false);
    }, 300);
  }, [query, selectedCategories, selectedTags]);

  // 防抖搜尋
  useEffect(() => {
    const timer = setTimeout(() => {
      searchPlaces();
    }, 300);

    return () => clearTimeout(timer);
  }, [query, selectedCategories, selectedTags, searchPlaces]);

  const toggleCategory = (category: string) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const clearFilters = () => {
    setQuery("");
    setSelectedCategories([]);
    setSelectedTags([]);
    setResults([]);
  };

  return (
    <div className="w-full space-y-4">
      {/* 搜尋欄 */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
          <Input
            placeholder="搜尋景點、餐廳、博物館..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
          className="gap-2"
        >
          <Filter className="w-4 h-4" />
          篩選
        </Button>
      </div>

      {/* 篩選面板 */}
      {showFilters && (
        <Card className="p-4 space-y-4">
          {/* 類別篩選 */}
          <div>
            <h4 className="text-sm font-semibold mb-2">類別</h4>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((category) => (
                <Badge
                  key={category}
                  variant={selectedCategories.includes(category) ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => toggleCategory(category)}
                >
                  {category}
                </Badge>
              ))}
            </div>
          </div>

          {/* 標籤篩選 */}
          <div>
            <h4 className="text-sm font-semibold mb-2">旅遊風格</h4>
            <div className="flex flex-wrap gap-2">
              {TAGS.map((tag) => (
                <Badge
                  key={tag}
                  variant={selectedTags.includes(tag) ? "default" : "outline"}
                  className="cursor-pointer"
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          {/* 清除篩選 */}
          {(selectedCategories.length > 0 || selectedTags.length > 0) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="w-full gap-2"
            >
              <X className="w-4 h-4" />
              清除所有篩選
            </Button>
          )}
        </Card>
      )}

      {/* 搜尋結果 */}
      <div className="space-y-2">
        {isLoading && (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-3 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        )}

        {!isLoading && results.length === 0 && (query || selectedCategories.length > 0 || selectedTags.length > 0) && (
          <div className="text-center py-8 text-gray-500">
            <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>未找到相符的景點</p>
          </div>
        )}

        {!isLoading && results.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-gray-500">找到 {results.length} 個結果</p>
            {results.map((place) => (
              <Card
                key={place.id}
                className="p-3 cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => onSelectPlace?.(place)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm text-gray-900 truncate">
                      {place.name}
                    </h4>
                    {place.category && (
                      <p className="text-xs text-gray-500">{place.category}</p>
                    )}
                    {place.description && (
                      <p className="text-xs text-gray-600 line-clamp-2 mt-1">
                        {place.description}
                      </p>
                    )}
                    {place.tags && place.tags.length > 0 && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {place.tags.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 flex-shrink-0">
                    {place.rating && (
                      <div className="flex items-center gap-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        <span className="text-xs font-medium">{place.rating}</span>
                      </div>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToTrip?.(place);
                      }}
                      className="text-xs"
                    >
                      加入
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PlaceSearch;
