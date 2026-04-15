import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const Receipt = () => {
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem("voteReceipt");
    if (!stored) {
      navigate("/vote");
      return;
    }
    setReceipt(JSON.parse(stored));
  }, [navigate]);

  return (
    <div className="card" style={{ maxWidth: "560px" }}>
      <h2>🧾 Vote Receipt</h2>
      <p style={{ textAlign: "center", color: "#94a3b8", marginBottom: "24px" }}>
        Your vote has been recorded on the blockchain
      </p>

      {receipt && (
        <div>
          {/* Success Banner */}
          <div style={{
            background: "rgba(74, 222, 128, 0.1)",
            border: "1px solid #4ade80",
            borderRadius: "12px",
            padding: "16px",
            textAlign: "center",
            marginBottom: "24px"
          }}>
            <div style={{ fontSize: "40px", marginBottom: "8px" }}>✅</div>
            <div style={{ color: "#4ade80", fontWeight: "700", fontSize: "18px" }}>
              Vote Successfully Cast!
            </div>
          </div>

          {/* Receipt Details */}
          <div style={{
            background: "rgba(255,255,255,0.05)",
            borderRadius: "12px",
            padding: "20px",
            marginBottom: "16px"
          }}>
            <div style={{ marginBottom: "14px" }}>
              <div style={{ color: "#94a3b8", fontSize: "12px", marginBottom: "4px" }}>
                BLOCK NUMBER
              </div>
              <div style={{ color: "#e2e8f0", fontWeight: "700", fontSize: "18px" }}>
                #{receipt.index}
              </div>
            </div>

            <div style={{ marginBottom: "14px" }}>
              <div style={{ color: "#94a3b8", fontSize: "12px", marginBottom: "4px" }}>
                TIMESTAMP
              </div>
              <div style={{ color: "#e2e8f0", fontSize: "14px" }}>
                {new Date(receipt.timestamp).toLocaleString()}
              </div>
            </div>

            <div style={{ marginBottom: "14px" }}>
              <div style={{ color: "#94a3b8", fontSize: "12px", marginBottom: "4px" }}>
                BLOCK HASH (your vote proof)
              </div>
              <div style={{
                color: "#a78bfa",
                fontFamily: "monospace",
                fontSize: "12px",
                wordBreak: "break-all",
                background: "rgba(167,139,250,0.1)",
                padding: "10px",
                borderRadius: "8px"
              }}>
                {receipt.hash}
              </div>
            </div>

            <div>
              <div style={{ color: "#94a3b8", fontSize: "12px", marginBottom: "4px" }}>
                PREVIOUS BLOCK HASH
              </div>
              <div style={{
                color: "#64748b",
                fontFamily: "monospace",
                fontSize: "12px",
                wordBreak: "break-all",
                background: "rgba(255,255,255,0.03)",
                padding: "10px",
                borderRadius: "8px"
              }}>
                {receipt.previousHash}
              </div>
            </div>
          </div>

          <p style={{
            color: "#94a3b8",
            fontSize: "12px",
            textAlign: "center",
            marginBottom: "20px"
          }}>
            🔒 Save your block hash to verify your vote anytime
          </p>

          <button onClick={() => navigate("/admin")}>
            View Results
          </button>
        </div>
      )}
    </div>
  );
};

export default Receipt;