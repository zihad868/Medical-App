import { sendStreamChunkToUser, sendStreamEndToUser, sendStreamStartToUser } from "../../../helpars/socket/socketHelper";
import prisma from "../../../shared/prisma";
import openai from "../../../shared/openai";

const createChat = async (userId: string, question: string) => {
  try {
    // 0️⃣ Send stream start signal
    sendStreamStartToUser(userId, question);

    // 1️⃣ Call OpenAI with streaming enabled
    const stream = await openai.chat.completions.create({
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
      stream: true, // Enable streaming
    });

    let fullAnswer = "";

    // 2️⃣ Process the stream and send chunks in real-time
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      
      if (content) {
        fullAnswer += content;
        
        // Send this chunk to the user immediately via socket
        sendStreamChunkToUser(userId, content);
      }
    }

    // Fallback if no response was generated
    if (!fullAnswer) {
      fullAnswer = "Sorry, I couldn't generate a response.";
    }

    // 3️⃣ Save complete answer to database
    const chatMessage = await prisma.chat.create({
      data: {
        userId,
        question,
        answer: fullAnswer,
      },
    });

    // 4️⃣ Send stream end signal with complete message data
    sendStreamEndToUser(userId, chatMessage.id, chatMessage.createdAt.toISOString());

    // 5️⃣ Return response
    return {
      type: "messageResponse",
      question: chatMessage.question,
      answer: chatMessage.answer,
      createdAt: chatMessage.createdAt.toISOString(),
    };
  } catch (error: any) {
    console.error("❌ Error in createChat:", error);
    
    // Send error to user via socket
    const errorMessage = "Sorry, an error occurred while processing your request.";
    sendStreamEndToUser(userId, null, new Date().toISOString(), errorMessage);
    
    throw error;
  }
};

export const chatService = {
  createChat,
};
