
import Employee from "../models/Employee.js";
import Attendance from "../models/Attendance.js";
import Leave from "../models/Leave.js";
import Payroll from "../models/Payroll.js";
import PayrollSettings from "../models/PayrollSettings.js";
import DailyPayrollEntry from "../models/DailyPayrollEntry.js";

const roundMoney = (value) =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

const isValidMonth = (month) =>
  /^\d{4}-(0[1-9]|1[0-2])$/.test(month || "");

const getSettings = async () => {
  let settings = await PayrollSettings.findOne({ key: "default" });

  if (!settings) {
    settings = await PayrollSettings.create({ key: "default" });
  }

  return settings;
};

const getMonthDates = (month) => {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();

  return {
    startDate: `${month}-01`,
    endDate: `${month}-${String(lastDay).padStart(2, "0")}`,
    lastDay,
  };
};

const getAttendanceStatus = (status) =>
  String(status || "").trim().toLowerCase();

const isValidNonNegativeNumber = (value) =>
  Number.isFinite(Number(value)) && Number(value) >= 0;

// GET PAYROLL SETTINGS
export const getPayrollSettings = async (req, res) => {
  try {
    const settings = await getSettings();

    return res.json({
      success: true,
      settings,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch payroll settings.",
      error: error.message,
    });
  }
};

// UPDATE PAYROLL SETTINGS
export const updatePayrollSettings = async (req, res) => {
  try {
    const allowedFields = [
      "salaryDivisor",
      "basicSalaryPercentage",
      "hraPercentage",
      "standardHoursPerDay",
      "overtimeMultiplier",
      "holidayWorkMultiplier",
      "weeklyOffWorkMultiplier",
      "weeklyOffDays",
      "holidays",
      "leavePolicies",
      "pfEnabled",
      "pfRate",
      "pfEmployerRate",
      "pfWageCap",
      "pfApplyWageCap",
      "esiEnabled",
      "esiEmployeeRate",
      "esiEmployerRate",
      "esiWageLimit",
      "professionalTax",
      "tds",
    ];

    const update = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        update[field] = req.body[field];
      }
    }

    const numericFields = [
      "salaryDivisor",
      "basicSalaryPercentage",
      "hraPercentage",
      "standardHoursPerDay",
      "overtimeMultiplier",
      "holidayWorkMultiplier",
      "weeklyOffWorkMultiplier",
      "pfRate",
      "pfEmployerRate",
      "pfWageCap",
      "esiEmployeeRate",
      "esiEmployerRate",
      "esiWageLimit",
      "professionalTax",
      "tds",
    ];

    for (const field of numericFields) {
      if (update[field] !== undefined) {
        const value = Number(update[field]);

        if (!Number.isFinite(value) || value < 0) {
          return res.status(400).json({
            message: `Invalid value for ${field}.`,
          });
        }

        update[field] = value;
      }
    }

    if (
      update.salaryDivisor !== undefined &&
      update.salaryDivisor <= 0
    ) {
      return res.status(400).json({
        message: "Salary divisor must be greater than zero.",
      });
    }

    if (
      update.standardHoursPerDay !== undefined &&
      update.standardHoursPerDay <= 0
    ) {
      return res.status(400).json({
        message: "Standard hours must be greater than zero.",
      });
    }

    const percentageFields = [
      "basicSalaryPercentage",
      "hraPercentage",
      "pfRate",
      "pfEmployerRate",
      "esiEmployeeRate",
      "esiEmployerRate",
    ];

    for (const field of percentageFields) {
      if (update[field] !== undefined && update[field] > 100) {
        return res.status(400).json({
          message: `${field} cannot exceed 100%.`,
        });
      }
    }

    if (update.weeklyOffDays !== undefined) {
      if (
        !Array.isArray(update.weeklyOffDays) ||
        update.weeklyOffDays.some(
          (day) =>
            !Number.isInteger(Number(day)) ||
            Number(day) < 0 ||
            Number(day) > 6
        )
      ) {
        return res.status(400).json({
          message: "Weekly off days must be weekday numbers from 0 to 6.",
        });
      }

      update.weeklyOffDays = [
        ...new Set(update.weeklyOffDays.map(Number)),
      ];
    }

    if (update.holidays !== undefined) {
      if (!Array.isArray(update.holidays)) {
        return res.status(400).json({
          message: "Holidays must be an array.",
        });
      }

      for (const holiday of update.holidays) {
        if (
          !holiday.name?.trim() ||
          !/^\d{4}-\d{2}-\d{2}$/.test(holiday.date || "")
        ) {
          return res.status(400).json({
            message: "Each holiday requires a name and valid date.",
          });
        }
      }
    }

    if (update.leavePolicies !== undefined) {
      if (!Array.isArray(update.leavePolicies)) {
        return res.status(400).json({
          message: "Leave policies must be an array.",
        });
      }

      for (const policy of update.leavePolicies) {
        if (
          !policy.leaveType?.trim() ||
          !Number.isFinite(Number(policy.annualDays)) ||
          Number(policy.annualDays) < 0
        ) {
          return res.status(400).json({
            message:
              "Each leave policy requires a name and valid annual entitlement.",
          });
        }
      }
    }

    const settings = await PayrollSettings.findOneAndUpdate(
      { key: "default" },
      { $set: update },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return res.json({
      success: true,
      message: "Payroll settings updated successfully.",
      settings,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Unable to update payroll settings.",
      error: error.message,
    });
  }
};

// GENERATE MONTHLY PAYROLL
export const generatePayroll = async (req, res) => {
  try {
    const { month, adjustments = [], recalculate = false } = req.body;

    if (!isValidMonth(month)) {
      return res.status(400).json({
        message: "Please provide a valid month in YYYY-MM format.",
      });
    }

    if (!Array.isArray(adjustments)) {
      return res.status(400).json({
        message: "Adjustments must be an array.",
      });
    }

    const existingPayroll = await Payroll.find({ month });

    if (existingPayroll.length > 0) {
      if (!recalculate) {
        return res.status(409).json({
          message:
            "Payroll already exists for this month. Use recalculate to regenerate pending payroll.",
        });
      }

      const paidPayroll = existingPayroll.find(
        (record) => record.paymentStatus === "Paid"
      );

      if (paidPayroll) {
        return res.status(400).json({
          message:
            "This month contains paid payroll records. Paid records cannot be recalculated.",
        });
      }
    }

    const settingsDocument = await getSettings();
    const settings = settingsDocument.toObject();

    const employees = await Employee.find({
      status: "Active",
    });

    if (!employees.length) {
      return res.status(400).json({
        message: "No active employees found.",
      });
    }

    const { startDate, endDate, lastDay } = getMonthDates(month);

    const employeeIds = employees.map((employee) => employee._id);

    const validEmployeeIds = new Set(
      employees.map((employee) => employee._id.toString())
    );

    // EMPLOYEE-SPECIFIC ADJUSTMENTS
    const adjustmentMap = new Map();

    for (const item of adjustments) {
      const employeeId = String(item.employeeId || "");

      if (!validEmployeeIds.has(employeeId)) {
        return res.status(400).json({
          message: `Invalid employee in payroll adjustments: ${employeeId}`,
        });
      }

      if (adjustmentMap.has(employeeId)) {
        return res.status(400).json({
          message: `Duplicate adjustment for employee: ${employeeId}`,
        });
      }

      const overtimeHours = Number(item.overtimeHours ?? 0);
      const otherDeductions = Number(item.otherDeductions ?? 0);
      const tds = Number(item.tds ?? settings.tds ?? 0);

      if (
        !isValidNonNegativeNumber(overtimeHours) ||
        !isValidNonNegativeNumber(otherDeductions) ||
        !isValidNonNegativeNumber(tds)
      ) {
        return res.status(400).json({
          message: "Invalid overtime, TDS or other deduction value.",
        });
      }

      adjustmentMap.set(employeeId, {
        overtimeHours,
        otherDeductions,
        tds,
      });
    }

    // LOAD ATTENDANCE, APPROVED LEAVES AND DAILY PAYROLL ENTRIES
    const [attendanceRecords, leaveRecords, dailyEntries] =
      await Promise.all([
        Attendance.find({
          employee: { $in: employeeIds },
          date: { $gte: startDate, $lte: endDate },
        }),

        Leave.find({
          employee: { $in: employeeIds },
          status: "Approved",
          startDate: { $lte: endDate },
          endDate: { $gte: startDate },
        }),

        DailyPayrollEntry.find({
          employee: { $in: employeeIds },
          date: { $gte: startDate, $lte: endDate },
          approvalStatus: "Approved",
        }),
      ]);

    // ATTENDANCE MAP
    const attendanceMap = new Map();

    for (const record of attendanceRecords) {
      const key = `${record.employee.toString()}_${record.date}`;

      attendanceMap.set(key, getAttendanceStatus(record.status));
    }

    // APPROVED LEAVE MAP
    const leaveMap = new Map();

    for (const leave of leaveRecords) {
      const employeeId = leave.employee.toString();

      if (!leaveMap.has(employeeId)) {
        leaveMap.set(employeeId, new Map());
      }

      const current = new Date(`${leave.startDate}T00:00:00.000Z`);
      const end = new Date(`${leave.endDate}T00:00:00.000Z`);

      while (current <= end) {
        const date = current.toISOString().slice(0, 10);

        if (date >= startDate && date <= endDate) {
          const employeeLeaveMap = leaveMap.get(employeeId);

          if (!employeeLeaveMap.has(date)) {
            const leavePolicy = (settings.leavePolicies || []).find(
              (policy) =>
                policy.enabled !== false &&
                String(policy.leaveType || "").toLowerCase() ===
                  String(leave.leaveType || "").toLowerCase()
            );

            employeeLeaveMap.set(date, {
              isPaid: leavePolicy
                ? Boolean(leavePolicy.isPaid)
                : Boolean(leave.isPaid),
              leaveType: leave.leaveType,
            });
          }
        }

        current.setUTCDate(current.getUTCDate() + 1);
      }
    }

    // CONFIGURED HOLIDAYS
    const holidayMap = new Map();

    for (const holiday of settings.holidays || []) {
      if (holiday.enabled !== false) {
        holidayMap.set(holiday.date, {
          isPaid: holiday.isPaid !== false,
          name: holiday.name,
        });
      }
    }

    // DAILY OT AND DEDUCTION TOTALS
    const dailyEntryMap = new Map();

    for (const entry of dailyEntries) {
      const employeeId = entry.employee.toString();

      if (!dailyEntryMap.has(employeeId)) {
        dailyEntryMap.set(employeeId, {
          overtimeHours: 0,
          overtimeAmount: 0,
          otherDeductions: 0,
        });
      }

      const current = dailyEntryMap.get(employeeId);

      current.overtimeHours += Number(entry.overtimeHours || 0);

      current.overtimeAmount += Number(
        entry.overtimeAmount ??
          Number(entry.overtimeHours || 0) *
            Number(entry.overtimeRate || 0)
      );

      current.otherDeductions += Number(entry.otherDeduction || 0);
    }

    const payrollDocuments = [];

    for (const employee of employees) {
      const employeeId = employee._id.toString();

      const employeeLeaves = leaveMap.get(employeeId) || new Map();

      const dailyAdjustment = dailyEntryMap.get(employeeId) || {
        overtimeHours: 0,
        overtimeAmount: 0,
        otherDeductions: 0,
      };

      const manualAdjustment = adjustmentMap.get(employeeId) || {
        overtimeHours: 0,
        otherDeductions: 0,
        tds: Number(settings.tds || 0),
      };

      // ATTENDANCE COUNTS
      let presentDays = 0;
      let absentDays = 0;
      let paidLeaveDays = 0;
      let unpaidLeaveDays = 0;
      let paidHolidayDays = 0;
      let weeklyOffCount = 0;
      let holidayWorkedDays = 0;
      let weeklyOffWorkedDays = 0;

      for (let day = 1; day <= lastDay; day++) {
        const date = `${month}-${String(day).padStart(2, "0")}`;

        const attendanceStatus = attendanceMap.get(
          `${employeeId}_${date}`
        );

        const approvedLeave = employeeLeaves.get(date);

        const weekday = new Date(
          `${date}T00:00:00.000Z`
        ).getUTCDay();

        const configuredHoliday = holidayMap.get(date);

        const isAttendanceHoliday = attendanceStatus === "holiday";

        const isPaidHoliday =
          Boolean(configuredHoliday?.isPaid) ||
          isAttendanceHoliday;

        const weeklyOffDays = Array.isArray(settings.weeklyOffDays)
          ? settings.weeklyOffDays.map(Number)
          : [0];

        const isWeeklyOff = weeklyOffDays.includes(weekday);

        // PRESENT DAY
        if (
          attendanceStatus === "present" ||
          attendanceStatus === "p"
        ) {
          presentDays++;

          if (isPaidHoliday) {
            holidayWorkedDays++;
          } else if (isWeeklyOff) {
            weeklyOffWorkedDays++;
          }

          continue;
        }

        // PAID HOLIDAY
        if (isPaidHoliday) {
          paidHolidayDays++;
          continue;
        }

        // WEEKLY OFF
        if (isWeeklyOff) {
          weeklyOffCount++;
          continue;
        }

        // APPROVED LEAVE
        if (approvedLeave) {
          if (approvedLeave.isPaid) {
            paidLeaveDays++;
          } else {
            unpaidLeaveDays++;
          }

          continue;
        }

        // ABSENT DAY
        if (
          attendanceStatus === "absent" ||
          attendanceStatus === "a"
        ) {
          absentDays++;
          unpaidLeaveDays++;
        }
      }

      // SALARY DETAILS
      const monthlySalary = Number(employee.salary || 0);

      const divisor = Number(settings.salaryDivisor || 26);

      const dailyRate = monthlySalary / divisor;

      const basicMonthly =
        monthlySalary *
        (Number(settings.basicSalaryPercentage || 0) / 100);

      const hraMonthly =
        basicMonthly *
        (Number(settings.hraPercentage || 0) / 100);

      const otherAllowancesMonthly = Math.max(
        0,
        monthlySalary - basicMonthly - hraMonthly
      );

      /*
       * IMPORTANT:
       * Salary divisor represents payable working days.
       * Weekly offs are not added to payable days.
       * Present days, approved paid leave and paid holidays
       * are counted as paid days.
       */

      const payableDays =
        presentDays +
        paidLeaveDays +
        paidHolidayDays;

      const paidDaysForSalary = Math.min(
        payableDays,
        divisor
      );

      const salaryRatio =
        divisor > 0 ? paidDaysForSalary / divisor : 0;

      // ATTENDANCE-BASED BASE SALARY
      const attendanceSalary = roundMoney(
        dailyRate * paidDaysForSalary
      );

      // Keep this field for the payroll breakdown.
      const salaryDeduction = roundMoney(
        Math.max(0, monthlySalary - attendanceSalary)
      );

      // PRORATED SALARY COMPONENTS
      const basicSalary = roundMoney(
        basicMonthly * salaryRatio
      );

      const hra = roundMoney(
        hraMonthly * salaryRatio
      );

      const otherAllowances = roundMoney(
        otherAllowancesMonthly * salaryRatio
      );

      // OVERTIME FROM PAYROLL HISTORY
      const overtimeHours = roundMoney(
        dailyAdjustment.overtimeHours +
          manualAdjustment.overtimeHours
      );

      const overtimeRate = dailyRate /
        Number(settings.standardHoursPerDay || 8);

      const calculatedOvertimeAmount = roundMoney(
        overtimeRate *
          Number(settings.overtimeMultiplier || 0) *
          manualAdjustment.overtimeHours
      );

      const overtimeAmount = roundMoney(
        dailyAdjustment.overtimeAmount +
          calculatedOvertimeAmount
      );

      // HOLIDAY AND WEEKLY OFF WORK PAYMENT
      const holidayWorkAmount = roundMoney(
        dailyRate *
          Number(settings.holidayWorkMultiplier || 0) *
          holidayWorkedDays
      );

      const weeklyOffWorkAmount = roundMoney(
        dailyRate *
          Number(settings.weeklyOffWorkMultiplier || 0) *
          weeklyOffWorkedDays
      );

      // GROSS SALARY
      const grossSalary = roundMoney(
        attendanceSalary +
          overtimeAmount +
          holidayWorkAmount +
          weeklyOffWorkAmount
      );

      // PF CALCULATION
      const pfWages = Math.max(
        0,
        basicMonthly * salaryRatio
      );

      let pf = 0;
      let employerPF = 0;

      if (settings.pfEnabled) {
        const eligiblePFWages = settings.pfApplyWageCap
          ? Math.min(
              pfWages,
              Number(settings.pfWageCap || 0)
            )
          : pfWages;

        pf = roundMoney(
          eligiblePFWages *
            (Number(settings.pfRate || 0) / 100)
        );

        employerPF = roundMoney(
          eligiblePFWages *
            (
              Number(
                settings.pfEmployerRate ??
                  settings.pfRate ??
                  0
              ) / 100
            )
        );
      }

      // ESI CALCULATION
      const esiWages = Math.max(0, grossSalary);

      let esi = 0;
      let employerESI = 0;

      if (
        settings.esiEnabled &&
        esiWages <= Number(settings.esiWageLimit || 0)
      ) {
        esi = roundMoney(
          esiWages *
            (Number(settings.esiEmployeeRate || 0) / 100)
        );

        employerESI = roundMoney(
          esiWages *
            (Number(settings.esiEmployerRate || 0) / 100)
        );
      }

      // OTHER DEDUCTIONS
      const professionalTax = roundMoney(
        settings.professionalTax || 0
      );

      const tds = roundMoney(manualAdjustment.tds);

      const otherDeductions = roundMoney(
        dailyAdjustment.otherDeductions +
          manualAdjustment.otherDeductions
      );

      /*
       * Salary deduction is already reflected in attendanceSalary.
       * Do not subtract it again from net salary.
       */

      const totalDeductions = roundMoney(
        pf +
          esi +
          professionalTax +
          tds +
          otherDeductions
      );

      const netSalary = roundMoney(
        Math.max(0, grossSalary - totalDeductions)
      );

      // PAYROLL DOCUMENT
      payrollDocuments.push({
        employee: employee._id,
        month,

        employeeDetails: {
          employeeId: employee.employeeId,
          name: employee.name,
          department: employee.department,
          designation: employee.designation,
          email: employee.email,
          phone: employee.phone,
        },

        bankDetails: {
          bankName: employee.bankDetails?.bankName || "",
          accountHolder:
            employee.bankDetails?.accountHolder || "",
          accountNumber:
            employee.bankDetails?.accountNumber || "",
          ifsc: employee.bankDetails?.ifsc || "",
          branch: employee.bankDetails?.branch || "",
        },

        salaryMethod: employee.salaryMethod || "",
        monthlySalary,
        workingDaysDivisor: divisor,

        presentDays,
        absentDays,
        paidLeaveDays,
        unpaidLeaveDays,
        paidHolidayDays,
        weeklyOffDays: weeklyOffCount,
        holidayWorkedDays,
        weeklyOffWorkedDays,

        overtimeHours,
        otherDeductions,

        basicSalary,
        hra,
        otherAllowances,

        salaryDeduction,
        overtimeAmount,
        holidayWorkAmount,
        weeklyOffWorkAmount,

        grossSalary,

        pf,
        esi,
        professionalTax,
        tds,
        totalDeductions,
        netSalary,

        employerPF,
        employerESI,

        settingsSnapshot: {
          salaryDivisor: settings.salaryDivisor,
          basicSalaryPercentage: settings.basicSalaryPercentage,
          hraPercentage: settings.hraPercentage,
          standardHoursPerDay: settings.standardHoursPerDay,
          overtimeMultiplier: settings.overtimeMultiplier,
          holidayWorkMultiplier: settings.holidayWorkMultiplier,
          weeklyOffWorkMultiplier:
            settings.weeklyOffWorkMultiplier,
          weeklyOffDays: settings.weeklyOffDays,
          pfEnabled: settings.pfEnabled,
          pfRate: settings.pfRate,
          pfEmployerRate: settings.pfEmployerRate,
          pfWageCap: settings.pfWageCap,
          pfApplyWageCap: settings.pfApplyWageCap,
          esiEnabled: settings.esiEnabled,
          esiEmployeeRate: settings.esiEmployeeRate,
          esiEmployerRate: settings.esiEmployerRate,
          esiWageLimit: settings.esiWageLimit,
        },

        generatedBy: req.user?._id,
      });
    }

    /*
     * Delete existing pending payroll only after the new
     * payroll calculations have completed successfully.
     */
    if (recalculate && existingPayroll.length > 0) {
      await Payroll.deleteMany({
        month,
        paymentStatus: { $ne: "Paid" },
      });
    }

    const savedPayroll = await Payroll.insertMany(
      payrollDocuments
    );

    return res.status(201).json({
      success: true,
      message: recalculate
        ? "Monthly payroll recalculated successfully."
        : "Monthly payroll generated successfully.",
      month,
      count: savedPayroll.length,
      payroll: savedPayroll,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to generate payroll.",
      error: error.message,
    });
  }
};

// GET PAYROLL RECORDS
export const getPayroll = async (req, res) => {
  try {
    const filter = {};

    if (req.query.month) {
      if (!isValidMonth(req.query.month)) {
        return res.status(400).json({
          message: "Invalid month.",
        });
      }

      filter.month = req.query.month;
    }

    if (req.query.employee) {
      filter.employee = req.query.employee;
    }

    const payroll = await Payroll.find(filter)
      .populate(
        "employee",
        "name employeeId department designation"
      )
      .sort({ month: -1, createdAt: -1 });

    return res.json({
      success: true,
      count: payroll.length,
      payroll,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch payroll.",
      error: error.message,
    });
  }
};

// GET SINGLE PAYROLL RECORD
export const getPayrollById = async (req, res) => {
  try {
    const payroll = await Payroll.findById(req.params.id).populate(
      "employee",
      "name employeeId department designation"
    );

    if (!payroll) {
      return res.status(404).json({
        message: "Payroll record not found.",
      });
    }

    return res.json({
      success: true,
      payroll,
    });
  } catch (error) {
    return res.status(400).json({
      message: "Invalid payroll ID.",
      error: error.message,
    });
  }
};

// MARK PAYROLL AS PAID
export const markPayrollPaid = async (req, res) => {
  try {
    const { paymentDate, paymentReference } = req.body;

    const payroll = await Payroll.findById(req.params.id);

    if (!payroll) {
      return res.status(404).json({
        message: "Payroll record not found.",
      });
    }

    const parsedDate = paymentDate
      ? new Date(paymentDate)
      : new Date();

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        message: "Invalid payment date.",
      });
    }

    payroll.paymentStatus = "Paid";
    payroll.paymentDate = parsedDate;
    payroll.paymentReference = paymentReference || "";

    await payroll.save();

    return res.json({
      success: true,
      message: "Payroll marked as paid.",
      payroll,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update payment status.",
      error: error.message,
    });
  }
};
