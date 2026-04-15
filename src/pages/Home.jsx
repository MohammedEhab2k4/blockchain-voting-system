import { useState, useEffect } from "react";

const Home = () => {
  const [news, setNews] = useState([]);
  const [newsLoading, setNewsLoading] = useState(true);
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  useEffect(() => {
    fetchNews();
  }, []);

  const fetchNews = async () => {
    try {
      const res = await fetch(
        "https://gnews.io/api/v4/search?q=india+election+voting&lang=en&country=in&max=6&apikey=1876678875055fcebc9f4dff2ecaf556"
      );
      const data = await res.json();
      setNews(data.articles || []);
    } catch (err) {
      console.error("News fetch failed");
    } finally {
      setNewsLoading(false);
    }
  };

  const cardHover = (e, enter) => {
    e.currentTarget.style.transform = enter ? "translateY(-4px)" : "translateY(0)";
    e.currentTarget.style.borderColor = enter ? "#a78bfa" : "rgba(255,255,255,0.12)";
  };

  return (
    <div style={{ padding: "0 20px", maxWidth: "1100px", margin: "0 auto" }}>

      {/* HERO */}
      <div style={{ textAlign: "center", marginTop: "60px", marginBottom: "60px" }}>
        <div style={{ fontSize: "64px", marginBottom: "16px" }}>🔗</div>
        <h1 style={{ fontSize: "42px", color: "#a78bfa", marginBottom: "16px", fontWeight: "800" }}>
          Blockchain Voting System
        </h1>
        <p style={{ color: "#94a3b8", fontSize: "18px", marginBottom: "40px" }}>
          A secure, tamper-proof voting system powered by blockchain technology
        </p>

        {/* BUTTONS */}
        <div style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap" }}>
          {!token && (
            <>
              <a href="/register" style={{
                background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
                color: "#fff", padding: "14px 36px", borderRadius: "10px",
                textDecoration: "none", fontWeight: "700", fontSize: "16px"
              }}>🚀 Register</a>
              <a href="/login" style={{
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.2)",
                color: "#fff", padding: "14px 36px", borderRadius: "10px",
                textDecoration: "none", fontWeight: "700", fontSize: "16px"
              }}>🔑 Login</a>
            </>
          )}
          {token && role === "voter" && (
            <a href="/dashboard" style={{
              background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
              color: "#fff", padding: "14px 36px", borderRadius: "10px",
              textDecoration: "none", fontWeight: "700", fontSize: "16px"
            }}>🗳️ Go to Dashboard</a>
          )}
          {token && role === "admin" && (
            <a href="/admin" style={{
              background: "linear-gradient(135deg, #a78bfa, #7c3aed)",
              color: "#fff", padding: "14px 36px", borderRadius: "10px",
              textDecoration: "none", fontWeight: "700", fontSize: "16px"
            }}>⚙️ Go to Admin Panel</a>
          )}
        </div>

        {/* FEATURE PILLS */}
        <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap", marginTop: "40px" }}>
          {["🔒 Tamper-Proof", "⛓️ Blockchain Secured", "🗳️ Anonymous Voting", "✅ Real-time Results"].map((f, i) => (
            <span key={i} style={{
              background: "rgba(167,139,250,0.1)",
              border: "1px solid rgba(167,139,250,0.3)",
              color: "#a78bfa", padding: "8px 16px",
              borderRadius: "20px", fontSize: "13px", fontWeight: "600"
            }}>
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* DIVIDER */}
      <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", marginBottom: "48px" }} />

      {/* NEWS */}
      <div style={{ marginBottom: "60px" }}>
        <h2 style={{ fontSize: "26px", color: "#a78bfa", marginBottom: "8px", textAlign: "center", fontWeight: "700" }}>
          🗞️ Latest Indian Election News
        </h2>
        <p style={{ textAlign: "center", color: "#64748b", fontSize: "14px", marginBottom: "32px" }}>
          Stay informed with the latest updates from across India
        </p>

        {newsLoading ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>⏳</div>
            <p style={{ color: "#94a3b8" }}>Loading latest news...</p>
          </div>
        ) : news.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px" }}>
            <div style={{ fontSize: "32px", marginBottom: "12px" }}>📭</div>
            <p style={{ color: "#94a3b8" }}>No news available right now.</p>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "20px" }}>
            {news.map((article, i) => (
              <a key={i} href={article.url} target="_blank" rel="noreferrer" style={{ textDecoration: "none" }}>
                <div
                  onMouseEnter={(e) => cardHover(e, true)}
                  onMouseLeave={(e) => cardHover(e, false)}
                  style={{
                    background: "rgba(255,255,255,0.07)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: "14px", overflow: "hidden",
                    transition: "transform 0.2s, border-color 0.2s",
                    cursor: "pointer", height: "100%",
                    display: "flex", flexDirection: "column"
                  }}
                >
                  {article.image ? (
                    <img
                      src={article.image}
                      alt={article.title}
                      style={{ width: "100%", height: "160px", objectFit: "cover" }}
                      onError={(e) => { e.target.style.display = "none"; }}
                    />
                  ) : (
                    <div style={{
                      width: "100%", height: "160px",
                      background: "rgba(167,139,250,0.1)",
                      display: "flex", alignItems: "center",
                      justifyContent: "center", fontSize: "40px"
                    }}>
                      🗞️
                    </div>
                  )}

                  <div style={{ padding: "16px", flex: 1, display: "flex", flexDirection: "column" }}>
                    <p style={{ fontSize: "12px", color: "#a78bfa", marginBottom: "8px", fontWeight: "600" }}>
                      📰 {article.source?.name} • {new Date(article.publishedAt).toLocaleDateString("en-IN")}
                    </p>
                    <p style={{ fontSize: "15px", color: "#e2e8f0", fontWeight: "600", lineHeight: "1.5", marginBottom: "8px", flex: 1 }}>
                      {article.title}
                    </p>
                    <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: "1.5" }}>
                      {article.description?.slice(0, 100)}...
                    </p>
                    <p style={{ fontSize: "12px", color: "#a78bfa", marginTop: "12px", fontWeight: "600" }}>
                      Read more →
                    </p>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default Home;