const mongoose = require("mongoose");

const searchLogSchema = new mongoose.Schema(
  {
    term: { type: String, default: "" },
    location: { type: String, default: "" },
    resultsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SearchLog", searchLogSchema);