import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Compass, Users, TrendingUp, ArrowRight } from "lucide-react";
import { getLoginUrl } from "@/const";
import { Link } from "wouter";

export default function Home() {
  const { user, isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <nav className="border-b bg-white shadow-sm">
          <div className="container mx-auto px-4 py-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <MapPin className="w-6 h-6 text-blue-600" />
              <span className="text-xl font-bold text-gray-900">SmartTravelMap</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">歡迎, {user?.name}</span>
              <Link href="/dashboard">
                <Button variant="default">我的行程</Button>
              </Link>
            </div>
          </div>
        </nav>

        <main className="container mx-auto px-4 py-12">
          <div className="grid md:grid-cols-2 gap-8 mb-12">
            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Compass className="w-5 h-5 text-blue-600" />
                  探索靈感
                </CardTitle>
                <CardDescription>發現世界各地的精彩景點與旅遊故事</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  瀏覽來自全球旅遊部落格、社群媒體的精選內容，一鍵儲存到您的靈感池。
                </p>
                <Link href="/inspiration">
                  <Button className="w-full">開始探索</Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-green-600" />
                  規劃行程
                </CardTitle>
                <CardDescription>使用 AI 智慧規劃您的完美旅程</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 mb-4">
                  輸入目的地與偏好，我們的 AI 引擎會為您生成最佳路線與時間安排。
                </p>
                <Link href="/dashboard">
                  <Button className="w-full">建立新行程</Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card className="border-0 shadow-md">
              <CardHeader>
                <Users className="w-6 h-6 text-purple-600 mb-2" />
                <CardTitle className="text-lg">協作規劃</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  邀請朋友共同編輯行程，即時同步更新。
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <TrendingUp className="w-6 h-6 text-orange-600 mb-2" />
                <CardTitle className="text-lg">預算追蹤</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  記錄花費、自動分帳，輕鬆管理旅遊預算。
                </p>
              </CardContent>
            </Card>

            <Card className="border-0 shadow-md">
              <CardHeader>
                <Compass className="w-6 h-6 text-red-600 mb-2" />
                <CardTitle className="text-lg">智慧推薦</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">
                  根據偏好與天氣，即時推薦替代方案。
                </p>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-500 to-indigo-600 flex flex-col">
      <nav className="border-b border-blue-400/30 bg-blue-600/30 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <MapPin className="w-6 h-6 text-white" />
            <span className="text-xl font-bold text-white">SmartTravelMap</span>
          </div>
          <a href={getLoginUrl()}>
            <Button variant="outline" className="bg-white/20 text-white border-white/30 hover:bg-white/30">
              登入
            </Button>
          </a>
        </div>
      </nav>

      <main className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-2xl text-center">
          <h1 className="text-5xl font-bold text-white mb-6">
            您的 AI 智慧旅遊夥伴
          </h1>
          <p className="text-xl text-blue-100 mb-8">
            探索靈感、規劃行程、追蹤預算、記錄回憶 — 一個平台搞定所有旅遊需求
          </p>

          <div className="grid md:grid-cols-2 gap-4 mb-12">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
              <Compass className="w-8 h-8 text-blue-200 mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-2">智慧靈感探索</h3>
              <p className="text-blue-100 text-sm">
                聚合全球旅遊內容，AI 自動提取景點資訊
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
              <MapPin className="w-8 h-8 text-blue-200 mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-2">動態行程規劃</h3>
              <p className="text-blue-100 text-sm">
                AI 根據偏好自動生成最佳路線與時間安排
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
              <Users className="w-8 h-8 text-blue-200 mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-2">即時協作</h3>
              <p className="text-blue-100 text-sm">
                與朋友共同編輯、分享地圖與筆記
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 border border-white/20">
              <TrendingUp className="w-8 h-8 text-blue-200 mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-2">預算管理</h3>
              <p className="text-blue-100 text-sm">
                追蹤花費、自動分帳、智慧提醒
              </p>
            </div>
          </div>

          <a href={getLoginUrl()}>
            <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 font-semibold">
              開始您的旅程 <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </a>

          <p className="text-blue-100 text-sm mt-8">
            免費開始，無需信用卡
          </p>
        </div>
      </main>
    </div>
  );
}
