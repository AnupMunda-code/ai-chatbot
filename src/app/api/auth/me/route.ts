import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { User } from "@/models/User";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(req: Request) {
  const payload = getUserFromRequest(req);
  if (!payload) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    await connectToDatabase();
    const user = await User.findById(payload.userId).lean();
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      user: { id: String(user._id), name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("GET /api/auth/me failed:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
