import express from "express";

import {
  getLeaves,
  createLeave,
  updateLeave,
  updateLeaveStatus,
  deleteLeave,
} from "../controllers/leaveController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

// Employees see their own leaves.
// HR/Admin can see all leaves.
router.get("/", getLeaves);

// Employees can submit their own leave.
// HR/Admin can submit leave for an employee.
router.post(
  "/",
  authorize("super_admin", "hr", "employee"),
  createLeave
);

// Only HR/Admin can edit leave.
router.put(
  "/:id",
  authorize("super_admin", "hr"),
  updateLeave
);

// Only HR/Admin can approve or reject.
router.patch(
  "/:id/status",
  authorize("super_admin", "hr"),
  updateLeaveStatus
);

// Only HR/Admin can delete.
router.delete(
  "/:id",
  authorize("super_admin", "hr"),
  deleteLeave
);

export default router;