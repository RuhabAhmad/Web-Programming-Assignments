import { NextResponse } from "next/server";
import { verifyAuth } from "@/middleware/authMiddleware";

export async function GET() {
  const auth = await verifyAuth("admin");

  if (!auth.authorized) {
    return NextResponse.json(
      {
        success: false,
        message: auth.message,
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Welcome Admin",
    user: auth.user,
  });
}