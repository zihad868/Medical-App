import { sendResponseToUser } from "../../../helpars/socket/socketHelper";
import prisma from "../../../shared/prisma";

const createChat = async (userId: string, question: string) => {
  // Save message to database
  const chatMessage = await prisma.chat.create({
    data: {
      userId: userId,
      question: question,
      answer: "This is a placeholder response. Implement your chat logic here.",
    },
  });
    

    sendResponseToUser(userId, chatMessage.question, "chat ans");

  // Return the chat message data
  return {
    type: "messageResponse",
    question: chatMessage.question,
    answer: chatMessage.answer,
    createdAt: chatMessage.createdAt.toISOString(),
  };
};

export const chatService = {
  createChat,
};