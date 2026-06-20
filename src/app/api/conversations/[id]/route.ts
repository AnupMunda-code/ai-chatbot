import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import { Conversation } from "@/models/Conversation";
import { Message } from "@/models/Message";
import { getUserFromRequest } from "@/lib/auth";

type RouteContext = { params: Promise<{ id: string }> };

/** Get a conversation's messages (ordered oldest -> newest). */
export async function GET(req: Request, { params }: RouteContext) {
  const payload = getUserFromRequest(req);
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid conversation id." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const conversation = await Conversation.findOne({
      _id: id,
      userId: payload.userId,
    }).lean();

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    const messages = await Message.find({ conversationId: id })
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({
      conversation: {
        id: String(conversation._id),
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      },
      messages: messages.map((m) => ({
        id: String(m._id),
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/conversations/[id] failed:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

/** Delete a conversation and all of its messages. */
export async function DELETE(req: Request, { params }: RouteContext) {
  const payload = getUserFromRequest(req);
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid conversation id." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const conversation = await Conversation.findOneAndDelete({
      _id: id,
      userId: payload.userId,
    });

    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    await Message.deleteMany({ conversationId: id });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/conversations/[id] failed:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
