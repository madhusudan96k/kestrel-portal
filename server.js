require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const { Enquiry } = require("./models/Enquiry");

const app = express();
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: { useDefaults: true, directives: {
  "script-src": ["'self'", "'unsafe-inline'"],
  "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
  "font-src": ["https://fonts.gstatic.com"],
  "upgrade-insecure-requests": null
} } }));
app.use(express.json({ limit: "10kb" }));
app.use("/api", rateLimit({ windowMs: 60000, limit: 120, standardHeaders: true, legacyHeaders: false }));

app.get("/api/health", (q, r) => r.json({ ok: true, db: mongoose.connection.readyState === 1 }));
app.use("/api/enquiries", require("./routes/enquiries"));
app.use("/api", (q, r) => r.status(404).json({ error: "Not found." }));
app.use(express.static(path.join(__dirname, "public")));

app.use((err, q, r, n) => {
  const bad = err.type === "entity.parse.failed";
  if (!bad) console.error(err);
  r.status(bad ? 400 : 500).json({ error: bad ? "Invalid JSON." : "Server error." });
});

const PORT = process.env.PORT || 3000;
mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/kestrel")
  .then(async () => {
    await Enquiry.updateOne({ ref: "KS-1042" }, { $setOnInsert: {
      name: "Demo Customer", phone: "9876543210", service: "AC service & repair",
      preferredDate: "2026-12-01", message: "Demo enquiry used to preview the tracker.", status: 2, demo: true } }, { upsert: true });
    app.listen(PORT, () => console.log(`Kestrel portal running at http://localhost:${PORT}`));
  })
  .catch(e => { console.error("MongoDB connection failed:", e.message); process.exit(1); });
