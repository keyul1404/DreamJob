const ActivityLog = require("../models/ActivityLog");

// Fire-and-forget style logger — never throws, so a logging failure
// can't break the actual request that triggered it.
const logActivity = async (action, actorId, description) => {
  try {
    await ActivityLog.create({ action, actor: actorId || null, description });
  } catch (err) {
    console.error("Failed to write activity log:", err.message);
  }
};

module.exports = logActivity;