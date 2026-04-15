import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const Verify = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [voterId, setVoterId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) { navigate("/login"); return; }
    if (sessionStorage.getItem("verified") === "true") {
      navigate("/vote");
    }
  }, []);

  const handleVerify = async () => {
    if (!name || !voterId) {
      setError("Please fill in all fields");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/verify-voter", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token,
        },
        body: JSON.stringify({ name, voter_id: voterId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
        setLoading(false);
        return;
      }
      sessionStorage.setItem("verified", "true");
      navigate("/vote");
    } catch (err) {
      setError("Cannot connect to server");
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <div style={{ textAlign: "center", marginBottom: "24px" }}>
        <div style={{ fontSize: "48px", marginBottom: "12px" }}>🪪</div>
        <h2 style={{ marginBottom: "8px" }}>Voter Verification</h2>
        <p style={{ color: "#94a3b8", fontSize: "14px" }}>
          Please verify your identity before casting your vote
        </p>
      </div>

      {/* NAME FIELD */}
      <label style={{
        display: "block", fontSize: "13px",
        color: "#94a3b8", marginBottom: "6px"
      }}>
        Full Name
      </label>
      <input
        type="text"
        placeholder="Enter your registered full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      {/* VOTER ID FIELD */}
      <label style={{
        display: "block", fontSize: "13px",
        color: "#94a3b8", marginBottom: "6px"
      }}>
        Voter ID (EPIC Number)
      </label>
      <input
        type="text"
        placeholder="e.g. ABC1234567"
        value={voterId}
        onChange={(e) => setVoterId(e.target.value.toUpperCase())}
        maxLength={10}
      />

      {/* FORMAT HINT */}
      <div style={{
        background: "rgba(167,139,250,0.08)",
        border: "1px solid rgba(167,139,250,0.3)",
        borderRadius: "8px",
        padding: "10px 14px",
        marginBottom: "16px",
        fontSize: "13px",
        color: "#a78bfa"
      }}>
        💡 Voter ID format: <strong>3 letters + 7 digits</strong> (e.g. ABC1234567 or YCV0164822)
      </div>

      {/* ERROR MESSAGE */}
      {error && (
        <div style={{
          padding: "12px 16px",
          background: "rgba(248,113,113,0.1)",
          border: "1px solid #f87171",
          borderRadius: "10px",
          color: "#f87171",
          fontSize: "14px",
          fontWeight: "600",
          marginBottom: "16px",
          textAlign: "center"
        }}>
          ❌ {error}
        </div>
      )}

      {/* VERIFY BUTTON */}
      <button onClick={handleVerify} disabled={loading}>
        {loading ? "Verifying..." : "🪪 Verify & Proceed to Vote"}
      </button>

      {/* BACK BUTTON */}
      <button
        className="secondary"
        onClick={() => navigate("/dashboard")}
        style={{ marginTop: "10px" }}
      >
        ← Back to Dashboard
      </button>
    </div>
  );
};

export default Verify;