import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const Vote = () => {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [election, setElection] = useState(null);
  const [message, setMessage] = useState("");
  const [hasVoted, setHasVoted] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { navigate("/login"); return; }
    if (sessionStorage.getItem("verified") !== "true") {
      navigate("/verify"); return;
    }
    fetchElectionAndCandidates(token);
  }, [navigate]);

  const fetchElectionAndCandidates = async (token) => {
    try {
      const elecRes = await fetch("http://localhost:5000/elections", {
        headers: { Authorization: token },
      });
      const elections = await elecRes.json();
      if (elections.length === 0) { setMessage("No elections available."); return; }

      const currentElection = elections[elections.length - 1];
      setElection(currentElection);

      if (currentElection.status === "closed") {
        setMessage("🔴 This election is currently closed. Voting is not allowed.");
        return;
      }

      const candRes = await fetch(
        `http://localhost:5000/candidates/${currentElection.id}`,
        { headers: { Authorization: token } }
      );
      const candData = await candRes.json();
      setCandidates(candData);

      const votedRes = await fetch(
        `http://localhost:5000/has-voted/${currentElection.id}`,
        { headers: { Authorization: token } }
      );
      const votedData = await votedRes.json();

      if (votedData.hasVoted) {
        setHasVoted(true);
        const savedCandidateId = localStorage.getItem("votedCandidateId");
        if (savedCandidateId) setSelected(parseInt(savedCandidateId));
      }

    } catch (err) {
      setMessage("Failed to load election data");
    }
  };

  const submitVote = async () => {
    if (!selected) { alert("Please select a candidate"); return; }
    const token = localStorage.getItem("token");
    try {
      const res = await fetch("http://localhost:5000/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify({ candidate_id: selected, election_id: election.id }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.error || "Vote failed"); return; }

      localStorage.setItem("voteReceipt", JSON.stringify(data.block));
      localStorage.setItem("votedCandidateId", selected);
      sessionStorage.removeItem("verified");
      navigate("/receipt");
    } catch (err) {
      alert("Cannot connect to server");
    }
  };

  return (
    <div className="card">
      <h2>🗳️ Cast Your Vote</h2>
      {election && (
        <h3 style={{ color: "#94a3b8", marginBottom: "20px" }}>
          {election.title}
        </h3>
      )}

      {/* Already voted banner */}
      {hasVoted && (
        <div style={{
          padding: "12px 16px",
          background: "rgba(74,222,128,0.1)",
          border: "1px solid #4ade80",
          borderRadius: "10px",
          color: "#4ade80",
          fontWeight: "600",
          textAlign: "center",
          marginBottom: "20px",
          fontSize: "14px"
        }}>
          ✅ You have already voted. Your selection is shown below.
        </div>
      )}

      {/* Error / closed message */}
      {message && (
        <div style={{
          padding: "16px",
          background: "rgba(248,113,113,0.1)",
          border: "1px solid #f87171",
          borderRadius: "12px",
          color: "#f87171",
          fontWeight: "600",
          textAlign: "center",
          marginBottom: "16px"
        }}>
          {message}
        </div>
      )}

      {/* ✅ UPDATED — Candidates with images */}
      {!message && candidates.map((c) => (
        <div
          key={c.id}
          className="candidate-option"
          onClick={() => { if (!hasVoted) setSelected(c.id); }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            padding: "12px 16px",
            marginBottom: "10px",
            borderRadius: "12px",
            border: selected === c.id
              ? "1px solid #a78bfa"
              : "1px solid rgba(255,255,255,0.1)",
            background: selected === c.id
              ? "rgba(167,139,250,0.15)"
              : "rgba(255,255,255,0.05)",
            cursor: hasVoted ? "default" : "pointer",
            opacity: hasVoted && selected !== c.id ? 0.5 : 1,
            transition: "all 0.2s"
          }}
        >
          {/* ✅ Candidate photo or initial avatar */}
          {c.image ? (
            <img
              src={`http://localhost:5000${c.image}`}
              alt={c.name}
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                objectFit: "cover",
                flexShrink: 0,
                border: selected === c.id
                  ? "2px solid #a78bfa"
                  : "2px solid rgba(255,255,255,0.2)"
              }}
            />
          ) : (
            <div style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "22px",
              fontWeight: "700",
              color: "#fff",
              flexShrink: 0,
              border: selected === c.id
                ? "2px solid #a78bfa"
                : "2px solid rgba(255,255,255,0.2)"
            }}>
              {c.name.charAt(0).toUpperCase()}
            </div>
          )}

          {/* ✅ Radio + Name + voted badge */}
          <div style={{ flex: 1 }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "10px"
            }}>
              <input
                type="radio"
                name="vote"
                value={c.id}
                checked={selected === c.id}
                onChange={() => { if (!hasVoted) setSelected(c.id); }}
                disabled={hasVoted}
                style={{ accentColor: "#a78bfa", width: "16px", height: "16px" }}
              />
              <label style={{
                cursor: hasVoted ? "default" : "pointer",
                fontSize: "16px",
                fontWeight: "600",
                color: "#e2e8f0"
              }}>
                {c.name}
              </label>

              {/* ✅ Your vote badge */}
              {hasVoted && selected === c.id && (
                <span style={{
                  fontSize: "12px",
                  background: "rgba(74,222,128,0.2)",
                  border: "1px solid #4ade80",
                  color: "#4ade80",
                  padding: "2px 10px",
                  borderRadius: "10px",
                  fontWeight: "600"
                }}>
                  ✅ Your Vote
                </span>
              )}
            </div>
          </div>
        </div>
      ))}

      {/* Submit button */}
      {!message && !hasVoted && (
        <button
          onClick={submitVote}
          style={{ marginTop: "20px" }}
        >
          Submit Vote
        </button>
      )}

      {/* Back button after voted */}
      {hasVoted && (
        <button
          className="secondary"
          onClick={() => navigate("/dashboard")}
          style={{ marginTop: "16px" }}
        >
          ← Back to Dashboard
        </button>
      )}
    </div>
  );
};

export default Vote;