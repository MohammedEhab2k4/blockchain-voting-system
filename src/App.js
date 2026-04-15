import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Vote from "./pages/Vote";
import Admin from "./pages/Admin";
import Receipt from "./pages/Receipt";
import Dashboard from "./pages/Dashboard";
import Verify from "./pages/Verify";
import Home from "./pages/Home";
import "./App.css";

// ================= NAVBAR =================
const Navbar = () => {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [role, setRole] = useState(localStorage.getItem("role"));

  useEffect(() => {
    const checkAuth = () => {
      setToken(localStorage.getItem("token"));
      setRole(localStorage.getItem("role"));
    };
    const interval = setInterval(checkAuth, 500);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    setToken(null);
    setRole(null);
    window.location.href = "/";
  };

  return (
    <div className="navbar">
      <h2>🔗 Blockchain Voting</h2>
      <div className="nav-links">
        <Link to="/">Home</Link> {/* ✅ always visible */}
        {!token && <Link to="/login">Login</Link>}
        {!token && <Link to="/register">Register</Link>}
        {token && role === "voter" && <Link to="/dashboard">Dashboard</Link>}
        {token && role === "voter" && <Link to="/verify">Vote</Link>}
        {token && role === "admin" && <Link to="/admin">Admin</Link>}
        {token && (
          <a href="#" onClick={(e) => { e.preventDefault(); handleLogout(); }}
            style={{ color: "#f87171", fontWeight: "600" }}>
            Logout
          </a>
        )}
      </div>
    </div>
  );
};

// ================= APP =================
function App() {
  return (
    <Router>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<div className="card"><Login /></div>} />
        <Route path="/register" element={<div className="card"><Register /></div>} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/vote" element={<div className="card"><Vote /></div>} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/receipt" element={<div className="card"><Receipt /></div>} />
      </Routes>
      <div className="footer">© 2026 Blockchain Voting System</div>
    </Router>
  );
}

export default App;