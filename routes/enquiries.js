const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const crypto = require("crypto");
const { Enquiry, SERVICES } = require("../models/Enquiry");

const REF = /^KS-\d{4}$/;
const SIMULATE = process.env.SIMULATE_PROGRESS === "true";

// Public view: never exposes phone or email, and only the first name.
const view = e => ({
  ref: e.ref,
  name: e.name.split(" ")[0],
  service: e.service,
  step: SIMULATE && !e.demo ? Math.min(3, e.status + Math.floor((Date.now() - e.createdAt) / 20000)) : e.status,
  createdAt: e.createdAt
});

const createLimit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { error: "Too many enquiries from this address. Please try again later." }
});

// Accept only plain strings, which blocks operator objects like {"$gt": ""}.
const clean = b => {
  const o = {};
  for (const k of ["name", "phone", "email", "service", "preferredDate", "message"])
    o[k] = typeof b?.[k] === "string" ? b[k].trim() : "";
  o.phone = o.phone.replace(/[\s-]/g, "").replace(/^(\+91|0)/, "");
  return o;
};

function validate(d) {
  const f = {};
  if (!/^[\p{L} .'’-]{2,80}$/u.test(d.name)) f.name = "Enter a valid name.";
  if (!/^[6-9]\d{9}$/.test(d.phone)) f.phone = "Enter a valid 10-digit Indian mobile number.";
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) f.email = "Enter a valid email.";
  if (!SERVICES.includes(d.service)) f.service = "Choose a listed service.";
  const earliest = new Date(Date.now() - 864e5).toISOString().slice(0, 10); // 1-day timezone tolerance
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.preferredDate) || d.preferredDate < earliest) f.preferredDate = "Choose today or a future date.";
  if (d.message.length < 15 || d.message.length > 400) f.message = "Message must be 15 to 400 characters.";
  return f;
}

const sameKey = (a, b) => !!a && !!b && a.length === b.length &&
  crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Create an enquiry
router.post("/", createLimit, async (req, res, next) => {
  try {
    const d = clean(req.body), fields = validate(d);
    if (Object.keys(fields).length) return res.status(400).json({ error: "Please fix the highlighted fields.", fields });
    for (let i = 0; i < 8; i++) {           // retry if a random reference collides
      try {
        const e = await Enquiry.create({ ...d, ref: "KS-" + (1100 + Math.floor(Math.random() * 8900)) });
        return res.status(201).json({ ref: e.ref, step: 0 });
      } catch (err) { if (err.code !== 11000) throw err; }
    }
    res.status(503).json({ error: "Could not allocate a reference. Please try again." });
  } catch (e) { next(e); }
});

// Track an enquiry
router.get("/:ref", async (req, res, next) => {
  try {
    if (!REF.test(req.params.ref)) return res.status(400).json({ error: "References look like KS-1042." });
    const e = await Enquiry.findOne({ ref: req.params.ref });
    if (!e) return res.status(404).json({ error: "No request found with that reference." });
    res.json(view(e));
  } catch (e) { next(e); }
});

// Staff: update status (requires x-api-key header)
router.patch("/:ref/status", async (req, res, next) => {
  try {
    if (!sameKey(req.get("x-api-key"), process.env.ADMIN_KEY)) return res.status(401).json({ error: "Unauthorised." });
    const s = req.body?.status;
    if (!REF.test(req.params.ref) || !Number.isInteger(s) || s < 0 || s > 3)
      return res.status(400).json({ error: "Invalid reference or status (0 to 3)." });
    const e = await Enquiry.findOneAndUpdate({ ref: req.params.ref }, { status: s }, { new: true });
    if (!e) return res.status(404).json({ error: "Not found." });
    res.json(view(e));
  } catch (e) { next(e); }
});

module.exports = router;
