const Job = require("../models/Job");

// Auto-closes any "open" job whose expiry date has passed.
// Called lazily whenever jobs are listed — no cron/scheduler needed.
const autoCloseExpiredJobs = async () => {
  await Job.updateMany(
    { status: "open", expiresAt: { $ne: null, $lte: new Date() } },
    { $set: { status: "closed" } }
  );
};

module.exports = autoCloseExpiredJobs;