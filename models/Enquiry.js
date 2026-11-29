const mongoose = require("mongoose");

const SERVICES = ["AC service & repair", "Leak & tap repair", "Wiring & fittings",
  "Full home deep clean", "Pest control", "Washing machine repair"];

const schema = new mongoose.Schema({
  ref:           { type: String, required: true, unique: true },
  name:          { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  phone:         { type: String, required: true, match: /^[6-9]\d{9}$/ },
  email:         { type: String, trim: true, lowercase: true, default: "", match: /^$|^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/ },
  service:       { type: String, required: true, enum: SERVICES },
  preferredDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  message:       { type: String, required: true, trim: true, minlength: 15, maxlength: 400 },
  status:        { type: Number, min: 0, max: 3, default: 0 }, // 0 Received, 1 Review, 2 Scheduled, 3 Completed
  demo:          { type: Boolean, default: false }
}, { timestamps: true });

schema.index({ createdAt: -1 });
module.exports = { Enquiry: mongoose.model("Enquiry", schema), SERVICES };
