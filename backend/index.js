import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import express from "express";
import cors from "cors";

import analyzeRouter from "./routes/analyze.js";

// Load .env from the same directory as this file (works regardless of CWD)
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: "2mb" })); // resumes can be large

// Request logger — helps debug routing issues
app.use((req, _res, next) => {
    console.log(`→ ${req.method} ${req.url}`);
    next();
});

// ── Routes ──────────────────────────────────────────────────────────────────

/** Health check */
app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
});

/** Resume analysis */
app.use("/api/analyze", analyzeRouter);

/** 404 fallback */
app.use((_req, res) => {
    res.status(404).json({ error: "Route not found." });
});

// ── Start Server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n🚀 HireMind backend running at http://localhost:${PORT}`);
    console.log(`   Health check → GET  http://localhost:${PORT}/health`);
    console.log(`   Analyze      → POST http://localhost:${PORT}/api/analyze\n`);
});
