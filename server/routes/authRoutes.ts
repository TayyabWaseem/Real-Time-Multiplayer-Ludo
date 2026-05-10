/**
 * This file should import Express
 * And the controller functions
 * And then define routes.
 * It should not contain database logic.
 * It only connects endpoints to controller functions.
 */
import express from "express";
import { login, signup, updateProfile } from "../controllers/authController";

// Create an express router to define routes seperately
const router = express.Router();

// ---- AUTH ROUTES ----
// 1. Signup
router.post("/signup", signup);
// 2. Login
router.post("/login", login);
// 3. Update Profile (put not post)
router.put("/update", updateProfile);



export default router;


