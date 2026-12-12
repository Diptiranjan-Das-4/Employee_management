
import mongoose from "mongoose";

// --------------------------------------------------
// HOLIDAY SCHEMA
// --------------------------------------------------

const holidaySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    date: {
      type: String,
      required: true,
    },

    isPaid: {
      type: Boolean,
      default: true,
    },

    enabled: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

// --------------------------------------------------
// LEAVE POLICY SCHEMA
// --------------------------------------------------

const leavePolicySchema = new mongoose.Schema(
  {
    leaveType: {
      type: String,
      required: true,
      trim: true,
    },

    annualDays: {
      type: Number,
      default: 0,
      min: 0,
    },

    isPaid: {
      type: Boolean,
      default: true,
    },

    enabled: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

// --------------------------------------------------
// PAYROLL SETTINGS SCHEMA
// --------------------------------------------------

const payrollSettingsSchema = new mongoose.Schema(
  {
    // Company settings identifier
    key: {
      type: String,
      default: "default",
      unique: true,
    },

    // ----------------------------------------------
    // SALARY CONFIGURATION
    // ----------------------------------------------

    salaryDivisor: {
      type: Number,
      default: 26,
      min: 1,
    },

    basicSalaryPercentage: {
      type: Number,
      default: 50,
      min: 0,
      max: 100,
    },

    hraPercentage: {
      type: Number,
      default: 40,
      min: 0,
      max: 100,
    },

    standardHoursPerDay: {
      type: Number,
      default: 8,
      min: 1,
    },

    // ----------------------------------------------
    // OVERTIME AND HOLIDAY PAYMENT
    // ----------------------------------------------

    overtimeMultiplier: {
      type: Number,
      default: 2,
      min: 0,
    },

    holidayWorkMultiplier: {
      type: Number,
      default: 1,
      min: 0,
    },

    weeklyOffWorkMultiplier: {
      type: Number,
      default: 1,
      min: 0,
    },

    // ----------------------------------------------
    // WEEKLY OFF CONFIGURATION
    // Sunday = 0, Monday = 1 ... Saturday = 6
    // ----------------------------------------------

    weeklyOffDays: {
      type: [Number],
      default: [0],

      validate: {
        validator: (days) =>
          days.every(
            (day) =>
              Number.isInteger(day) &&
              day >= 0 &&
              day <= 6
          ),

        message:
          "Weekly off days must be between 0 and 6.",
      },
    },

    // ----------------------------------------------
    // COMPANY HOLIDAY CALENDAR
    // ----------------------------------------------

    holidays: {
      type: [holidaySchema],
      default: [],
    },

    // ----------------------------------------------
    // LEAVE ENTITLEMENTS
    // ----------------------------------------------

    leavePolicies: {
      type: [leavePolicySchema],

      default: [
        {
          leaveType: "Casual",
          annualDays: 7,
          isPaid: true,
          enabled: true,
        },
        {
          leaveType: "Sick",
          annualDays: 7,
          isPaid: true,
          enabled: true,
        },
        {
          leaveType: "Earned",
          annualDays: 15,
          isPaid: true,
          enabled: true,
        },
        {
          leaveType: "Privilege",
          annualDays: 0,
          isPaid: true,
          enabled: true,
        },
        {
          leaveType: "Unpaid",
          annualDays: 0,
          isPaid: false,
          enabled: true,
        },
        {
          leaveType: "Other",
          annualDays: 0,
          isPaid: false,
          enabled: true,
        },
      ],
    },

    // ----------------------------------------------
    // EMPLOYEE PROVIDENT FUND (PF)
    // ----------------------------------------------

    pfEnabled: {
      type: Boolean,
      default: true,
    },

    pfRate: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },

    pfEmployerRate: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },

    pfWageCap: {
      type: Number,
      default: 15000,
      min: 0,
    },

    pfApplyWageCap: {
      type: Boolean,
      default: true,
    },

    // ----------------------------------------------
    // EMPLOYEE STATE INSURANCE (ESI)
    // ----------------------------------------------

    esiEnabled: {
      type: Boolean,
      default: false,
    },

    esiEmployeeRate: {
      type: Number,
      default: 0.75,
      min: 0,
      max: 100,
    },

    esiEmployerRate: {
      type: Number,
      default: 3.25,
      min: 0,
      max: 100,
    },

    esiWageLimit: {
      type: Number,
      default: 21000,
      min: 0,
    },

    // ----------------------------------------------
    // OTHER STATUTORY DEDUCTIONS
    // ----------------------------------------------

    professionalTax: {
      type: Number,
      default: 0,
      min: 0,
    },

    tds: {
      type: Number,
      default: 0,
      min: 0,
    },
  },

  {
    timestamps: true,
  }
);

// --------------------------------------------------
// EXPORT MODEL
// --------------------------------------------------

const PayrollSettings = mongoose.model(
  "PayrollSettings",
  payrollSettingsSchema
);

export default PayrollSettings;
