const mongoose = require("mongoose");

// One document per (job, viewer). The unique index guarantees a viewer
// can only ever be counted once for a given job, even with simultaneous requests.
const jobViewSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    viewerKey: { type: String, required: true }, // "u:<userId>" or "a:<hash of ip+browser>"
  },
  { timestamps: true }
);

jobViewSchema.index({ job: 1, viewerKey: 1 }, { unique: true });

module.exports = mongoose.model("JobView", jobViewSchema);