import express from "express";

import {
    createSuperAdmin,
    login,
    logout
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create first Super Admin
router.post("/setup", createSuperAdmin);

// Admin login
router.post("/login", login);

// Admin logout
router.post("/logout", protect, logout);

// Get logged-in user
router.get("/me", protect, (req, res) => {
    res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role
        }
    });
});

export default router;