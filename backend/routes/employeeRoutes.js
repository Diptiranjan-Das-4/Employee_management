import express from "express";

import {
  addEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
} from "../controllers/employeeController.js";

import {
  protect,
  authorize,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All employee routes require authentication
router.use(protect);

// View employees
router.get("/", getEmployees);
router.get("/:id", getEmployeeById);

// Only Super Admin and HR can modify employees
router.post("/", authorize("super_admin", "hr"), addEmployee);

router.put("/:id", authorize("super_admin", "hr"), updateEmployee);

router.delete("/:id", authorize("super_admin", "hr"), deleteEmployee);

export default router;