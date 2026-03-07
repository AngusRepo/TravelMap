import { useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Calendar, DollarSign, Users, Plus } from "lucide-react";
import { Link } from "wouter";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function TripDetail() {
  const [match, params] = useRoute("/trip/:tripId");
  const tripId = params?.tripId ? parseInt(params.tripId) : null;

  const { data: trip, isLoading } = trpc.trips.get.useQuery(
    { tripId: tripId! },
    { enabled: !!tripId }
  );

  const { data: days } = trpc.tripDays.list.useQuery(
    { tripId: tripId! },
    { enabled: !!tripId && !!trip }
  );

  if (isLoading) {
    return <div className="text-center py-12">載入中...</div>;
  }

  if (!trip) {
    return <div className="text-center py-12">找不到行程</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="border-b bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <MapPin className="w-6 h-6 text-blue-600" />
            <span className="text-xl font-bold text-gray-900">SmartTravelMap</span>
          </div>
          <Link href="/dashboard">
            <Button variant="ghost">返回</Button>
          </Link>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{trip.title}</h1>
          <div className="flex flex-wrap gap-4 text-gray-600">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              {trip.destination}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
            </div>
            {trip.budget && (
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                預算: {trip.budget} {trip.currency}
              </div>
            )}
          </div>
        </div>

        <Tabs defaultValue="map" className="w-full">
          <TabsList>
            <TabsTrigger value="map">地圖</TabsTrigger>
            <TabsTrigger value="itinerary">行程表</TabsTrigger>
            <TabsTrigger value="expenses">預算</TabsTrigger>
            <TabsTrigger value="collaborators">協作者</TabsTrigger>
          </TabsList>

          <TabsContent value="map" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>行程地圖</CardTitle>
                <CardDescription>查看所有景點在地圖上的位置</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="w-full h-96 bg-gray-200 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-600">地圖功能即將推出</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="itinerary" className="mt-6">
            <div className="space-y-4">
              {days && days.length > 0 ? (
                days.map((day) => (
                  <Card key={day.id}>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        第 {day.dayNumber} 天 - {new Date(day.date).toLocaleDateString()}
                      </CardTitle>
                      {day.title && <CardDescription>{day.title}</CardDescription>}
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-8 text-gray-600">
                        <p>尚無景點安排</p>
                        <Button className="mt-4 gap-2">
                          <Plus className="w-4 h-4" />
                          新增景點
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="py-12 text-center">
                    <p className="text-gray-600">尚無行程日期</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="expenses" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>預算追蹤</CardTitle>
                <CardDescription>管理旅程中的所有花費</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-600">
                  <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p>尚無花費記錄</p>
                  <Button className="mt-4 gap-2">
                    <Plus className="w-4 h-4" />
                    新增花費
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="collaborators" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>協作者</CardTitle>
                <CardDescription>邀請朋友共同規劃行程</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-gray-600">
                  <Users className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p>只有您在編輯此行程</p>
                  <Button className="mt-4 gap-2">
                    <Plus className="w-4 h-4" />
                    邀請協作者
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
