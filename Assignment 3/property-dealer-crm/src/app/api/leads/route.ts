import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Lead from "@/models/Lead";
import ActivityLog from "@/models/ActivityLog";
import { verifyAuth } from "@/middleware/authMiddleware";
import { calculateLeadScore } from "@/lib/scoring";


// CREATE LEAD
export async function POST(req: NextRequest) {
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

    const {
      name,
      email,
      phone,
      propertyInterest,
      budget,
      notes,
      followUpDate,
    } = body;

    if (
      !name ||
      !email ||
      !phone ||
      !propertyInterest ||
      !budget
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "All required fields must be filled",
        },
        { status: 400 }
      );
    }

    // Auto scoring
    const score = calculateLeadScore(Number(budget));

    const newLead = await Lead.create({
      name,
      email,
      phone,
      propertyInterest,
      budget,
      notes,
      followUpDate,
      score,
      status: "New",
    });

    // Activity log
    await ActivityLog.create({
      leadId: newLead._id,
      action: "Lead Created",
      performedBy: auth.user.id,
      description: `Lead created with ${score} priority`,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Lead created successfully",
        lead: newLead,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create lead",
      },
      { status: 500 }
    );
  }
}


// GET LEADS
export async function GET() {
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

    let leads;

    // Admin sees all leads
    if (auth.user.role === "admin") {
      leads = await Lead.find()
        .populate("assignedTo", "name email role")
        .sort({ createdAt: -1 });
    }

    // Agent sees assigned leads only
    else {
      leads = await Lead.find({
        assignedTo: auth.user.id,
      })
        .populate("assignedTo", "name email role")
        .sort({ createdAt: -1 });
    }

    return NextResponse.json({
      success: true,
      leads,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch leads",
      },
      { status: 500 }
    );
  }
}