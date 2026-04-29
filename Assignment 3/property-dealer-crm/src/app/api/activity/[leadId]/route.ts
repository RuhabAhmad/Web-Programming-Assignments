import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import ActivityLog from "@/models/ActivityLog";
import { verifyAuth } from "@/middleware/authMiddleware";

export async function GET(
  req: Request,
  { params }: { params: { leadId: string } }
) {
  try {
    await connectDB();

    const auth = await verifyAuth();

    if (!auth.authorized) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }

    const activities = await ActivityLog.find({
      leadId: params.leadId,
    })
      .populate("performedBy", "name email role")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      activities,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch activity logs",
      },
      { status: 500 }
    );
  }
}