import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import User from "@/models/User";
import ActivityLog from "@/models/ActivityLog";
import { verifyAuth } from "@/middleware/authMiddleware";

export async function PUT(req: NextRequest) {
  try {
    await connectDB();

    // Only admin can assign leads
    const auth = await verifyAuth("admin");

    if (!auth.authorized) {
      return NextResponse.json(
        {
          success: false,
          message: "Only admin can assign leads",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { leadId, agentId } = body;

    if (!leadId || !agentId) {
      return NextResponse.json(
        {
          success: false,
          message: "Lead ID and Agent ID are required",
        },
        { status: 400 }
      );
    }

    // Check agent exists
    const agent = await User.findOne({
      _id: agentId,
      role: "agent",
    });

    if (!agent) {
      return NextResponse.json(
        {
          success: false,
          message: "Agent not found",
        },
        { status: 404 }
      );
    }

    // Update lead assignment
    const updatedLead = await Lead.findByIdAndUpdate(
      leadId,
      {
        assignedTo: agentId,
        status: "Assigned",
      },
      {
        new: true,
      }
    ).populate("assignedTo", "name email role");

    if (!updatedLead) {
      return NextResponse.json(
        {
          success: false,
          message: "Lead not found",
        },
        { status: 404 }
      );
    }

    // Activity log
    await ActivityLog.create({
      leadId: updatedLead._id,
      action: "Lead Assigned",
      performedBy: auth.user.id,
      description: `Lead assigned to ${agent.name}`,
    });

    return NextResponse.json({
      success: true,
      message: "Lead assigned successfully",
      lead: updatedLead,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to assign lead",
      },
      { status: 500 }
    );
  }
}