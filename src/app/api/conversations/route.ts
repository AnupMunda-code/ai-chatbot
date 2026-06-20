import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Conversation } from "@/models/Conversation";
import { getUserFromRequest } from "@/lib/auth";

/** List the current user's conversations, newest first. */
export async function GET(req: Request) {
  const payload = getUserFromRequest(req);
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const conversations = await Conversation.find({ userId: payload.userId })
      .sort({ updatedAt: -1 })
      .lean();

    return NextResponse.json({
      conversations: conversations.map((c) => ({
        id: String(c._id),
        title: c.title,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
    });
  } catch (err) {
    console.error("GET /api/conversations failed:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

/** Create a new (empty) conversation. */
export async function POST(req: Request) {
  const payload = getUserFromRequest(req);
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim()
        : "New conversation";

    await connectToDatabase();
    const conversation = await Conversation.create({ userId: payload.userId, title });

    return NextResponse.json(
      {
        conversation: {
          id: conversation.id,
          title: conversation.title,
          createdAt: conversation.createdAt,
          updatedAt: conversation.updatedAt,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/conversations failed:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
