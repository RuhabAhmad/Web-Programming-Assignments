import { NextResponse } from "next/server";
import { verifyAuth } from "@/middleware/authMiddleware";

export async function GET() {
  const auth = await verifyAuth();

  if (!auth.authorized) {
    return NextResponse.json(
      {
        success: false,
        message: auth.message,
      },
      { status: 401 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Protected route accessed",
    user: auth.user,
  });
}