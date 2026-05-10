// EXPRESS APP ---- ROUTES & MIDDLEWARE
// Express handles requests and responses

import express from "express";
import cors from "cors";
import morgan from "morgan";

// Importing routers
import authRoutes from "./routes/authRoutes"
import userRoutes from "./routes/userRoutes";

export const app = express();

// ---- MIDDLEWARE ----
// These run between the request coming in and the code handling it
app.use(express.json()); // Allows our server to understand JSON data sent from the frontend
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true, // This is mandatory for cookies to work across ports
})); // Allows our frontend app to securely request data from this server
app.use(express.urlencoded({ extended: true })); // Allows our server to read form data sent from HTML forms
app.use(morgan('dev')); // color code server requests

// ---- ROUTES (the API endpoints) ----

// 1. Health (GET)
app.get('/health', (req,res) => {
        res.json({ status: "ok"});
});

// Auth Routes Mount
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
