import mongoose from "mongoose";

const payrollSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },

    month: {
      type: String,
      required: true,
      match: /^\d{4}-(0[1-9]|1[0-2])$/,
    },

    employeeDetails: {
      employeeId: { type: String, default: "" },
      name: { type: String, default: "" },
      department: { type: String, default: "" },
      designation: { type: String, default: "" },
      email: { type: String, default: "" },
      phone: { type: String, default: "" },
    },

    bankDetails: {
      bankName: { type: String, default: "" },
      accountHolder: { type: String, default: "" },
      accountNumber: { type: String, default: "" },
      ifsc: { type: String, default: "" },
      branch: { type: String, default: "" },
    },

    salaryMethod: { type: String, default: "" },
    monthlySalary: { type: Number, required: true, min: 0 },
    workingDaysDivisor: { type: Number, default: 26, min: 1 },

    presentDays: { type: Number, default: 0, min: 0 },
    absentDays: { type: Number, default: 0, min: 0 },
    paidLeaveDays: { type: Number, default: 0, min: 0 },
    unpaidLeaveDays: { type: Number, default: 0, min: 0 },
    paidHolidayDays: { type: Number, default: 0, min: 0 },
    weeklyOffDays: { type: Number, default: 0, min: 0 },
    holidayWorkedDays: { type: Number, default: 0, min: 0 },
    weeklyOffWorkedDays: { type: Number, default: 0, min: 0 },
    overtimeHours: { type: Number, default: 0, min: 0 },

    basicSalary: { type: Number, default: 0, min: 0 },
    hra: { type: Number, default: 0, min: 0 },
    otherAllowances: { type: Number, default: 0, min: 0 },

    salaryDeduction: { type: Number, default: 0, min: 0 },
    overtimeAmount: { type: Number, default: 0, min: 0 },
    holidayWorkAmount: { type: Number, default: 0, min: 0 },
    weeklyOffWorkAmount: { type: Number, default: 0, min: 0 },

    grossSalary: { type: Number, default: 0, min: 0 },

    pf: { type: Number, default: 0, min: 0 },
    esi: { type: Number, default: 0, min: 0 },
    professionalTax: { type: Number, default: 0, min: 0 },
    tds: { type: Number, default: 0, min: 0 },
    otherDeductions: { type: Number, default: 0, min: 0 },
    totalDeductions: { type: Number, default: 0, min: 0 },
    netSalary: { type: Number, default: 0, min: 0 },

    employerPF: { type: Number, default: 0, min: 0 },
    employerESI: { type: Number, default: 0, min: 0 },

    // Preserve the rules used when this payroll was generated.
    settingsSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    paymentDate: { type: Date, default: null },
    paymentReference: { type: String, default: "", trim: true },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending",
    },

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

payrollSchema.index(
  { employee: 1, month: 1 },
  { unique: true }
);

export default mongoose.model("Payroll", payrollSchema);