import { sendResponseToUser } from "../../../helpars/socket/socketHelper";
import prisma from "../../../shared/prisma";
import openai from "../../../shared/openai";

const createChat = async (userId: string, question: string) => {
  // 1️⃣ Call OpenAI
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini", // fast & cheap
    messages: [
      {
        role: "system",
        content: "You are a helpful medical assistant.",
      },
      {
        role: "user",
        content: question,
      },
    ],
  });

  const answer =
    completion.choices[0]?.message?.content ||
    "Sorry, I couldn't generate a response.";

  // 2️⃣ Save to database
  const chatMessage = await prisma.chat.create({
    data: {
      userId,
      question,
      answer,
    },
  });

  // 3️⃣ Send response via socket
  sendResponseToUser(userId, question, answer);

  // 4️⃣ Return response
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
