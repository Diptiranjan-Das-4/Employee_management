import express from "express";

import {
  getAttendanceSummary,
  getMonthlyAttendanceSummary,
  getMonthlyAttendanceSheet,
  getAttendance,
  saveBulkAttendance,
} from "../controllers/attendanceController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/summary", getAttendanceSummary);

router.get("/monthly-summary", getMonthlyAttendanceSummary);

router.get("/monthly-sheet", getMonthlyAttendanceSheet);

router.get("/", getAttendance);

router.post(
  "/bulk",
  authorize("super_admin", "hr", "attendance_manager"),
  saveBulkAttendance
);

export default router;