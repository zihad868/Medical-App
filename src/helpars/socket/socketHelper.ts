import prisma from "../../shared/prisma";
import { getConnectedUsers } from "./socketHandler";

export const sendResponseToUser = async (senderId: string, question: string, answer: string) => {
  const senderPresence = getConnectedUsers().get(senderId);
  
  if (senderPresence && senderPresence.ws) {
    senderPresence.ws.send(
      JSON.stringify({
        type: "messageResponse",
        question,
        answer,
        createdAt: new Date().toISOString(),
      })
    );
    
    console.log(`✅ Socket notification sent to user ${senderId}: messageResponse`);
  } else {
    console.log(`⚠️ User ${senderId} is offline. Message saved to database.`);
  }
};