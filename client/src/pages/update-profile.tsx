import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Navbar } from "../components/Navbar";

// ---- TYPES ----
interface UserProfile {
  username: string;
  coins: number;
  totalGames: number;
  wins: number;
  dob?: string;
}

interface UpdateProfilePayload {
  username: string;
  dob?: string;
  password?: string;
}

export default function UpdateProfile() {
  const navigate = useNavigate();

  // ---- STATE ----
  const [user, setUser] = useState<UserProfile>({
    username: "Loading...",
    coins: 0,
    totalGames: 0,
    wins: 0,
    dob: "",
  });

  const [dob, setDob] = useState(""); // controlled DOB input
  const [newPassword, setNewPassword] = useState(""); // controlled password input
  const [confirmPassword, setConfirmPassword] = useState(""); // confirm password input

  const [message, setMessage] = useState(""); // success message
  const [error, setError] = useState(""); // error message

  // ---- LOAD USER DATA ----
  useEffect(() => {
    const savedUserString = localStorage.getItem("user");

    if (savedUserString) {
      const savedUser = JSON.parse(savedUserString) as UserProfile;
      setUser(savedUser);

      // Exam-Reference: Keep DOB formatted for the date input but refresh stats from the server.
      if (savedUser.dob) {
        const formattedDate = new Date(savedUser.dob).toISOString().split("T")[0];
        setDob(formattedDate);
      }

      axios
        .get(`http://localhost:8000/api/users/stats/${savedUser.username}`)
        .then((res) => {
          setUser((prev) => ({
            ...prev,
            coins: res.data?.coins ?? prev.coins,
            totalGames: res.data?.totalGames ?? prev.totalGames,
            wins: res.data?.wins ?? prev.wins,
          }));
        })
        .catch(() => {
          // Exam-Reference: If stats fail, we keep the cached values so the UI stays usable.
        });
    } else {
      // if no user stored, redirect to login
      navigate("/login");
    }
  }, [navigate]);

  // ---- UPDATE PROFILE ----
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    // basic password validation
    if (newPassword && newPassword !== confirmPassword) {
      return setError("New passwords do not match.");
    }

    try {
      // only send fields that were changed
      const payload: UpdateProfilePayload = { username: user.username };
      if (dob) payload.dob = dob;
      if (newPassword) payload.password = newPassword;

      const response = await axios.put(
        "http://localhost:8000/api/auth/update",
        payload,
        { withCredentials: true }
      );

      // update local storage + state after successful update
      localStorage.setItem("user", JSON.stringify(response.data.user));
      setUser((prev) => ({ ...prev, ...response.data.user }));

      axios
        .get(`http://localhost:8000/api/users/stats/${user.username}`)
        .then((res) => {
          setUser((prev) => ({
            ...prev,
            coins: res.data?.coins ?? prev.coins,
            totalGames: res.data?.totalGames ?? prev.totalGames,
            wins: res.data?.wins ?? prev.wins,
          }));
        })
        .catch(() => {
          // Exam-Reference: Stats refresh is best-effort; we still show profile updates.
        });

      setMessage("Profile updated successfully! ✅");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Failed to update profile.");
      } else {
        setError("Failed to update profile.");
      }
    }
  };

  // ---- CALCULATIONS ----
  const winRate =
    user.totalGames > 0 ? Math.round((user.wins / user.totalGames) * 100) : 0;

  return (
    <div className="page">
      {/* ---- NAVBAR ---- */}
      <Navbar user={user} />

      <div className="profile-container">
        <div className="profile-header">
          <h2>Update Profile</h2>
          <p>Edit your account information</p>
        </div>

        <div className="profile-card">
          {error && <p style={{ color: "red", textAlign: "center" }}>{error}</p>}
          {message && <p style={{ color: "green", textAlign: "center" }}>{message}</p>}

          <form id="update-profile-form" onSubmit={handleUpdate}>
            <div className="form-group">
              <label className="form-label" htmlFor="username">
                Username
              </label>

              {/* username disabled to avoid conflicts */}
              <input
                type="text"
                id="username"
                className="form-input"
                value={user.username}
                disabled
              />

              <span className="form-hint">Cannot be changed after account creation</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="dob">
                Date of Birth
              </label>

              <input
                type="date"
                id="dob"
                className="form-input"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
              />
            </div>

            <div className="form-divider">
              <span>Change Password (Optional)</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="new-password">
                New Password
              </label>

              <input
                type="password"
                id="new-password"
                className="form-input"
                placeholder="Enter a new password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-new-password">
                Confirm New Password
              </label>

              <input
                type="password"
                id="confirm-new-password"
                className="form-input"
                placeholder="Re-enter your new password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-save">
                Save Changes
              </button>

              <button type="button" className="btn-cancel" onClick={() => navigate("/home")}>
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* ---- USER STATS DISPLAY ---- */}
        <div className="profile-info">
          <h3>Account Information</h3>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Total Games</span>
              <span className="info-value">{user.totalGames}</span>
            </div>

            <div className="info-item">
              <span className="info-label">Coin Balance</span>
              <span className="info-value">{user.coins} Coins</span>
            </div>

            <div className="info-item">
              <span className="info-label">Win Rate</span>
              <span className="info-value">{winRate}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}