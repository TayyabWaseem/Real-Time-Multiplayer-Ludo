// Fourth File

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Navbar } from "../components/Navbar";
import '../assets/home.css';

function Home() {
    const navigate = useNavigate();
    
    // ---- STATE ----
    // We set up default values so the screen doesn't crash while loading
    const [user, setUser] = useState({ 
        username: "Player", 
        coins: 0, 
        totalGames: 0, 
        wins: 0 
    });

    // ---- LIFECYCLE ----
    useEffect(() => {
    // 1. Grab the username we saved during login
    const savedUserString = localStorage.getItem("user");
    
    if (savedUserString) {
        const savedUser = JSON.parse(savedUserString);
        // Temporarily set UI to local storage data so it doesn't look blank
        setUser(savedUser); 

        // 2. Secretly fetch the LIVE data from MongoDB in the background
        axios.get(`http://localhost:8000/api/users/stats/${savedUser.username}`)
            .then((res) => {
                // 3. Overwrite the state with the real, fresh database stats
                setUser(res.data);
            })
            .catch((err) => {
                console.error("Failed to fetch fresh stats from DB", err);
            });
    }
}, []);

    // // ---- HANDLERS ----

    // const handleLogout = () => {
    //     // 1. Destroy the session ticket
    //     localStorage.removeItem("user");
        
    //     // 2. Kill the socket connection so they don't show up as "online"
    //     socket.disconnect(); 
        
    //     // 3. Kick them to the login screen
    //     navigate("/login");
    // };

    // Helper to calculate win rate safely (avoid dividing by zero)
    const winRate = user.totalGames > 0 
        ? Math.round((user.wins / user.totalGames) * 100) 
        : 0;

    return (
        <div className="page">
            {/* Navbar */}
            <Navbar user={user} />

            <div className="dashboard-container">
                <div className="dashboard-header">
                    {/* Dynamic Greeting */}
                    <h2>Welcome, {user.username}!</h2>
                    <p>Choose an option below to continue</p>
                </div>

                <div className="dashboard-grid">
                    {/* Play Card */}
                    <div className="dashboard-card play-card">
                        <div className="card-icon">🎮</div>
                        <h3>Play Game</h3>
                        <p>Join a lobby and play with other players</p>
                        {/* Swapped href for onClick */}
                        <button className="card-button" onClick={() => navigate("/newgame/lobby")}>
                            Start Playing
                        </button>
                    </div>

                    {/* Leaderboard Card */}
                    <div className="dashboard-card leaderboard-card">
                        <div className="card-icon">🏆</div>
                        <h3>Leaderboard</h3>
                        <p>Check global rankings and player stats</p>
                        <button className="card-button" onClick={() => navigate("/leaderboard")}>
                            View Rankings
                        </button>
                    </div>

                    {/* History Card */}
                    <div className="dashboard-card history-card">
                        <div className="card-icon">📊</div>
                        <h3>Game History</h3>
                        <p>Review your past matches and results</p>
                        <button className="card-button" onClick={() => navigate("/history")}>
                            View History
                        </button>
                    </div>
                </div>

                <div className="stats-section">
                    <h3>Your Stats</h3>
                    <div className="stats-grid">
                        <div className="stat-item">
                            <span className="stat-label">Total Games</span>
                            {/* Dynamic Stats */}
                            <span className="stat-value">{user.totalGames || 0}</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-label">Wins</span>
                            <span className="stat-value">{user.wins || 0}</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-label">Win Rate</span>
                            <span className="stat-value">{winRate}%</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-label">Total Coins</span>
                            <span className="stat-value">{user.coins || 350}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Home;