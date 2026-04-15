import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const Admin = () => {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [electionTitle, setElectionTitle] = useState("");
  const [electionStatus, setElectionStatus] = useState("open");
  const [blockchain, setBlockchain] = useState(null);
  const [newElection, setNewElection] = useState("");
  const [newCandidate, setNewCandidate] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [electionId, setElectionId] = useState(null);
  const [tamperMsg, setTamperMsg] = useState("");
  const [newCycleTitle, setNewCycleTitle] = useState("");
  const [resultsPublished, setResultsPublished] = useState(false); // ✅ NEW
  const [candidateImage, setCandidateImage] = useState(null);      // ✅ NEW
  const [imagePreview, setImagePreview] = useState(null);          // ✅ NEW

  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) { navigate("/login"); return; }
    fetchResults();
    fetchBlockchain();
    // eslint-disable-next-line
  }, []);

  const fetchResults = async () => {
    try {
      const elecRes = await fetch("http://localhost:5000/elections", {
        headers: { Authorization: token },
      });
      const elections = await elecRes.json();
      if (elections.length === 0) return;
      const current = elections[elections.length - 1];
      setElectionTitle(current.title);
      setElectionId(current.id);
      setElectionStatus(current.status);

      const candRes = await fetch(
        `http://localhost:5000/candidates/${current.id}`,
        { headers: { Authorization: token } }
      );
      setCandidates(await candRes.json());

      const resRes = await fetch(
        `http://localhost:5000/results/${current.id}`,
        { headers: { Authorization: token } }
      );
      setResults(await resRes.json());

      // ✅ NEW — fetch results published status
      const statusRes = await fetch(
        `http://localhost:5000/results-status/${current.id}`
      );
      const statusData = await statusRes.json();
      setResultsPublished(statusData.published);

    } catch (err) {
      console.error("Failed to fetch results");
    }
  };

  const fetchBlockchain = async () => {
    try {
      const res = await fetch("http://localhost:5000/blockchain", {
        headers: { Authorization: token },
      });
      setBlockchain(await res.json());
    } catch (err) {
      console.error("Failed to fetch blockchain");
    }
  };

  const createElection = async () => {
    if (!newElection) { alert("Enter election title"); return; }
    try {
      const res = await fetch("http://localhost:5000/create-election", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify({ title: newElection }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.error); return; }
      alert("✅ Election created!");
      setNewElection("");
      fetchResults();
    } catch (err) {
      alert("Failed to create election");
    }
  };

  // ✅ UPDATED — addCandidate now sends image via FormData
  const addCandidate = async () => {
    if (!newCandidate) { alert("Enter candidate name"); return; }
    if (!electionId) { alert("No election found"); return; }
    try {
      const formData = new FormData();
      formData.append("name", newCandidate);
      formData.append("election_id", electionId);
      if (candidateImage) formData.append("image", candidateImage);

      const res = await fetch("http://localhost:5000/add-candidate", {
        method: "POST",
        headers: { Authorization: token }, // ⚠️ NO Content-Type! FormData sets it
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) { alert(data.error); return; }
      alert("✅ Candidate added!");
      setNewCandidate("");
      setCandidateImage(null);
      setImagePreview(null);
      fetchResults();
    } catch (err) {
      alert("Failed to add candidate");
    }
  };

  const deleteCandidate = async (id) => {
    const confirm = window.confirm("Are you sure you want to delete this candidate?");
    if (!confirm) return;
    try {
      const res = await fetch(`http://localhost:5000/delete-candidate/${id}`, {
        method: "DELETE",
        headers: { Authorization: token },
      });
      const data = await res.json();
      if (!res.ok) { alert(data.error); return; }
      alert("✅ Candidate deleted!");
      fetchResults();
    } catch (err) {
      alert("Failed to delete candidate");
    }
  };

  const toggleElection = async () => {
    if (!electionId) { alert("No election found"); return; }
    try {
      const res = await fetch(`http://localhost:5000/toggle-election/${electionId}`, {
        method: "POST",
        headers: { Authorization: token },
      });
      const data = await res.json();
      if (!res.ok) { alert(data.error); return; }
      setElectionStatus(data.status);
      alert(`✅ ${data.message}`);
    } catch (err) {
      alert("Failed to toggle election");
    }
  };

  // ✅ NEW — Publish results
  const publishResults = async () => {
    try {
      const res = await fetch(
        `http://localhost:5000/publish-results/${electionId}`,
        { method: "POST", headers: { Authorization: token } }
      );
      const data = await res.json();
      if (!res.ok) { alert(data.error); return; }
      alert("✅ Results published! Voters can now see results.");
      setResultsPublished(true);
    } catch (err) {
      alert("Failed to publish results");
    }
  };

  const startNewCycle = async () => {
    if (!newCycleTitle) { alert("Please enter a title for the new election"); return; }
    const confirm = window.confirm(
      `⚠️ This will:\n\n` +
      `✅ Close the current election\n` +
      `✅ Create new election: "${newCycleTitle}"\n` +
      `✅ Reset the blockchain\n` +
      `✅ Old votes kept for history\n\n` +
      `Are you sure?`
    );
    if (!confirm) return;
    try {
      const res = await fetch("http://localhost:5000/new-election-cycle", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: token },
        body: JSON.stringify({ title: newCycleTitle }),
      });
      const data = await res.json();
      if (!res.ok) { alert(data.error); return; }
      alert(`✅ ${data.message}\nNew election: "${data.election.title}" is now open!`);
      setNewCycleTitle("");
      fetchResults();
      fetchBlockchain();
    } catch (err) {
      alert("Failed to start new cycle");
    }
  };

  const simulateTamper = async () => {
    try {
      const res = await fetch("http://localhost:5000/tamper-test", {
        method: "POST",
        headers: { Authorization: token },
      });
      const data = await res.json();
      setTamperMsg(data.message);
      fetchBlockchain();
    } catch (err) {
      alert("Failed to run tamper test");
    }
  };

  const resetBlockchain = async () => {
    try {
      const res = await fetch("http://localhost:5000/reset-blockchain", {
        method: "POST",
        headers: { Authorization: token },
      });
      const data = await res.json();
      setTamperMsg(data.message);
      fetchBlockchain();
    } catch (err) {
      alert("Failed to reset");
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const maxVotes = Math.max(...results.map((r) => parseInt(r.vote_count) || 0), 1);

  return (
    <div className="admin-container">

      {/* ── ROW 1: RESULTS (full width) ── */}
      <div className="admin-full">
        <div className="card">
          <h2>📊 Voting Results</h2>
          <h3>{electionTitle}</h3>
          <div style={{ marginBottom: "16px" }}>
            <span className={`badge ${electionStatus === "open" ? "valid" : "invalid"}`}>
              {electionStatus === "open" ? "🟢 Election Open" : "🔴 Election Closed"}
            </span>
          </div>

          {results.length === 0 ? (
            <p>No votes recorded yet</p>
          ) : (
            results.map((r, i) => (
              <div className="result-row" key={i}>
                <div className="label">
                  <span>{r.name}</span>
                  <span>{r.vote_count} vote(s)</span>
                </div>
                <div
                  className="result-bar"
                  style={{ width: `${(r.vote_count / maxVotes) * 100}%` }}
                />
              </div>
            ))
          )}

          {/* ✅ NEW — Publish Results Button */}
          {!resultsPublished ? (
            <button
              onClick={publishResults}
              style={{
                marginTop: "20px",
                background: "linear-gradient(135deg, #4ade80, #16a34a)",
                color: "#fff",
                border: "none",
                padding: "12px 24px",
                borderRadius: "10px",
                fontWeight: "700",
                cursor: "pointer",
                width: "100%"
              }}
            >
              📢 Publish Results to Voters
            </button>
          ) : (
            <div style={{
              marginTop: "16px",
              padding: "12px",
              background: "rgba(74,222,128,0.1)",
              border: "1px solid #4ade80",
              borderRadius: "10px",
              color: "#4ade80",
              textAlign: "center",
              fontWeight: "600"
            }}>
              ✅ Results are published and visible to voters!
            </div>
          )}

          <button
            className="secondary"
            onClick={handleLogout}
            style={{ marginTop: "20px" }}
          >
            Logout
          </button>
        </div>
      </div>

      {/* ADMIN ONLY TOOLS */}
      {role === "admin" && (
        <>
          {/* ── ROW 2: Create Election + Election Status ── */}
          <div className="admin-grid">

            <div className="card">
              <h2>🗳️ Create Election</h2>
              <input
                type="text"
                placeholder="Election title"
                value={newElection}
                onChange={(e) => setNewElection(e.target.value)}
              />
              <button onClick={createElection}>Create Election</button>
            </div>

            <div className="card">
              <h2>⚡ Election Status</h2>
              <p style={{ color: "#94a3b8", marginBottom: "16px" }}>
                Current Election:{" "}
                <strong style={{ color: "#e2e8f0" }}>{electionTitle || "None"}</strong>
              </p>
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px",
                background: "rgba(255,255,255,0.05)",
                borderRadius: "12px",
                marginBottom: "16px"
              }}>
                <div>
                  <p style={{ color: "#94a3b8", fontSize: "13px", marginBottom: "4px" }}>Status</p>
                  <span className={`badge ${electionStatus === "open" ? "valid" : "invalid"}`}>
                    {electionStatus === "open" ? "🟢 Open" : "🔴 Closed"}
                  </span>
                </div>
                <button
                  onClick={toggleElection}
                  style={{
                    width: "auto",
                    padding: "10px 24px",
                    background: electionStatus === "open"
                      ? "linear-gradient(135deg, #f87171, #dc2626)"
                      : "linear-gradient(135deg, #4ade80, #16a34a)",
                    marginTop: "0"
                  }}
                >
                  {electionStatus === "open" ? "🔒 Close Election" : "🔓 Open Election"}
                </button>
              </div>
              <p style={{ color: "#64748b", fontSize: "12px" }}>
                ⚠️ When closed, voters cannot cast new votes.
              </p>
            </div>

          </div>

          {/* ── ROW 3: New Election Cycle + Add Candidate ── */}
          <div className="admin-grid">

            <div className="card">
              <h2>🔄 Start New Election Cycle</h2>
              <p style={{ color: "#94a3b8", marginBottom: "16px", fontSize: "13px" }}>
                Closes current election, creates a new one and resets the blockchain.
                Old votes are kept for history.
              </p>
              <div style={{
                background: "rgba(251,191,36,0.08)",
                border: "1px solid #f59e0b",
                borderRadius: "10px",
                padding: "12px 16px",
                marginBottom: "16px",
                fontSize: "13px",
                color: "#f59e0b"
              }}>
                ⚠️ Current election <strong>"{electionTitle}"</strong> will be closed and archived.
              </div>
              <input
                type="text"
                placeholder="New election title e.g. Student Council 2027"
                value={newCycleTitle}
                onChange={(e) => setNewCycleTitle(e.target.value)}
              />
              <button
                onClick={startNewCycle}
                style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}
              >
                🔄 Start New Election Cycle
              </button>
            </div>

            {/* ✅ UPDATED — Add Candidate with image upload */}
            <div className="card">
              <h2>👤 Add Candidate</h2>
              <p style={{ marginBottom: "12px", color: "#94a3b8" }}>
                Adding to: <strong>{electionTitle || "No election yet"}</strong>
              </p>
              <input
                type="text"
                placeholder="Candidate name"
                value={newCandidate}
                onChange={(e) => setNewCandidate(e.target.value)}
              />

              {/* ✅ Image upload */}
              <p style={{ color: "#94a3b8", fontSize: "13px", marginBottom: "8px" }}>
                Candidate Photo (optional):
              </p>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  setCandidateImage(e.target.files[0]);
                  setImagePreview(URL.createObjectURL(e.target.files[0]));
                }}
                style={{
                  color: "#e2e8f0",
                  marginBottom: "12px",
                  fontSize: "13px"
                }}
              />

              {/* ✅ Image preview */}
              {imagePreview && (
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  marginBottom: "12px"
                }}>
                  <img
                    src={imagePreview}
                    alt="preview"
                    style={{
                      width: "64px",
                      height: "64px",
                      borderRadius: "50%",
                      objectFit: "cover",
                      border: "2px solid #a78bfa"
                    }}
                  />
                  <div>
                    <p style={{ color: "#4ade80", fontSize: "13px", fontWeight: "600" }}>
                      ✅ Image selected
                    </p>
                    <p
                      style={{
                        color: "#f87171",
                        fontSize: "12px",
                        cursor: "pointer"
                      }}
                      onClick={() => {
                        setCandidateImage(null);
                        setImagePreview(null);
                      }}
                    >
                      ✕ Remove
                    </p>
                  </div>
                </div>
              )}

              <button onClick={addCandidate}>Add Candidate</button>

              {/* Candidates list */}
              {candidates.length > 0 && (
                <div style={{ marginTop: "16px" }}>
                  <p style={{ marginBottom: "8px", color: "#94a3b8" }}>Current candidates:</p>
                  {candidates.map((c, i) => (
                    <div key={i} style={{
                      padding: "8px 12px",
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: "8px",
                      marginBottom: "6px",
                      color: "#e2e8f0",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "10px"
                    }}>
                      {/* ✅ Show candidate image in list */}
                      {c.image ? (
                        <img
                          src={`http://localhost:5000${c.image}`}
                          alt={c.name}
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "50%",
                            objectFit: "cover",
                            border: "1px solid #a78bfa",
                            flexShrink: 0
                          }}
                        />
                      ) : (
                        <div style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "50%",
                          background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "16px",
                          fontWeight: "700",
                          color: "#fff",
                          flexShrink: 0
                        }}>
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <span style={{ flex: 1 }}>{c.name}</span>
                      <button
                        onClick={() => deleteCandidate(c.id)}
                        style={{
                          width: "auto",
                          padding: "4px 12px",
                          fontSize: "12px",
                          background: "rgba(248,113,113,0.2)",
                          border: "1px solid #f87171",
                          color: "#f87171",
                          borderRadius: "6px",
                          cursor: "pointer",
                          marginTop: "0"
                        }}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* ── ROW 4: Tamper Detection (full width) ── */}
          <div className="admin-full">
            <div className="card">
              <h2>🔐 Tamper Detection</h2>
              <p style={{ color: "#94a3b8", marginBottom: "16px" }}>
                Simulate a tampering attack on the blockchain and see if it gets detected.
              </p>
              {tamperMsg && (
                <div style={{
                  padding: "12px 16px",
                  borderRadius: "10px",
                  marginBottom: "16px",
                  background: tamperMsg.includes("TAMPERED") || tamperMsg.includes("detected")
                    ? "rgba(248,113,113,0.1)"
                    : "rgba(74,222,128,0.1)",
                  border: tamperMsg.includes("TAMPERED") || tamperMsg.includes("detected")
                    ? "1px solid #f87171"
                    : "1px solid #4ade80",
                  color: tamperMsg.includes("TAMPERED") || tamperMsg.includes("detected")
                    ? "#f87171"
                    : "#4ade80",
                  fontWeight: "600"
                }}>
                  {tamperMsg}
                </div>
              )}
              <div style={{ display: "flex", gap: "16px" }}>
                <button className="danger" onClick={simulateTamper}>
                  ⚠️ Simulate Tamper Attack
                </button>
                <button className="secondary" onClick={resetBlockchain}>
                  🔄 Reset Blockchain
                </button>
              </div>
            </div>
          </div>

        </>
      )}

      {/* ── ROW 5: Blockchain Ledger (full width) ── */}
      {blockchain && (
        <div className="admin-full">
          <div className="card">
            <h2>⛓️ Blockchain Ledger</h2>
            <div style={{ marginBottom: "16px", display: "flex", alignItems: "center", gap: "12px" }}>
              <span className={`badge ${blockchain.isValid ? "valid" : "invalid"}`}>
                {blockchain.isValid ? "✅ Valid" : "❌ Tampered!"}
              </span>
              <span style={{ color: "#94a3b8", fontSize: "14px" }}>
                Total Blocks: {blockchain.length}
              </span>
            </div>
            {blockchain.chain.map((block, i) => (
              <div
                key={i}
                className={`block-card ${i === 0 ? "genesis" : ""} ${
                  !blockchain.isValid && i > 0 ? "tampered" : ""
                }`}
              >
                <div className="block-label">
                  Block #{block.index} {i === 0 ? "🔷 Genesis" : "🗳️ Vote"}
                </div>
                <p><strong>Timestamp:</strong> {block.timestamp}</p>
                <p className="hash-text"><strong>Hash:</strong> {block.hash}</p>
                <p className="hash-text"><strong>Prev Hash:</strong> {block.previousHash}</p>
                {i > 0 && (
                  <p>
                    <strong>Vote:</strong> Voter #{block.vote.voter_id} →
                    Candidate #{block.vote.candidate_id}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};

export default Admin;