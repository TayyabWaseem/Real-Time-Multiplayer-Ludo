// ---- IMPORTS (React Router) ----
/**
 * Router: The top-level wrapper that enables navigation via the browser's URL history.
 * Routes: A container that looks through all its children 'Route' elements and picks the best match.
 * Route: Defines a mapping between a URL path (e.g., /login) and a React Component (e.g., <Login />).
 * Navigate: A component used for programmatically redirecting users (e.g., sending lost users to index).
 */
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useEffect } from "react";
import { socket } from "./socket";

// ---- IMPORTS (Pages) ----
import Index from "./pages/index";
import Login from "./pages/login";
import Signup from "./pages/signup";
import Home from "./pages/home";
import Lobby from "./pages/lobby";
import Game from "./pages/game";
import History from "./pages/history";
import Leaderboard from "./pages/leaderboard";
import UpdateProfile from "./pages/update-profile";


// In react we secure routes using a Wrapper Component
// Special component that intercepts the render
// It checks localStorage to see if the user data exists (which we save during login)
// if user missing, it redirected to login

// ---- WRAPPER ----
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const user = localStorage.getItem("user");
  if (!user){
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

// ---- FALLBACK FUNCTION ----
function FallbackRoute() {
  const token = localStorage.getItem("user");
  return token ? <Navigate to="/home" /> : <Navigate to="/" />;
}

// ---- APP ----
function App() {

  // ---- PERSISTENCE ----
  /* 
  We need to tell our app: If the user ever refreshes the page accidentally,
  check if they are logged in. If they are, turn the socket back on immediately.
  */
  useEffect(() => {
    const user = localStorage.getItem("user");
    // If they have a saved login, but the socket is dead, turn it on!
    if (user && !socket.connected) {
      socket.connect();
    }
  }, []);

  // ---- MAIN PART ----
  return (
    <Router>
      {/* 
          Routes acts like a switch statement. 
          It evaluates the current URL in the address bar and renders the matching component
      */}
      <Routes>

        {/* ---- PUBLIC ROUTES ---- */}
        {/* These are the only pages accessible to unauthenticated users */}
        <Route path="/" element={<Index />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* ---- DASHBOARD ROUTES ---- */}
        {/* Hub pages accessible after a successful login/signup redirect */}
        <Route path="/home" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        {/* Exam-Reference: These pages are protected because they read user data from the
          server; keeping them behind auth ensures the client has a valid session. */}
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
        <Route path="/update-profile" element={<ProtectedRoute><UpdateProfile /></ProtectedRoute>} />

        {/* ---- GAME ROUTES ---- */}
        {/* 
            The Lobby is the waiting area
            The Game route uses a "URL Parameter" (:game_id).
            This allows one component to handle any specific game session (e.g., /newgame/room123)
        */}
        <Route path="/newgame/lobby" element={<ProtectedRoute><Lobby /></ProtectedRoute>} />
        <Route path="/newgame/:gameId" element={<ProtectedRoute><Game /></ProtectedRoute>} />

        {/* ---- FALLBACK ROUTE ---- */}
        {/* 
            The '*' is a wildcard that catches any URL not defined above.
            Using <Navigate /> ensures users don't see a blank page if they type a wrong URL
        */}
        <Route path="*" element={<FallbackRoute />} />

      </Routes>
    </Router>
  );
}

export default App;
