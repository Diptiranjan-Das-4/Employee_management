import express from "express";

import {
  getDailyPayrollEntries,
  saveDailyPayrollEntry,
  updateDailyPayrollEntry,
  deleteDailyPayrollEntry,
} from "../controllers/dailyPayrollEntryController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/", getDailyPayrollEntries);

router.post(
  "/",
  authorize("super_admin", "hr", "accountant"),
  saveDailyPayrollEntry
);

router.put(
  "/:id",
  authorize("super_admin", "hr", "accountant"),
  updateDailyPayrollEntry
);

router.delete(
  "/:id",
  authorize("super_admin", "hr", "accountant"),
  deleteDailyPayrollEntry
);

export default router;