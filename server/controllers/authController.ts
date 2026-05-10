/**
 * This file should export the functions that actually do the work
 * We will use the User Model we just made
 * To handle the login / signup / update
 * Import Request, Response for typescript
 */
import { Request, Response } from "express";
import { User } from "../models/User";

// ---- FUNCTIONS ----

// 1. Signup
export const signup = async (req: Request, res: Response) => {
    try {
        // Read username, password, dob from req.body
        const username = req.body.username;
        const password = req.body.password;
        const dob = req.body.dob;
        if (!username || !password || !dob){
            return res.status(400).json({ message: "username, password, and dob are required"});
        }
        // Check if user already exists (RETURNS USER WITHOUT PASSWORD)
        const existingUser = await User.findOne({ username }).select('-password');;
        if (existingUser) {
            // if yes error with 409 - conflict
            return res.status(409).json({ message: "Username already taken" });
        }
        // if no, create new user
        const newUser = new User({
            username,
            password,
            dob,
            coins: 100,
            total_played: 0,
        });
        // await the save
        await newUser.save();
        // return
        console.log("[AUTH] New user registered: ", username)
        return res.status(201).json({
            message: "User created successfully", 
            user: newUser,
        });
    }
    catch (err) {
        return res.status(500).json({ message: "Signup failed", err});
    }
} 

// 2. Login
export const login = async (req: Request, res: Response) => {
    try {
        // Read username, password
        const username = req.body.username;
        const password = req.body.password;
        if (!username || !password){
            return res.status(400).json({ message: "username, password are required"});
        }
        // Find the user by username
        const userFound = await User.findOne({ username: username });
        // if not found return error
        if (!userFound){
            return res.status(400).json({ message: "Invalid username"});
        }
        // if password does not match return error
        if (userFound.password !== password){
            return res.status(400).json({ message: "Invalid password"});
        }
        // create cookie
        // We set a simple cookie with the user's ID. We don't use httpOnly so React can easily read it if needed.
        res.cookie('user_token', userFound._id.toString(), {
            maxAge: 1000 * 60 * 60 * 24, // 1 day
        });

        // if valid, return success and user info
        console.log("[AUTH] User logged in: ", username)
        return res.status(201).json({
            message: "Logged in successfully", 
            user: {
                _id: userFound._id,
                username: userFound.username,
                coins: userFound.coins
            },
        });
    }
    catch (err){
        return res.status(500).json({ message: "Login failed", err});
    }
}

// 3. Update-profile
export const updateProfile = async (req: Request, res: Response) => {
    try {
        // get the data from the request body
        const username = req.body.username;
        const password = req.body.password;
        const dob = req.body.dob;
        // We need the username to know who to update
        if (!username) {
            return res.status(400).json({ message: "Username is required to update profile" });
        }
        // Find the user in MongoDB
        const user = await User.findOne({ username: username });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        // Update the fields if the user provided them in the form
        if (password) {
            user.password = password; 
        }
        if (dob) {
            user.dob = dob;
        }
        // Save the changes to the database
        await user.save();
        // Return success but DO NOT send the password back
        return res.status(200).json({
            message: "Profile updated successfully",
            user: {
                _id: user._id,
                username: user.username,
                dob: user.dob,
                coins: user.coins
            }
        });
    } catch (err) {
        return res.status(500).json({ message: "Update profile failed", err });
    }
}