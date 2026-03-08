import { Server as HTTPServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";

// 簡化的認證驗證函數
async function verifySession(token: string) {
  // 實際應用中應驗證 JWT token
  return { id: 1, name: "User" };
}

interface EditingUser {
  userId: number;
  userName: string;
  tripId: number;
  lastActive: Date;
  cursorPosition?: { x: number; y: number };
}

interface EditEvent {
  type: "place_added" | "place_removed" | "place_updated" | "day_updated" | "cursor_moved";
  tripId: number;
  userId: number;
  data: any;
  timestamp: Date;
}

const editingUsers = new Map<string, EditingUser>();
const editHistory: EditEvent[] = [];

export function setupWebSocket(httpServer: HTTPServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || "*",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // 認證中間件
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error"));
    }

    try {
      const user = await verifySession(token);
      socket.data.user = user;
      next();
    } catch (err) {
      next(new Error("Authentication failed"));
    }
  });

  // 連接事件
  io.on("connection", (socket: Socket) => {
    console.log(`[WebSocket] User ${socket.data.user?.id} connected: ${socket.id}`);

    // 加入行程房間
    socket.on("join_trip", (tripId: number) => {
      const roomName = `trip_${tripId}`;
      socket.join(roomName);

      const editingUser: EditingUser = {
        userId: socket.data.user.id,
        userName: socket.data.user.name,
        tripId,
        lastActive: new Date(),
      };

      editingUsers.set(socket.id, editingUser);

      // 通知其他用戶有新用戶加入
      socket.to(roomName).emit("user_joined", {
        userId: socket.data.user.id,
        userName: socket.data.user.name,
        timestamp: new Date(),
      });

      // 發送當前編輯用戶列表
      const tripEditingUsers = Array.from(editingUsers.values()).filter(
        (u) => u.tripId === tripId
      );
      socket.emit("editing_users", tripEditingUsers);
    });

    // 離開行程房間
    socket.on("leave_trip", (tripId: number) => {
      const roomName = `trip_${tripId}`;
      socket.leave(roomName);
      editingUsers.delete(socket.id);

      socket.to(roomName).emit("user_left", {
        userId: socket.data.user.id,
        timestamp: new Date(),
      });
    });

    // 廣播編輯事件
    socket.on("edit_event", (event: Omit<EditEvent, "userId" | "timestamp">) => {
      const editEvent: EditEvent = {
        ...event,
        userId: socket.data.user.id,
        timestamp: new Date(),
      };

      // 保存編輯歷史
      editHistory.push(editEvent);
      if (editHistory.length > 1000) {
        editHistory.shift();
      }

      // 廣播到房間內的其他用戶
      const roomName = `trip_${event.tripId}`;
      socket.to(roomName).emit("edit_event", editEvent);

      console.log(
        `[WebSocket] Edit event: ${event.type} in trip ${event.tripId} by user ${socket.data.user.id}`
      );
    });

    // 光標移動事件
    socket.on("cursor_move", (data: { tripId: number; x: number; y: number }) => {
      const user = editingUsers.get(socket.id);
      if (user) {
        user.cursorPosition = { x: data.x, y: data.y };
        user.lastActive = new Date();

        const roomName = `trip_${data.tripId}`;
        socket.to(roomName).emit("cursor_moved", {
          userId: socket.data.user.id,
          userName: socket.data.user.name,
          x: data.x,
          y: data.y,
        });
      }
    });

    // 獲取編輯歷史
    socket.on("get_edit_history", (tripId: number, callback: (history: EditEvent[]) => void) => {
      const history = editHistory.filter((e) => e.tripId === tripId);
      callback(history);
    });

    // 獲取當前編輯用戶
    socket.on("get_editing_users", (tripId: number, callback: (users: EditingUser[]) => void) => {
      const tripEditingUsers = Array.from(editingUsers.values()).filter(
        (u) => u.tripId === tripId
      );
      callback(tripEditingUsers);
    });

    // 斷開連接
    socket.on("disconnect", () => {
      const user = editingUsers.get(socket.id);
      if (user) {
        const roomName = `trip_${user.tripId}`;
        socket.to(roomName).emit("user_left", {
          userId: user.userId,
          timestamp: new Date(),
        });
        editingUsers.delete(socket.id);
      }

      console.log(`[WebSocket] User ${socket.data.user?.id} disconnected: ${socket.id}`);
    });

    // 錯誤處理
    socket.on("error", (error: Error) => {
      console.error(`[WebSocket] Error from ${socket.id}:`, error);
    });
  });

  return io;
}

// 定期清理不活躍的用戶
setInterval(() => {
  const now = new Date();
  const timeout = 5 * 60 * 1000; // 5 分鐘

  editingUsers.forEach((user, socketId) => {
    if (now.getTime() - user.lastActive.getTime() > timeout) {
      editingUsers.delete(socketId);
      console.log(`[WebSocket] Removed inactive user: ${user.userId}`);
    }
  });
}, 60 * 1000); // 每分鐘檢查一次
