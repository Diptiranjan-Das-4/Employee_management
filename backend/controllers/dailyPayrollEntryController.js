import mongoose from "mongoose";
import Employee from "../models/Employee.js";
import DailyPayrollEntry from "../models/DailyPayrollEntry.js";
import Payroll from "../models/Payroll.js";

const isValidDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date || "") &&
  !Number.isNaN(new Date(`${date}T00:00:00.000Z`).getTime());

const getMonthRange = (month) => ({
  startDate: `${month}-01`,
  endDate: `${month}-${String(
    new Date(
      Number(month.slice(0, 4)),
      Number(month.slice(5, 7)),
      0
    ).getDate()
  ).padStart(2, "0")}`,
});

const validateAmounts = (body) => {
  const overtimeHours = Number(body.overtimeHours || 0);
  const overtimeRate = Number(body.overtimeRate || 0);
  const otherDeduction = Number(body.otherDeduction || 0);

  if (
    !Number.isFinite(overtimeHours) ||
    overtimeHours < 0 ||
    !Number.isFinite(overtimeRate) ||
    overtimeRate < 0 ||
    !Number.isFinite(otherDeduction) ||
    otherDeduction < 0
  ) {
    return null;
  }

  return {
    overtimeHours,
    overtimeRate,
    overtimeAmount:
      Math.round(overtimeHours * overtimeRate * 100) / 100,
    otherDeduction,
  };
};

// GET /api/daily-payroll-entries?month=YYYY-MM
export const getDailyPayrollEntries = async (req, res) => {
  try {
    const { month } = req.query;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) {
      return res.status(400).json({
        message: "Please provide a valid month in YYYY-MM format.",
      });
    }

    const { startDate, endDate } = getMonthRange(month);

    const entries = await DailyPayrollEntry.find({
      date: { $gte: startDate, $lte: endDate },
    })
      .populate("employee", "name employeeId department designation")
      .sort({ date: -1, createdAt: -1 });

    res.json({
      success: true,
      count: entries.length,
      entries,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load daily payroll entries.",
      error: error.message,
    });
  }
};

// POST /api/daily-payroll-entries
export const saveDailyPayrollEntry = async (req, res) => {
  try {
    const {
      employeeId,
      date,
      site = "",
      deductionReason = "",
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({
        message: "Please select a valid employee.",
      });
    }

    if (!isValidDate(date)) {
      return res.status(400).json({
        message: "Please provide a valid date in YYYY-MM-DD format.",
      });
    }

    const amounts = validateAmounts(req.body);

    if (!amounts) {
      return res.status(400).json({
        message: "Overtime and deduction values must be zero or greater.",
      });
    }

    const employee = await Employee.findOne({
      _id: employeeId,
      status: "Active",
    });

    if (!employee) {
      return res.status(404).json({
        message: "Active employee not found.",
      });
    }

    const month = date.slice(0, 7);

    const existingPayroll = await Payroll.findOne({
      employee: employeeId,
      month,
      paymentStatus: "Paid",
    });

    if (existingPayroll) {
      return res.status(409).json({
        message:
          "This employee's payroll is already paid. Daily entries cannot be changed for this month.",
      });
    }

    const entry = await DailyPayrollEntry.findOneAndUpdate(
      { employee: employeeId, date },
      {
        $set: {
          ...amounts,
          site,
          deductionReason,
          approvalStatus: "Approved",
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    ).populate("employee", "name employeeId department designation");

    res.status(200).json({
      success: true,
      message: "Daily overtime and deduction saved successfully.",
      entry,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to save daily payroll entry.",
      error: error.message,
    });
  }
};

// PUT /api/daily-payroll-entries/:id
export const updateDailyPayrollEntry = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid entry ID.",
      });
    }

    const entry = await DailyPayrollEntry.findById(id);

    if (!entry) {
      return res.status(404).json({
        message: "Daily payroll entry not found.",
      });
    }

    const month = entry.date.slice(0, 7);

    const paidPayroll = await Payroll.findOne({
      employee: entry.employee,
      month,
      paymentStatus: "Paid",
    });

    if (paidPayroll) {
      return res.status(409).json({
        message: "Paid payroll entries cannot be modified.",
      });
    }

    const amounts = validateAmounts(req.body);

    if (!amounts) {
      return res.status(400).json({
        message: "Invalid overtime or deduction amount.",
      });
    }

    entry.overtimeHours = amounts.overtimeHours;
    entry.overtimeRate = amounts.overtimeRate;
    entry.overtimeAmount = amounts.overtimeAmount;
    entry.otherDeduction = amounts.otherDeduction;
    entry.site = req.body.site ?? entry.site;
    entry.deductionReason =
      req.body.deductionReason ?? entry.deductionReason;
    entry.approvalStatus = "Approved";

    await entry.save();

    await entry.populate(
      "employee",
      "name employeeId department designation"
    );

    res.json({
      success: true,
      message: "Daily payroll entry updated successfully.",
      entry,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update daily payroll entry.",
      error: error.message,
    });
  }
};

// DELETE /api/daily-payroll-entries/:id
export const deleteDailyPayrollEntry = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid entry ID.",
      });
    }

    const entry = await DailyPayrollEntry.findById(id);

    if (!entry) {
      return res.status(404).json({
        message: "Daily payroll entry not found.",
      });
    }

    const month = entry.date.slice(0, 7);

    const paidPayroll = await Payroll.findOne({
      employee: entry.employee,
      month,
      paymentStatus: "Paid",
    });

    if (paidPayroll) {
      return res.status(409).json({
        message: "Paid payroll entries cannot be deleted.",
      });
    }

    await entry.deleteOne();

    res.json({
      success: true,
      message: "Daily payroll entry deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete daily payroll entry.",
      error: error.message,
    });
  }
};