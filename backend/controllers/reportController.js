const Report = require("../models/Report");
const Job = require("../models/Job");
const logActivity = require("../utils/logActivity");

// @desc Submit a report against a job listing (jobseeker only)
// @route POST /api/reports/:jobId
const createReport = async (req, res) => {
  try {
    const { reason, details } = req.body;
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const validReasons = ["Spam or fake listing", "Misleading information", "Scam or fraud", "Already filled/expired", "Other"];
    if (!validReasons.includes(reason)) {
      return res.status(400).json({ message: "Please select a valid reason" });
    }

    const existing = await Report.findOne({ job: job._id, reporter: req.user._id, status: "pending" });
    if (existing) {
      return res.status(400).json({ message: "You've already reported this job — our team will review it." });
    }

    const report = await Report.create({
      job: job._id,
      reporter: req.user._id,
      reason,
      details: details || "",
    });

    res.status(201).json({ message: "Report submitted. Thanks for helping keep Dream Job trustworthy.", report });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get all reports (admin only), optionally filtered by status
// @route GET /api/admin/reports
const getReports = async (req, res) => {
  try {
    const { status = "pending" } = req.query;
    const query = status === "all" ? {} : { status };
    const reports = await Report.find(query)
      .populate("job", "title companyName status")
      .populate("reporter", "name email")
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Resolve a report — either flag the underlying job or dismiss the report
// @route PUT /api/admin/reports/:id/resolve
const resolveReport = async (req, res) => {
  try {
    const { action } = req.body; // "flag" or "dismiss"
    if (!["flag", "dismiss"].includes(action)) {
      return res.status(400).json({ message: "Invalid action" });
    }

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: "Report not found" });

    if (action === "flag") {
      await Job.findByIdAndUpdate(report.job, { status: "flagged" });
      report.status = "reviewed";
    } else {
      report.status = "dismissed";
    }
    await report.save();
    logActivity("report_resolved", req.user._id, `Report ${action === "flag" ? "resolved (job flagged)" : "dismissed"}`);

    res.json({ message: `Report ${action === "flag" ? "resolved — job flagged" : "dismissed"}`, report });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createReport, getReports, resolveReport };