
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import employeeRoutes from "./routes/employeeRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import leaveRoutes from "./routes/leaveRoutes.js";
import payrollRoutes from "./routes/payrollRoutes.js";
import dailyPayrollEntryRoutes from "./routes/dailyPayrollEntryRoutes.js";

import connectDB from "./config/db.js";

dotenv.config();

const app = express();

// Allowed frontend origins

const allowedOrigins = [
  "http://localhost:5173",
  "https://employee-management-drd15.vercel.app",
  "https://employee-management-beta-black.vercel.app",
  "https://employee-management-git-main-drd15.vercel.app",
  "https://employee-management-pmsp33oib-drd15.vercel.app",
  "https://employee-management-qjto5f5c7-drd15.vercel.app",
];

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

// CORS configuration
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Employee Management System API is running",
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/daily-payroll-entries", dailyPayrollEntryRoutes);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
