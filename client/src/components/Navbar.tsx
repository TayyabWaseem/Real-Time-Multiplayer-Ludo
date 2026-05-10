// ---- IMPORTS ----
import { Link, useNavigate } from "react-router-dom";

import { socket } from "../socket";
import "../assets/navbar.css";

// ---- TYPES ----
interface NavbarUser {
  username?: string;
  coins?: number;
}

interface NavbarProps {
  user?: NavbarUser;
}

// ---- HELPERS ----
function readStoredUser(): NavbarUser | null {
  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as NavbarUser) : null;
  } catch {
    return null;
  }
}

// ---- COMPONENT ----
export function Navbar({ user }: NavbarProps) {
  const navigate = useNavigate();

  const storedUser = readStoredUser();
  const displayUser = user ?? storedUser ?? { username: "Player", coins: 0 };
  const displayName = displayUser.username ?? "Player";
  const coinBalance = typeof displayUser.coins === "number" ? displayUser.coins : 0;

  // ---- HANDLERS ----
  const handleLogout = () => {
    localStorage.removeItem("user");
    socket.disconnect();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/home" className="navbar-title">
          LUDO
        </Link>
      </div>
      <div className="navbar-right">
        <div className="coin-display">
          <span className="coin-icon">$</span>
          <span className="coin-amount">{coinBalance} Coins</span>
        </div>
        <div className="user-dropdown">
          <button className="dropdown-btn" type="button">
            {displayName} v
          </button>
          <div className="dropdown-menu">
            <Link to="/home" className="dropdown-item">
              Home
            </Link>
            <Link to="/update-profile" className="dropdown-item">
              Update Profile
            </Link>
            <button className="dropdown-item logout-btn" type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
