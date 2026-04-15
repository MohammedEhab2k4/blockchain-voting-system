const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const votingBlockchain = require("./blockchain");
const multer = require("multer");          // ✅ NEW
const path = require("path");              // ✅ NEW
const fs = require("fs");                  // ✅ NEW

const app = express();
const SECRET_KEY = "blockchain_voting_secret";
const ADMIN_SECRET = "ADMIN2026";

app.use(cors());
app.use(express.json());

// ✅ NEW — Serve uploaded images as static files
if (!fs.existsSync("./uploads")) fs.mkdirSync("./uploads");
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ✅ NEW — Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "./uploads/"),
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "blockchain_voting",
  password: "23PHCS10",
  port: 5432,
});

// ================= MIDDLEWARE =================
const verifyToken = (req, res, next) => {
  const token = req.headers["authorization"] || req.headers["Authorization"];
  if (!token) return res.status(401).json({ error: "No token provided" });
  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: "Invalid token" });
  }
};

const verifyAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Admins only" });
  }
  next();
};

// ================= TEST =================
app.get("/", (req, res) => {
  res.send("Backend running...");
});

// ================= REGISTER =================
app.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, adminCode } = req.body;
    const existing = await pool.query(
      "SELECT * FROM users WHERE email = $1", [email]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "Email already registered" });
    }
    if (role === "admin" && adminCode !== ADMIN_SECRET) {
      return res.status(400).json({ error: "Invalid admin code!" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4)",
      [name, email, hashedPassword, role || "voter"]
    );
    res.json({ message: "User registered successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Registration failed" });
  }
});

// ================= LOGIN =================
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await pool.query(
      "SELECT * FROM users WHERE email = $1", [email]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ error: "User not found" });
    }
    const user = result.rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: "Invalid password" });
    }
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      SECRET_KEY,
      { expiresIn: "2h" }
    );
    res.json({
      message: "Login successful",
      token,
      role: user.role,
      name: user.name
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

// ================= PROFILE =================
app.get("/profile", verifyToken, (req, res) => {
  res.json({ message: `Welcome ${req.user.email}`, role: req.user.role });
});

// ================= GET ELECTIONS =================
app.get("/elections", verifyToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM elections");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch elections" });
  }
});

// ================= GET CANDIDATES =================
app.get("/candidates/:election_id", verifyToken, async (req, res) => {
  try {
    const { election_id } = req.params;
    const result = await pool.query(
      "SELECT * FROM candidates WHERE election_id = $1", [election_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch candidates" });
  }
});

// ================= CAST VOTE =================
app.post("/vote", verifyToken, async (req, res) => {
  try {
    const { candidate_id, election_id } = req.body;
    const user_id = req.user.id;

    const electionCheck = await pool.query(
      "SELECT status FROM elections WHERE id = $1", [election_id]
    );
    if (electionCheck.rows[0].status === "closed") {
      return res.status(400).json({
        error: "This election is closed. Voting is not allowed!"
      });
    }

    const existing = await pool.query(
      "SELECT * FROM votes WHERE user_id = $1 AND election_id = $2",
      [user_id, election_id]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: "You have already voted!" });
    }

    await pool.query(
      "INSERT INTO votes (user_id, candidate_id, election_id) VALUES ($1, $2, $3)",
      [user_id, candidate_id, election_id]
    );

    const block = votingBlockchain.addVote({
      voter_id: user_id,
      candidate_id,
      election_id,
    });

    res.json({
      message: "Vote cast successfully!",
      block: {
        index: block.index,
        hash: block.hash,
        previousHash: block.previousHash,
        timestamp: block.timestamp,
      },
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to cast vote" });
  }
});

// ================= GET RESULTS =================
app.get("/results/:election_id", verifyToken, async (req, res) => {
  try {
    const { election_id } = req.params;
    const result = await pool.query(
      `SELECT c.name, COUNT(v.id) as vote_count 
       FROM candidates c 
       LEFT JOIN votes v ON c.id = v.candidate_id 
       WHERE c.election_id = $1 
       GROUP BY c.name 
       ORDER BY vote_count DESC`,
      [election_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch results" });
  }
});

// ================= RESULTS STATUS =================  ✅ NEW
app.get("/results-status/:id", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT results_published FROM elections WHERE id = $1",
      [req.params.id]
    );
    res.json({ published: result.rows[0]?.results_published || false });
  } catch (err) {
    res.status(500).json({ error: "Failed to check results status" });
  }
});

// ================= PUBLISH RESULTS =================  ✅ NEW
app.post("/publish-results/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    await pool.query(
      "UPDATE elections SET results_published = true WHERE id = $1",
      [req.params.id]
    );
    res.json({ message: "Results published successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to publish results" });
  }
});

// ================= VIEW BLOCKCHAIN =================
app.get("/blockchain", verifyToken, (req, res) => {
  res.json({
    chain: votingBlockchain.getChain(),
    isValid: votingBlockchain.isChainValid(),
    length: votingBlockchain.chain.length,
  });
});

// ================= CREATE ELECTION =================
app.post("/create-election", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { title } = req.body;
    await pool.query("INSERT INTO elections (title) VALUES ($1)", [title]);
    res.json({ message: "Election created!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to create election" });
  }
});

// ================= ADD CANDIDATE WITH IMAGE =================  ✅ UPDATED
app.post("/add-candidate", verifyToken, verifyAdmin,
  upload.single("image"), async (req, res) => {
  try {
    const { name, election_id } = req.body;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
    await pool.query(
      "INSERT INTO candidates (name, election_id, image) VALUES ($1, $2, $3)",
      [name, election_id, imagePath]
    );
    res.json({ message: "Candidate added!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to add candidate" });
  }
});

// ================= DELETE CANDIDATE =================
app.delete("/delete-candidate/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const votes = await pool.query(
      "SELECT * FROM votes WHERE candidate_id = $1", [id]
    );
    if (votes.rows.length > 0) {
      return res.status(400).json({
        error: "Cannot delete candidate — votes already cast for them!"
      });
    }
    await pool.query("DELETE FROM candidates WHERE id = $1", [id]);
    res.json({ message: "Candidate deleted!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete candidate" });
  }
});

// ================= TOGGLE ELECTION STATUS =================
app.post("/toggle-election/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "SELECT status FROM elections WHERE id = $1", [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Election not found" });
    }
    const newStatus = result.rows[0].status === "open" ? "closed" : "open";
    await pool.query(
      "UPDATE elections SET status = $1 WHERE id = $2", [newStatus, id]
    );
    res.json({ message: `Election is now ${newStatus}`, status: newStatus });
  } catch (err) {
    res.status(500).json({ error: "Failed to toggle election status" });
  }
});

// ================= TAMPER TEST =================
app.post("/tamper-test", verifyToken, (req, res) => {
  if (votingBlockchain.chain.length < 2) {
    return res.json({
      message: "⚠️ No vote blocks to tamper with. Cast a vote first!"
    });
  }
  votingBlockchain.chain[1].vote = {
    voter_id: 999, candidate_id: 999, election_id: 999
  };
  const isValid = votingBlockchain.isChainValid();
  res.json({
    message: isValid
      ? "Chain still valid (unexpected)"
      : "🚨 TAMPERED! Chain integrity COMPROMISED — tampering detected!",
  });
});

// ================= RESET BLOCKCHAIN =================
app.post("/reset-blockchain", verifyToken, (req, res) => {
  votingBlockchain.chain = [votingBlockchain.createGenesisBlock()];
  res.json({ message: "✅ Blockchain reset to genesis block." });
});

// ================= NEW ELECTION CYCLE =================
app.post("/new-election-cycle", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ error: "New election title is required" });
    }
    await pool.query("UPDATE elections SET status = 'closed'");
    const newElection = await pool.query(
      "INSERT INTO elections (title, status) VALUES ($1, 'open') RETURNING *",
      [title]
    );
    votingBlockchain.chain = [votingBlockchain.createGenesisBlock()];
    res.json({
      message: "New election cycle started!",
      election: newElection.rows[0]
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to start new election cycle" });
  }
});

// ================= HAS VOTED CHECK =================
app.get("/has-voted/:election_id", verifyToken, async (req, res) => {
  try {
    const { election_id } = req.params;
    const user_id = req.user.id;
    const result = await pool.query(
      "SELECT * FROM votes WHERE user_id = $1 AND election_id = $2",
      [user_id, election_id]
    );
    res.json({ hasVoted: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ error: "Failed to check vote status" });
  }
});

// ================= VERIFY VOTER =================
app.post("/verify-voter", verifyToken, async (req, res) => {
  try {
    const { name, voter_id } = req.body;
    const user_id = req.user.id;

    const userResult = await pool.query(
      "SELECT * FROM users WHERE id = $1", [user_id]
    );
    const user = userResult.rows[0];

    if (user.name.toLowerCase().trim() !== name.toLowerCase().trim()) {
      return res.status(400).json({
        error: "Name does not match your registered name!"
      });
    }

    const voterIdRegex = /^[A-Z]{3}\d{7}$/;
    if (!voterIdRegex.test(voter_id.trim().toUpperCase())) {
      return res.status(400).json({
        error: "Invalid Voter ID! Must be 3 letters followed by 7 digits (e.g. ABC1234567)"
      });
    }

    res.json({ message: "Verification successful!", verified: true });
  } catch (err) {
    res.status(500).json({ error: "Verification failed" });
  }
});

// ================= START SERVER =================
app.listen(5000, () => {
  console.log("Server running on port 5000");
});