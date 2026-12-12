import mongoose from "mongoose";

const dailyPayrollEntrySchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    site: {
      type: String,
      trim: true,
      default: "",
    },
    overtimeHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    overtimeRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    overtimeAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    otherDeduction: {
      type: Number,
      default: 0,
      min: 0,
    },
    deductionReason: {
      type: String,
      trim: true,
      default: "",
    },
    approvalStatus: {
      type: String,
      enum: ["Approved"],
      default: "Approved",
    },
  },
  { timestamps: true }
);

// One editable daily entry per employee per date.
dailyPayrollEntrySchema.index(
  { employee: 1, date: 1 },
  { unique: true }
);

export default mongoose.model(
  "DailyPayrollEntry",
  dailyPayrollEntrySchema
);