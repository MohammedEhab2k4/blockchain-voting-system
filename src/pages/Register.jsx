import { useState } from "react";
import { useNavigate } from "react-router-dom";

function Register() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "voter",
    adminCode: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showAdminCode, setShowAdminCode] = useState(false);
  const [nameError, setNameError] = useState(""); // ✅ NEW
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // ✅ NEW — Name validation function
  const validateName = (value) => {
    if (!value) return "";
    if (/[^a-zA-Z\s]/.test(value)) {
      return "Name should contain alphabets only!";
    }
    return "";
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      alert("All fields are required");
      return;
    }

    // ✅ NEW — Block submit if name has numbers/special chars
    if (validateName(form.name)) {
      alert("❌ Name should contain alphabets only!");
      return;
    }

    if (form.password !== form.confirmPassword) {
      alert("❌ Passwords do not match!");
      return;
    }

    if (form.password.length < 6) {
      alert("❌ Password must be at least 6 characters!");
      return;
    }

    if (form.role === "admin" && form.adminCode !== "ADMIN2026") {
      alert("❌ Invalid admin code! You will be registered as a voter.");
      setForm({ ...form, role: "voter", adminCode: "" });
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
          adminCode: form.adminCode,
        }),
      });

      const data = await res.json();
      if (!res.ok) { alert(data.error || "Registration failed"); return; }
      alert("✅ Registered successfully! Please login.");
      navigate("/login");
    } catch (err) {
      alert("Cannot connect to server");
    }
  };

  const getStrength = (pwd) => {
    if (pwd.length === 0) return null;
    if (pwd.length < 6) return { label: "Weak", color: "#f87171", width: "33%" };
    if (pwd.length < 10) return { label: "Medium", color: "#f59e0b", width: "66%" };
    return { label: "Strong", color: "#4ade80", width: "100%" };
  };
  const strength = getStrength(form.password);

  return (
    <div className="card">
      <h2>Register</h2>
      <form onSubmit={handleRegister}>

        {/* NAME ✅ UPDATED */}
        <input
          type="text"
          name="name"
          placeholder="Full Name"
          value={form.name}
          onChange={(e) => {
            handleChange(e);
            setNameError(validateName(e.target.value));
          }}
          style={{
            borderColor: nameError
              ? "#f87171"
              : form.name && !nameError
              ? "#4ade80"
              : "rgba(255,255,255,0.15)"
          }}
        />
        {/* ✅ Error message shown live */}
        {nameError && (
          <p style={{
            fontSize: "12px",
            color: "#f87171",
            marginTop: "-12px",
            marginBottom: "12px"
          }}>
            ❌ {nameError}
          </p>
        )}

        {/* EMAIL */}
        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
        />

        {/* PASSWORD */}
        <div style={{ position: "relative" }}>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            style={{ paddingRight: "48px" }}
          />
          <span
            onClick={() => setShowPassword(!showPassword)}
            style={{
              position: "absolute",
              right: "14px",
              top: "50%",
              transform: "translateY(-70%)",
              cursor: "pointer",
              fontSize: "18px",
              color: "#94a3b8",
              userSelect: "none"
            }}
          >
            {showPassword ? "🙈" : "👁️"}
          </span>
        </div>

        {/* PASSWORD STRENGTH BAR */}
        {strength && (
          <div style={{ marginBottom: "16px", marginTop: "-8px" }}>
            <div style={{
              height: "4px",
              borderRadius: "4px",
              background: "rgba(255,255,255,0.1)",
              marginBottom: "4px"
            }}>
              <div style={{
                height: "100%",
                width: strength.width,
                background: strength.color,
                borderRadius: "4px",
                transition: "width 0.3s"
              }} />
            </div>
            <p style={{ fontSize: "12px", color: strength.color, margin: "0" }}>
              Password strength: {strength.label}
            </p>
          </div>
        )}

        {/* CONFIRM PASSWORD */}
        <div style={{ position: "relative" }}>
          <input
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            placeholder="Confirm Password"
            value={form.confirmPassword}
            onChange={handleChange}
            style={{
              paddingRight: "48px",
              borderColor: form.confirmPassword
                ? form.password === form.confirmPassword
                  ? "#4ade80"
                  : "#f87171"
                : "rgba(255,255,255,0.15)"
            }}
          />
          <span
            onClick={() => setShowConfirm(!showConfirm)}
            style={{
              position: "absolute",
              right: "14px",
              top: "50%",
              transform: "translateY(-70%)",
              cursor: "pointer",
              fontSize: "18px",
              color: "#94a3b8",
              userSelect: "none"
            }}
          >
            {showConfirm ? "🙈" : "👁️"}
          </span>
        </div>

        {/* MATCH INDICATOR */}
        {form.confirmPassword.length > 0 && (
          <p style={{
            fontSize: "12px",
            marginTop: "-12px",
            marginBottom: "16px",
            color: form.password === form.confirmPassword ? "#4ade80" : "#f87171"
          }}>
            {form.password === form.confirmPassword
              ? "✅ Passwords match"
              : "❌ Passwords do not match"}
          </p>
        )}

        {/* ROLE */}
        <select name="role" value={form.role} onChange={handleChange}>
          <option value="voter">Voter</option>
          <option value="admin">Admin</option>
        </select>

        {/* ADMIN CODE */}
        {form.role === "admin" && (
          <div style={{ position: "relative" }}>
            <input
              name="adminCode"
              type={showAdminCode ? "text" : "password"}
              placeholder="Enter Admin Secret Code"
              value={form.adminCode}
              onChange={handleChange}
              style={{ paddingRight: "48px" }}
            />
            <span
              onClick={() => setShowAdminCode(!showAdminCode)}
              style={{
                position: "absolute",
                right: "14px",
                top: "50%",
                transform: "translateY(-70%)",
                cursor: "pointer",
                fontSize: "18px",
                color: "#94a3b8",
                userSelect: "none"
              }}
            >
              {showAdminCode ? "🙈" : "👁️"}
            </span>
          </div>
        )}

        <button type="submit">Register</button>
      </form>
    </div>
  );
}

export default Register;