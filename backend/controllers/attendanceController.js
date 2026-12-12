import Attendance from "../models/Attendance.js";
import Employee from "../models/Employee.js";

const isValidDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || "")) {
    return false;
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === date
  );
};

// Get attendance summary for dashboard
export const getAttendanceSummary = async (req, res) => {
  try {
    const date = req.query.date;

    if (!isValidDate(date)) {
      return res.status(400).json({
        message: "Valid date is required.",
      });
    }

    const activeEmployees = await Employee.find({
      status: "Active",
    }).select("_id");

    const employeeIds = activeEmployees.map((employee) => employee._id);

    const totalWorkers = employeeIds.length;

    const records = await Attendance.find({
      employee: { $in: employeeIds },
      date,
    });

    const presentToday = records.filter(
      (record) => record.status === "Present"
    ).length;

    const holidayToday = records.filter(
      (record) => record.status === "Holiday"
    ).length;

    const absentToday = Math.max(
      0,
      totalWorkers - presentToday - holidayToday
    );

    res.json({
      totalWorkers,
      presentToday,
      absentToday,
      holidayToday,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch attendance summary.",
      error: error.message,
    });
  }
};

// Get monthly attendance graph
export const getMonthlyAttendanceSummary = async (req, res) => {
  try {
    const year = Number(req.query.year);

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({
        message: "Invalid year.",
      });
    }

    const activeEmployees = await Employee.find({
      status: "Active",
    }).select("_id");

    const employeeIds = activeEmployees.map((employee) => employee._id);

    const monthlyData = await Attendance.aggregate([
      {
        $match: {
          employee: { $in: employeeIds },
          status: "Present",
          date: {
            $gte: `${year}-01-01`,
            $lte: `${year}-12-31`,
          },
        },
      },
      {
        $group: {
          _id: {
            month: { $substrBytes: ["$date", 5, 2] },
            date: "$date",
          },
          dailyPresent: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.month",
          averagePresent: { $avg: "$dailyPresent" },
        },
      },
    ]);

    const months = [
      "Jan", "Feb", "Mar", "Apr",
      "May", "Jun", "Jul", "Aug",
      "Sep", "Oct", "Nov", "Dec",
    ];

    const data = months.map((month, index) => {
      const monthNumber = String(index + 1).padStart(2, "0");

      const record = monthlyData.find(
        (item) => item._id === monthNumber
      );

      return {
        month,
        presentWorkers: record
          ? Math.round(record.averagePresent)
          : 0,
      };
    });

    res.json({ year, data });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch monthly attendance.",
      error: error.message,
    });
  }
};

// Get attendance records for a selected date
export const getAttendance = async (req, res) => {
  try {
    const filter = {};

    if (req.query.date) {
      if (!isValidDate(req.query.date)) {
        return res.status(400).json({
          message: "Invalid date.",
        });
      }

      filter.date = req.query.date;
    }

    const attendance = await Attendance.find(filter)
      .populate("employee", "name employeeId department designation")
      .sort({ createdAt: -1 });

    res.json(attendance);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch attendance.",
      error: error.message,
    });
  }
};

// Save attendance for multiple employees
export const saveBulkAttendance = async (req, res) => {
  try {
    const { date, records } = req.body;

    if (!isValidDate(date)) {
      return res.status(400).json({
        message: "Please provide a valid date.",
      });
    }

    if (!Array.isArray(records)) {
      return res.status(400).json({
        message: "Attendance records must be an array.",
      });
    }

    const validStatuses = ["Present", "Absent", "Holiday"];

    const employeeIds = records.map((record) => record.employeeId);

    if (new Set(employeeIds).size !== employeeIds.length) {
      return res.status(400).json({
        message: "Duplicate employees found in attendance list.",
      });
    }

    const activeEmployees = await Employee.find({
      _id: { $in: employeeIds },
      status: "Active",
    }).select("_id");

    const activeIds = new Set(
      activeEmployees.map((employee) => employee._id.toString())
    );

    const operations = [];

    for (const record of records) {
      if (
        !record.employeeId ||
        !activeIds.has(String(record.employeeId)) ||
        !validStatuses.includes(record.status)
      ) {
        return res.status(400).json({
          message: "Invalid employee or attendance status.",
        });
      }

      const checkIn = record.checkIn || "";
      const checkOut = record.checkOut || "";

      if (
        (checkIn && !/^([01]\d|2[0-3]):[0-5]\d$/.test(checkIn)) ||
        (checkOut && !/^([01]\d|2[0-3]):[0-5]\d$/.test(checkOut))
      ) {
        return res.status(400).json({
          message: "Invalid check-in or check-out time.",
        });
      }

      operations.push({
        updateOne: {
          filter: {
            employee: record.employeeId,
            date,
          },
          update: {
            $set: {
              employee: record.employeeId,
              date,
              status: record.status,
              checkIn:
                record.status === "Present" ? checkIn : "",
              checkOut:
                record.status === "Present" ? checkOut : "",
            },
          },
          upsert: true,
        },
      });
    }

    if (operations.length > 0) {
      await Attendance.bulkWrite(operations);
    }

    res.json({
      message: "Attendance saved successfully.",
      count: operations.length,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to save attendance.",
      error: error.message,
    });
  }
};

// Get complete monthly attendance sheet
export const getMonthlyAttendanceSheet = async (req, res) => {
  try {
    const { month } = req.query;

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || "")) {
      return res.status(400).json({
        message: "Please provide a valid month in YYYY-MM format.",
      });
    }

    const [year, monthNumber] = month.split("-").map(Number);
    const lastDay = new Date(year, monthNumber, 0).getDate();

    const startDate = `${month}-01`;
    const endDate = `${month}-${String(lastDay).padStart(2, "0")}`;

    const employees = await Employee.find({
      status: "Active",
    })
      .select("_id employeeId name department")
      .sort({ employeeId: 1 });

    const employeeIds = employees.map((employee) => employee._id);

    const attendance = await Attendance.find({
      employee: { $in: employeeIds },
      date: {
        $gte: startDate,
        $lte: endDate,
      },
    }).select("employee date status");

    return res.json({
      success: true,
      month,
      employees,
      attendance,
    });
  } catch (error) {
    console.error("Monthly attendance sheet error:", error);

    return res.status(500).json({
      message: "Failed to load monthly attendance sheet.",
    });
  }
};