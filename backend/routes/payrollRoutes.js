import express from "express";

import {
  getPayrollSettings,
  updatePayrollSettings,
  generatePayroll,
  getPayroll,
  getPayrollById,
  markPayrollPaid,
} from "../controllers/payrollController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/settings", getPayrollSettings);

router.put(
  "/settings",
  authorize("super_admin", "hr"),
  updatePayrollSettings
);

router.get("/", getPayroll);

router.post(
  "/generate",
  authorize("super_admin", "hr", "accountant"),
  generatePayroll
);

router.get("/:id", getPayrollById);

router.patch(
  "/:id/pay",
  authorize("super_admin", "hr", "accountant"),
  markPayrollPaid
);

export default router;