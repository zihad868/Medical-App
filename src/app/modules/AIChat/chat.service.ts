import prisma from "../../../shared/prisma";
import WebSocket, { WebSocketServer } from "ws";

const createChat = async (userId: string, question: string) => {
                // Save message to database
            const chatMessage = await prisma.chat.create({
              data: {
                userId: userId,
                question: question,
                answer: "This is a placeholder response. Implement your chat logic here.",
              },
            });

            console.log("✅ Chat Message saved:", chatMessage.id);

            // Send back to sender
            ws.send(
              JSON.stringify({
                type: "messageResponse",
                question: chatMessage.question,
                answer: chatMessage.answer,
                createdAt: chatMessage.createdAt.toISOString(),
              })
            );
}


export const chatService = {
    createChat
}