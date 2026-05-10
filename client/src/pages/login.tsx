// Second File

import React, { useState } from 'react';
import { useNavigate, Link} from 'react-router-dom';
import axios from "axios";
import '../assets/login.css';
import { socket } from "../socket";


function Login() {
    // ---- STATE ----
    const navigate = useNavigate();
    // State for form inputs
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    // ---- HANDLER ----
    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        try {
            // 1. Hit the login endpoint
            const response = await axios.post(
                "http://localhost:8000/api/auth/login",
                { username, password },
                { withCredentials: true } // Gets the secure cookie
            );

            // 2. Save user to localStorage
            localStorage.setItem("user", JSON.stringify(response.data.user));

            // 3. Connect to the Socket server now that we are authenticated
            socket.connect();

            // 4. Send them to the dashboard
            navigate("/home");

        } catch (err: unknown) {
            if (axios.isAxiosError(err)) {
                setError(err.response?.data?.message || "Invalid username or password");
            } else {
                setError("Invalid username or password");
            }
        }
    };

    // ---- TSX ----
    return (
        <div className="page">
            <div className="auth-container">
                <div className="auth-header">
                <h1 className="auth-title">🎲 LUDO</h1>
                <p className="auth-subtitle">Welcome Back</p>
                </div>
                <div className="auth-card">
                <h2>Login</h2>
                
                {/* Render the error message if login fails */}
                {error && <p style={{ color: "red", textAlign: "center", marginBottom: "10px" }}>{error}</p>}

                {/* Bind the submit handler */}
                <form id="login-form" onSubmit={handleLogin}>
                    <div className="form-group">
                    <label className="form-label" htmlFor="username">Username</label>
                    {/* Bind value and onChange */}
                    <input 
                        type="text" 
                        id="username" 
                        className="form-input" 
                        placeholder="Enter your username" 
                        required minLength={2} maxLength={20} 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                    </div>
                    <div className="form-group">
                    <label className="form-label" htmlFor="password">Password</label>
                    {/* Bind value and onChange */}
                    <input 
                        type="password" 
                        id="password" 
                        className="form-input" 
                        placeholder="Enter your password" 
                        required minLength={6} 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    </div>
                    <button type="submit" className="form-button">Login</button>
                </form>
                <div className="auth-footer">
                    {/* Use Link instead of a standard anchor tag */}
                    <p>Don't have an account? <Link to="/signup" className="auth-link">Sign Up</Link></p>
                </div>
                </div>
            </div>
        </div>
    );
}

export default Login