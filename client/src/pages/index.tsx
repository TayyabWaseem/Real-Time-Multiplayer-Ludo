// Zeroth File

import { Link } from "react-router-dom"; // ✅ CHANGE: React Router navigation (instead of <a href="...">)

function Index() {
  return (
    <div className="page">
      <div className="hero-container">
        <h1 className="hero-title">🎲 LUDO</h1>
        <p className="hero-subtitle">Classic Board Game Experience</p>

        <div className="form-card">
          <h2>Welcome to LUDO</h2>

          <div className="auth-options">
            <p className="options-label">Join the Game</p>

            {/* ✅ CHANGE: Use <Link> instead of <a> because React apps don't use login.html pages */}
            <Link to="/login" className="option-button login-button">
              🔐 Login
            </Link>

            {/* ✅ CHANGE: Use <Link> instead of <a> for routing inside the SPA */}
            <Link to="/signup" className="option-button signup-button">
              ✨ Sign Up
            </Link>
          </div>

          <div className="rules-section">
            <h3>Quick Rules</h3>
            <ul>
              <li>Roll the dice to move your tokens</li>
              <li>Get all 4 tokens from home to the finish</li>
              <li>First player to finish wins!</li>
              <li>Capture opponents' tokens to send them home</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Index;