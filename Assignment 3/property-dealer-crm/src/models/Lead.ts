import mongoose, { Schema, models, model } from "mongoose";

const leadSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
      required: true,
    },

    propertyInterest: {
      type: String,
      required: true,
    },

    budget: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: [
        "New",
        "Contacted",
        "Assigned",
        "In Progress",
        "Closed",
        "Lost",
      ],
      default: "New",
    },

    notes: {
      type: String,
      default: "",
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    score: {
      type: String,
      enum: ["High", "Medium", "Low"],
      default: "Low",
    },

    followUpDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Lead = models.Lead || model("Lead", leadSchema);

export default Lead;