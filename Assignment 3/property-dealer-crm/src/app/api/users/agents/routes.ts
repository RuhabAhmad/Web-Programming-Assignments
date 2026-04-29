import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { verifyAuth } from "@/middleware/authMiddleware";

export async function GET() {
  try {
    await connectDB();

    // Only admin can view agents
    const auth = await verifyAuth("admin");

    if (!auth.authorized) {
      return NextResponse.json(
        {
          success: false,
          message: "Only admin can access agents list",
        },
        { status: 403 }
      );
    }

    const agents = await User.find({
      role: "agent",
    }).select("-password");

    return NextResponse.json({
      success: true,
      agents,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch agents",
      },
      { status: 500 }
    );
  }
}