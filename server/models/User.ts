import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    dob: { type: Date, required: true },
    coins: { type: Number, default: 100 },
    totalGames: { type: Number, default: 0 }, // Renamed to match the React frontend
    wins: { type: Number, default: 0 }        // Added so we can calculate win rate
});

// Using a named export here so it perfectly matches the controller we just wrote:
// import { User } from "../models/User";
export const User = mongoose.model('User', userSchema);