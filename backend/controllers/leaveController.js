import mongoose from "mongoose";
import Leave from "../models/Leave.js";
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

const validLeaveTypes = [
  "Casual",
  "Sick",
  "Earned",
  "Privilege",
  "Unpaid",
  "Other",
];

// GET ALL LEAVES
export const getLeaves = async (req, res) => {
  try {
    const filter = {};

    // Employees can only see their own leave records.
    if (req.user.role === "employee") {
      const employee = await Employee.findOne({
        email: req.user.email,
        status: "Active",
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          message: "Employee profile not found.",
        });
      }

      filter.employee = employee._id;
    } else {
      if (req.query.employee) {
        filter.employee = req.query.employee;
      }

      if (req.query.status) {
        filter.status = req.query.status;
      }
    }

    const leaves = await Leave.find(filter)
      .populate("employee", "name employeeId department")
      .populate("approvedBy", "name")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      count: leaves.length,
      leaves,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch leaves.",
      error: error.message,
    });
  }
};

// CREATE LEAVE
export const createLeave = async (req, res) => {
  try {
    const {
      employee,
      employeeId,
      leaveType,
      startDate,
      endDate,
      reason,
    } = req.body;

    if (
      !leaveType ||
      !validLeaveTypes.includes(leaveType) ||
      !isValidDate(startDate) ||
      !isValidDate(endDate) ||
      startDate > endDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid leave details.",
      });
    }

    let employeeRecord;

    if (req.user.role === "employee") {
      // An employee can only apply for themselves.
      employeeRecord = await Employee.findOne({
        email: req.user.email,
        status: "Active",
      });
    } else {
      // HR/Admin can select an employee.
      const selectedEmployee = employee || employeeId;

      if (!selectedEmployee || !mongoose.Types.ObjectId.isValid(selectedEmployee)) {
        return res.status(400).json({
          success: false,
          message: "Please select a valid employee.",
        });
      }

      employeeRecord = await Employee.findOne({
        _id: selectedEmployee,
        status: "Active",
      });
    }

    if (!employeeRecord) {
      return res.status(404).json({
        success: false,
        message: "Active employee not found. Check that the employee profile email matches the login email.",
      });
    }

    const leave = await Leave.create({
      employee: employeeRecord._id,
      leaveType,
      startDate,
      endDate,
      reason: reason || "",
      isPaid: leaveType !== "Unpaid",
      status: "Pending",
    });

    const populatedLeave = await Leave.findById(leave._id)
      .populate("employee", "name employeeId department");

    return res.status(201).json({
      success: true,
      message: "Leave application submitted successfully.",
      leave: populatedLeave,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create leave.",
      error: error.message,
    });
  }
};

// APPROVE OR REJECT LEAVE
export const updateLeaveStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const validStatuses = [
      "Pending",
      "Approved",
      "Rejected",
      "Cancelled",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave status.",
      });
    }

    const leave = await Leave.findById(req.params.id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave not found.",
      });
    }

    leave.status = status;
    leave.approvedBy =
      status === "Approved" ? req.user._id : null;

    await leave.save();

    const updatedLeave = await Leave.findById(leave._id)
      .populate("employee", "name employeeId department")
      .populate("approvedBy", "name");

    return res.json({
      success: true,
      message: "Leave status updated successfully.",
      leave: updatedLeave,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update leave status.",
      error: error.message,
    });
  }
};

// EDIT LEAVE
export const updateLeave = async (req, res) => {
  try {
    const allowedFields = [
      "leaveType",
      "startDate",
      "endDate",
      "reason",
    ];

    const update = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        update[field] = req.body[field];
      }
    }

    const existing = await Leave.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Leave not found.",
      });
    }

    if (existing.status === "Approved") {
      return res.status(400).json({
        success: false,
        message: "Approved leave cannot be edited.",
      });
    }

    if (
      update.leaveType &&
      !validLeaveTypes.includes(update.leaveType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave type.",
      });
    }

    if (
      update.startDate &&
      !isValidDate(update.startDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid start date.",
      });
    }

    if (
      update.endDate &&
      !isValidDate(update.endDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid end date.",
      });
    }

    const startDate = update.startDate || existing.startDate;
    const endDate = update.endDate || existing.endDate;

    if (startDate > endDate) {
      return res.status(400).json({
        success: false,
        message: "End date cannot be before start date.",
      });
    }

    if (update.leaveType) {
      update.isPaid = update.leaveType !== "Unpaid";
    }

    const updatedLeave = await Leave.findByIdAndUpdate(
      req.params.id,
      update,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate("employee", "name employeeId department");

    return res.json({
      success: true,
      message: "Leave updated successfully.",
      leave: updatedLeave,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update leave.",
      error: error.message,
    });
  }
};

// DELETE LEAVE
export const deleteLeave = async (req, res) => {
  try {
    const leave = await Leave.findByIdAndDelete(req.params.id);

    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave not found.",
      });
    }

    return res.json({
      success: true,
      message: "Leave deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete leave.",
      error: error.message,
    });
  }
};