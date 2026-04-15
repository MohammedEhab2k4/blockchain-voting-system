import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const navigate = useNavigate();
  const [election, setElection] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resultsPublished, setResultsPublished] = useState(false); // ✅ NEW
  const [results, setResults] = useState([]);                       // ✅ NEW
  const name = localStorage.getItem("name") || "Voter";
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) { navigate("/login"); return; }
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      // Fetch latest election
      const elecRes = await fetch("http://localhost:5000/elections", {
        headers: { Authorization: token },
      });
      const elections = await elecRes.json();
      if (elections.length === 0) { setLoading(false); return; }
      const current = elections[elections.length - 1];
      setElection(current);

      // Check if voter already voted
      const votedRes = await fetch(
        `http://localhost:5000/has-voted/${current.id}`,
        { headers: { Authorization: token } }
      );
      const votedData = await votedRes.json();
      setHasVoted(votedData.hasVoted);

      // Load receipt from localStorage if exists
      const savedReceipt = localStorage.getItem("voteReceipt");
      if (savedReceipt) setReceipt(JSON.parse(savedReceipt));

      // ✅ NEW — Check if results are published
      const statusRes = await fetch(
        `http://localhost:5000/results-status/${current.id}`
      );
      const statusData = await statusRes.json();
      setResultsPublished(statusData.published);

      // ✅ NEW — Fetch results only if published
      if (statusData.published) {
        const resRes = await fetch(
          `http://localhost:5000/results/${current.id}`,
          { headers: { Authorization: token } }
        );
        const resData = await resRes.json();
        setResults(resData);
      }

    } catch (err) {
      console.error("Dashboard load failed");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div style={{
      textAlign: "center", marginTop: "80px",
      color: "#a78bfa", fontSize: "18px"
    }}>
      Loading your dashboard...
    </div>
  );

  const maxVotes = Math.max(
    ...results.map((r) => parseInt(r.vote_count) || 0), 1
  );

  return (
    <div className="dashboard-container">

      {/* WELCOME BANNER */}
      <div className="dashboard-banner">
        <div>
          <h1>👋 Welcome, {name}!</h1>
          <p>Here's your voting dashboard</p>
        </div>
        <button
          className="secondary"
          style={{ width: "auto", padding: "10px 24px" }}
          onClick={() => { localStorage.clear(); navigate("/"); }}
        >
          Logout
        </button>
      </div>

      {/* STATS ROW */}
      <div className="dashboard-stats">

        <div className="stat-card">
          <div className="stat-icon">🗳️</div>
          <div>
            <p className="stat-label">Current Election</p>
            <p className="stat-value">{election ? election.title : "None"}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            {election?.status === "open" ? "🟢" : "🔴"}
          </div>
          <div>
            <p className="stat-label">Election Status</p>
            <p className="stat-value" style={{
              color: election?.status === "open" ? "#4ade80" : "#f87171"
            }}>
              {election?.status === "open" ? "Open" : "Closed"}
            </p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">{hasVoted ? "✅" : "⏳"}</div>
          <div>
            <p className="stat-label">Your Vote</p>
            <p className="stat-value" style={{
              color: hasVoted ? "#4ade80" : "#f59e0b"
            }}>
              {hasVoted ? "Submitted" : "Not Yet Voted"}
            </p>
          </div>
        </div>

      </div>

      {/* ACTION CARD */}
      <div className="dashboard-action">

        {election?.status === "closed" && (
          <div className="dashboard-msg invalid">
            🔴 The election is currently <strong>closed</strong>.
            Please wait for the admin to open it.
          </div>
        )}

        {election?.status === "open" && hasVoted && (
          <div className="dashboard-msg valid">
            ✅ You have already cast your vote for this election.
            Thank you for participating!
          </div>
        )}

        {election?.status === "open" && !hasVoted && (
          <div className="dashboard-msg info">
            🟢 The election is open! You haven't voted yet.
            Cast your vote now.
          </div>
        )}

        {!election && (
          <div className="dashboard-msg invalid">
            ⚠️ No election is currently available.
          </div>
        )}

        <div className="dashboard-buttons">
          {election?.status === "open" && !hasVoted && (
            <button onClick={() => navigate("/verify")}>
              🗳️ Cast Your Vote
            </button>
          )}
          {hasVoted && receipt && (
            <button
              className="secondary"
              onClick={() => navigate("/receipt")}
            >
              🧾 View My Receipt
            </button>
          )}
        </div>

      </div>

      {/* RECEIPT PREVIEW */}
      {hasVoted && receipt && (
        <div className="dashboard-receipt">
          <h2>🧾 Your Vote Receipt</h2>
          <div className="receipt-grid">
            <div className="receipt-item">
              <span className="receipt-label">Block #</span>
              <span className="receipt-value">{receipt.index}</span>
            </div>
            <div className="receipt-item">
              <span className="receipt-label">Timestamp</span>
              <span className="receipt-value">
                {new Date(receipt.timestamp).toLocaleString()}
              </span>
            </div>
            <div className="receipt-item full">
              <span className="receipt-label">Block Hash</span>
              <span className="receipt-value mono">{receipt.hash}</span>
            </div>
            <div className="receipt-item full">
              <span className="receipt-label">Previous Hash</span>
              <span className="receipt-value mono">{receipt.previousHash}</span>
            </div>
          </div>
        </div>
      )}

      {/* ✅ NEW — RESULTS SECTION */}
      {resultsPublished && results.length > 0 ? (
        <div style={{
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "16px",
          padding: "24px",
          marginTop: "24px"
        }}>
          <h2 style={{
            color: "#a78bfa",
            marginBottom: "6px",
            fontSize: "20px"
          }}>
            📊 Election Results
          </h2>
          <p style={{
            color: "#64748b",
            fontSize: "13px",
            marginBottom: "20px"
          }}>
            Results published by admin
          </p>

          {results.map((r, i) => {
            const total = results.reduce(
              (sum, x) => sum + parseInt(x.vote_count), 0
            );
            const pct = total > 0
              ? Math.round((r.vote_count / total) * 100)
              : 0;
            const isWinner = i === 0;

            return (
              <div key={i} style={{ marginBottom: "16px" }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "6px",
                  alignItems: "center"
                }}>
                  <span style={{
                    color: "#e2e8f0",
                    fontWeight: "600",
                    fontSize: "15px"
                  }}>
                    {isWinner ? "🏆 " : ""}{r.name}
                  </span>
                  <span style={{
                    color: "#a78bfa",
                    fontWeight: "700",
                    fontSize: "14px"
                  }}>
                    {r.vote_count} votes ({pct}%)
                  </span>
                </div>
                {/* Progress bar */}
                <div style={{
                  height: "10px",
                  background: "rgba(255,255,255,0.08)",
                  borderRadius: "6px",
                  overflow: "hidden"
                }}>
                  <div style={{
                    height: "100%",
                    width: `${pct}%`,
                    background: isWinner
                      ? "linear-gradient(90deg, #4ade80, #16a34a)"
                      : "linear-gradient(90deg, #a78bfa, #7c3aed)",
                    borderRadius: "6px",
                    transition: "width 0.6s ease"
                  }} />
                </div>
              </div>
            );
          })}

          {/* Winner announcement */}
          {results[0] && (
            <div style={{
              marginTop: "20px",
              padding: "14px 18px",
              background: "rgba(74,222,128,0.08)",
              border: "1px solid #4ade80",
              borderRadius: "12px",
              textAlign: "center"
            }}>
              <p style={{
                color: "#4ade80",
                fontWeight: "700",
                fontSize: "16px"
              }}>
                🏆 Winner: {results[0].name} with {results[0].vote_count} votes!
              </p>
            </div>
          )}
        </div>

      ) : !resultsPublished ? (
        // ✅ Results not yet published message
        <div style={{
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "16px",
          padding: "24px",
          marginTop: "24px",
          textAlign: "center"
        }}>
          <div style={{ fontSize: "36px", marginBottom: "10px" }}>🔒</div>
          <p style={{
            color: "#94a3b8",
            fontWeight: "600",
            fontSize: "15px",
            marginBottom: "6px"
          }}>
            Results Not Yet Published
          </p>
          <p style={{ color: "#64748b", fontSize: "13px" }}>
            Results will be visible once the admin publishes them.
          </p>
        </div>
      ) : null}

    </div>
  );
};

export default Dashboard;