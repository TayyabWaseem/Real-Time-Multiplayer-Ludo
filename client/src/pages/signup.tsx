// First file

import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import '../assets/signup.css'
import { socket } from "../socket";

function Signup(){
    // ---- INITAL WORK ----
    const navigate = useNavigate();

    // State for form inputs
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [dob, setDob] = useState("");
    const [error, setError] = useState("");

    // ---- HANDLER ----
    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault(); // Prevents the page from refreshing
        setError(""); // Clear old errors

        // Check if passwords match before sending to backend
        if (password !== confirmPassword) {
            return setError("Passwords do not match.");
        }

        try {
            // Send data to your backend
            const response = await axios.post(
                "http://localhost:8000/api/auth/signup", 
                { username, password, dob },
                { withCredentials: true } // Crucial: Tells browser to accept the secure cookie
            );

            // Save the non-sensitive user data to localStorage for the UI
            localStorage.setItem("user", JSON.stringify(response.data.user));

            // Connect to the Socket server now that we are authenticated
            socket.connect();

            // Redirect to the protected dashboard
            navigate("/home");

        } catch (err: unknown) {
            // If the backend throws an error (e.g., username taken), show it
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message || "Signup failed");
            } else {
                setError("Signup failed");
            }
        }
    };

    // ---- TSX ----
    return(
        <div className="page">
            <div className="auth-container">
                <div className="auth-header">
                    <h1 className="auth-title">🎲 LUDO</h1>
                    <p className="auth-subtitle">Create Your Account</p>
                </div>
                <div className="auth-card">
                    <h2>Sign Up</h2>

                    {/* Show errors so the user knows what went wrong */}
                    {error && <p style={{ color: "red", textAlign: "center" }}>{error}</p>}

                    {/* Attached the submit handler */}
                    <form id="signup-form" onSubmit={handleSignup}>
                        <div className="form-group">
                            <label className="form-label" htmlFor="username">Username</label>
                            {/* Bound value and onChange */}
                            <input type="text" 
                                id="username" 
                                className="form-input" 
                                placeholder="Choose a username" 
                                required minLength={2} 
                                maxLength={20} 
                                value={username} 
                                onChange={(e) => setUsername(e.target.value)}
                            />
                            <span className="form-hint">Must be unique and 2-20 characters</span>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="dob">Date of Birth</label>
                            <input type="date"
                                id="dob" 
                                className="form-input" 
                                required 
                                value={dob}
                                onChange={(e) => setDob(e.target.value)}/>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="password">Password</label>
                            <input 
                                type="password" 
                                id="password" 
                                className="form-input" 
                                placeholder="Enter a strong password" 
                                required minLength={6} 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                            <span className="form-hint">Minimum 6 characters</span>
                        </div>
                        <div className="form-group">
                            <label className="form-label" htmlFor="confirm-password">Confirm Password</label>
                            <input 
                                type="password" 
                                id="confirm-password" 
                                className="form-input" 
                                placeholder="Re-enter your password" 
                                required minLength={6} 
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                        </div>
                        {/* Show errors so the user knows what went wrong */}
                        {error && <p style={{ color: "red", textAlign: "center" }}>{error}</p>}
                        <button type="submit" className="form-button">Create Account</button>
                    </form>
                <div className="auth-footer">
                        {/* 6. Used React Router's Link instead of a standard anchor tag.
                         React Router hijacks the click before the browser can refresh the page. */}
                        <p>Already have an account? <Link to="/login" className="auth-link">Login</Link></p>
                </div>
                </div>
            </div>
        </div>
    )
}

export default Signup