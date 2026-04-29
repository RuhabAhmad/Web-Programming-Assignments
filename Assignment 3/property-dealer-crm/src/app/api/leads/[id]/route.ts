import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import ActivityLog from "@/models/ActivityLog";
import { verifyAuth } from "@/middleware/authMiddleware";


// UPDATE LEAD
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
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

    const body = await req.json();

    const updatedLead = await Lead.findByIdAndUpdate(
      params.id,
      body,
      {
        new: true,
      }
    );

    if (!updatedLead) {
      return NextResponse.json(
        {
          success: false,
          message: "Lead not found",
        },
        { status: 404 }
      );
    }

    await ActivityLog.create({
        leadId: updatedLead._id,
        action: "Lead Updated",
        performedBy: auth.user.id,
        description: `Status updated to ${updatedLead.status}`,
    });

    return NextResponse.json({
      success: true,
      message: "Lead updated successfully",
      lead: updatedLead,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to update lead",
      },
      { status: 500 }
    );
  }
}


// DELETE LEAD (Admin only)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();

    const auth = await verifyAuth("admin");

    if (!auth.authorized) {
      return NextResponse.json(
        {
          success: false,
          message: "Only admin can delete leads",
        },
        { status: 403 }
      );
    }

    const deletedLead = await Lead.findByIdAndDelete(
      params.id
    );

    if (!deletedLead) {
      return NextResponse.json(
        {
          success: false,
          message: "Lead not found",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Lead deleted successfully",
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete lead",
      },
      { status: 500 }
    );
  }
}