import express from "express";
import { getLeaderboard, getUserHistory, getUserStats } from "../controllers/userController";

const router = express.Router();

// When a GET request hits /api/users/stats/:username, run the controller
router.get("/stats/:username", getUserStats);

// Exam-Reference: Leaderboard data is public but still served by the backend.
router.get("/leaderboard", getLeaderboard);

// Exam-Reference: History is user-specific, so the username is part of the URL.
router.get("/history/:username", getUserHistory);

export default router;