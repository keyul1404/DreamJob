const User = require("../models/User");
const Job = require("../models/Job");
const Application = require("../models/Application");
const ActivityLog = require("../models/ActivityLog");
const SearchLog = require("../models/SearchLog");
const autoCloseExpiredJobs = require("../utils/expireJobs");
const logActivity = require("../utils/logActivity");

// @desc Get dashboard stats
// @route GET /api/admin/stats
const getStats = async (req, res) => {
  try {
    const [totalUsers, totalJobseekers, totalEmployers, totalJobs, openJobs, totalApplications] =
      await Promise.all([
        User.countDocuments({ role: { $ne: "admin" } }),
        User.countDocuments({ role: "jobseeker" }),
        User.countDocuments({ role: "employer" }),
        Job.countDocuments(),
        Job.countDocuments({ status: "open" }),
        Application.countDocuments(),
      ]);
    res.json({ totalUsers, totalJobseekers, totalEmployers, totalJobs, openJobs, totalApplications });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get all users
// @route GET /api/admin/users
const getAllUsers = async (req, res) => {
  try {
    const { role } = req.query;
    const query = role ? { role } : {};
    const users = await User.find(query).sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Suspend or reactivate a user
// @route PUT /api/admin/users/:id/status
const updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["active", "suspended"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    logActivity(
      status === "suspended" ? "user_suspended" : "user_reactivated",
      req.user._id,
      `Admin ${status === "suspended" ? "suspended" : "reactivated"} "${user.name}" (${user.email})`
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Verify or unverify an employer's company
// @route PUT /api/admin/users/:id/verify
const setEmployerVerified = async (req, res) => {
  try {
    const { verified } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role !== "employer") {
      return res.status(400).json({ message: "Only employer accounts can be verified" });
    }
    user.isEmployerVerified = !!verified;
    await user.save();
    logActivity(
      verified ? "employer_verified" : "employer_unverified",
      req.user._id,
      `Admin ${verified ? "verified" : "unverified"} employer "${user.companyName || user.name}"`
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Delete a user
// @route DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    await user.deleteOne();
    if (user.role === "employer") {
      await Job.deleteMany({ employer: user._id });
    }
    logActivity("user_deleted", req.user._id, `Admin deleted "${user.name}" (${user.email}, ${user.role})`);
    res.json({ message: "User deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get all jobs (admin moderation view)
// @route GET /api/admin/jobs
const getAllJobsAdmin = async (req, res) => {
  try {
    await autoCloseExpiredJobs();
    const jobs = await Job.find().populate("employer", "name companyName email").sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Update job status (flag/close/reopen)
// @route PUT /api/admin/jobs/:id/status
const updateJobStatusAdmin = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["open", "closed", "flagged"].includes(status)) {
      return res.status(400).json({ message: "Invalid status" });
    }
    const job = await Job.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!job) return res.status(404).json({ message: "Job not found" });
    logActivity("job_status_changed", req.user._id, `Admin set "${job.title}" status to ${status}`);
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get recent activity log entries
// @route GET /api/admin/activity
const getActivityLog = async (req, res) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const logs = await ActivityLog.find()
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("actor", "name email role");
    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get top searched terms and locations (last 30 days)
// @route GET /api/admin/search-analytics
const getSearchAnalytics = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [topTerms, topLocations, totalSearches] = await Promise.all([
      SearchLog.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo }, term: { $ne: "" } } },
        { $group: { _id: { $toLower: "$term" }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      SearchLog.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo }, location: { $ne: "" } } },
        { $group: { _id: { $toLower: "$location" }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      SearchLog.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    ]);

    res.json({
      totalSearches,
      topTerms: topTerms.map((t) => ({ term: t._id, count: t.count })),
      topLocations: topLocations.map((l) => ({ location: l._id, count: l.count })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getStats, getAllUsers, updateUserStatus, deleteUser,
  getAllJobsAdmin, updateJobStatusAdmin, setEmployerVerified, getActivityLog, getSearchAnalytics,
};