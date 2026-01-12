// src/socket/chatSocket.ts
import WebSocket, { WebSocketServer } from "ws";
import prisma from "../../shared/prisma";
import { socketAuth } from "./socketAuth";


// --- In-memory storage for connected users ---
interface Presence {
  ws: WebSocket;
  status: "active" | "inactive";
  lastSeen: Date | null;
}

const connectedUsers = new Map<string, Presence>();

// --- Initialize WebSocket ---
export function initializeWebSocket(server: any) {
  const wss = new WebSocketServer({ server, path: "/ws/" });
  console.log("✅ WebSocket server running");

  wss.on("connection", async (ws: WebSocket, req) => {
    try {
      // 🔑 Expect plain token in headers

      console.log("🔍 WS DEBUG");

      console.log("authorization =", req.headers["authorization"]);

      console.log("url =", req.url);

      console.log(
        "sec-websocket-protocol =",
        req.headers["sec-websocket-protocol"]
      );

      console.log("cookie =", req.headers["cookie"]);

      const token = req.headers["authorization"] as string;

      if (!token) {
        ws.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
        ws.close();
        return;
      }

      // Authenticate user
      const verifiedUser = await socketAuth(token);
      const userId = verifiedUser.id;

      // Save connection
      connectedUsers.set(userId, { ws, status: "active", lastSeen: null });
      console.log(`🟢 User ${userId} connected via WebSocket`);

      ws.send(
        JSON.stringify({
          type: "connected",
          message: `User ${userId} authenticated & connected`,
        })
      );

      // ---------------- HANDLE INCOMING MESSAGES ----------------
      ws.on("message", async (msg) => {
        try {
          const data = JSON.parse(msg.toString());
          // console.log("📩 Incoming:", data);

          // ---------------- SEND MESSAGE ----------------
          if (data.type === "sendMessage") {
            const { question } = data;

            console.log(question, userId);

            const chatResponse = await ChatService.processUserMessage(
              userId,
              question
            );

            console.log(chatResponse);

            // Send back to sender
            ws.send(
              JSON.stringify({
                question,
                answer: chatResponse,
                createdAt: new Date().toISOString(),
              })
            );
          }

          // ---------------- LOAD PREVIOUS MESSAGES ----------------
          if (data.type === "loadMessages") {
            const { page = 1, limit = 20 } = data;
            const skip = (page - 1) * limit;

            const [messages, totalCount] = await Promise.all([
              prisma.chat.findMany({
                where: {
                  userId: userId,
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
              }),
              prisma.chat.count({
                where: {
                  userId: userId,
                },
              }),
            ]);

            ws.send(
              JSON.stringify({
                type: "loadMessages",
                page,
                limit,
                totalCount,
                totalPages: Math.ceil(totalCount / limit),
                messages: messages.reverse(), // chronological order
              })
            );
          }

          // ---------------- MANUAL DISCONNECT ----------------
          if (data.type === "disconnect") {
            const presence = connectedUsers.get(userId);
            if (presence) {
              presence.ws.close();
            }
          }
        } catch (error) {
          console.error("❌ Error:", error);
          ws.send(JSON.stringify({ type: "error", message: "Invalid data" }));
        }
      });

      // ---------------- HANDLE SOCKET CLOSE ----------------
      ws.on("close", () => {
        const presence = connectedUsers.get(userId);
        if (presence) {
          connectedUsers.delete(userId);
          presence.lastSeen = new Date();
          console.log(
            `🔴 User ${userId} disconnected. Last seen: ${presence.lastSeen}`
          );
        }
      });
    } catch (err: any) {
      console.error("❌ WS Auth Error:", err.message);
      ws.send(JSON.stringify({ type: "error", message: "Unauthorized" }));
      ws.close();
    }
  });
}
