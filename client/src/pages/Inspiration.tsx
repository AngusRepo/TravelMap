import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MapPin, Search, Heart, Bookmark } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";

export default function Inspiration() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const categories = [
    { id: "all", label: "全部" },
    { id: "food", label: "美食" },
    { id: "nature", label: "自然景觀" },
    { id: "culture", label: "文化古蹟" },
    { id: "shopping", label: "購物" },
    { id: "nightlife", label: "夜生活" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="border-b bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <MapPin className="w-6 h-6 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">SmartTravelMap</span>
          </div>
          <Link href="/dashboard">
            <Button variant="ghost">我的行程</Button>
          </Link>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">探索靈感</h1>
          <p className="text-gray-600 mb-6">發現世界各地的精彩景點與旅遊故事</p>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <Input
              placeholder="搜尋景點、餐廳、活動..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((cat) => (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? "default" : "outline"}
                onClick={() => setSelectedCategory(cat.id)}
                className="whitespace-nowrap"
              >
                {cat.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
              <div className="w-full h-48 bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                <MapPin className="w-12 h-12 text-white/50" />
              </div>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">景點 {i}</CardTitle>
                    <CardDescription>城市 • 類別</CardDescription>
                  </div>
                  <Button variant="ghost" size="sm">
                    <Heart className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600 mb-4">
                  這是一個精彩的景點描述，包含景點的特色和推薦原因。
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1 gap-2">
                    <Bookmark className="w-4 h-4" />
                    收藏
                  </Button>
                  <Button className="flex-1">查看詳情</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-gray-600 mb-4">還想看更多？</p>
          <Button size="lg">載入更多景點</Button>
        </div>
      </main>
    </div>
  );
}
