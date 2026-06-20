import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { getUserFromRequest } from "@/lib/auth";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import {
  gemini,
  CHAT_MODEL,
  CHAT_MAX_TOKENS,
  SYSTEM_PROMPT,
} from "@/lib/gemini";

// Mongoose and the GenAI SDK need the Node.js runtime (not Edge).
export const runtime = "nodejs";

function sse(data: unknown): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(req: Request) {
  const payload = getUserFromRequest(req);
  if (!payload) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const conversationId =
    typeof body?.conversationId === "string" ? body.conversationId : "";
  const userMessage = typeof body?.message === "string" ? body.message.trim() : "";

  if (!conversationId || !mongoose.isValidObjectId(conversationId)) {
    return Response.json({ error: "A valid conversationId is required." }, { status: 400 });
  }
  if (!userMessage) {
    return Response.json({ error: "message is required." }, { status: 400 });
  }

  await connectToDatabase();

  const conversation = await Conversation.findOne({
    _id: conversationId,
    userId: payload.userId,
  });
  if (!conversation) {
    return Response.json({ error: "Conversation not found." }, { status: 404 });
  }

  // Persist the user's message, then build the full history for the model.
  await Message.create({ conversationId, role: "user", content: userMessage });

  // Auto-title the conversation from its first user message.
  if (conversation.title === "New conversation") {
    conversation.title = userMessage.slice(0, 60);
  }
  conversation.set("updatedAt", new Date());
  await conversation.save();

  const history = await Message.find({ conversationId }).sort({ createdAt: 1 }).lean();
  // Gemini uses role "model" for the assistant; "user" stays the same.
  const contents = history.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let assistantText = "";
      try {
        const modelStream = await gemini.models.generateContentStream({
          model: CHAT_MODEL,
          contents,
          config: {
            systemInstruction: SYSTEM_PROMPT,
            maxOutputTokens: CHAT_MAX_TOKENS,
          },
        });

        for await (const chunk of modelStream) {
          const text = chunk.text;
          if (text) {
            assistantText += text;
            controller.enqueue(encoder.encode(sse({ type: "delta", text })));
          }
        }

        // Persist the assistant's full reply.
        const saved = await Message.create({
          conversationId,
          role: "assistant",
          content: assistantText,
        });
        await Conversation.updateOne({ _id: conversationId }, { updatedAt: new Date() });

        controller.enqueue(
          encoder.encode(sse({ type: "done", messageId: saved.id, conversationId })),
        );
      } catch (err) {
        console.error("POST /api/chat streaming failed:", err);
        const message =
          err instanceof Error
            ? `Gemini error: ${err.message}`
            : "The assistant failed to respond. Please try again.";
        controller.enqueue(encoder.encode(sse({ type: "error", error: message })));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
