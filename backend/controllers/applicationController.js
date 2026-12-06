const Application = require("../models/Application");
const Job = require("../models/Job");
const logActivity = require("../utils/logActivity");
const { sendEmail, statusUpdateEmailTemplate } = require("../utils/sendEmail");

// @desc Apply to a job (jobseeker only)
// @route POST /api/applications/:jobId
const applyToJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.status !== "open") {
      return res.status(400).json({ message: "This job is no longer accepting applications" });
    }

    const existing = await Application.findOne({ job: job._id, applicant: req.user._id });
    if (existing) {
      return res.status(400).json({ message: "You have already applied to this job" });
    }

    const application = await Application.create({
      job: job._id,
      applicant: req.user._id,
      employer: job.employer,
      coverLetter: req.body.coverLetter || "",
      resumeUrl: req.body.resumeUrl || req.user.resumeUrl,
    });

    job.applicationsCount += 1;
    await job.save();

    res.status(201).json(application);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "You have already applied to this job" });
    }
    res.status(500).json({ message: err.message });
  }
};

// @desc Get logged in jobseeker's applications
// @route GET /api/applications/mine
const getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ applicant: req.user._id })
      .populate({ path: "job", select: "title companyName location jobType status" })
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get applications for a specific job (employer only, must own job)
// @route GET /api/applications/job/:jobId
const getApplicationsForJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.employer.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view these applications" });
    }
    const applications = await Application.find({ job: job._id })
      .populate("applicant", "name email skills experienceYears resumeUrl headline location")
      .sort({ createdAt: -1 });
    res.json(applications);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Update application status (employer only, must own job)
// @route PUT /api/applications/:id/status
const updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["applied", "reviewed", "shortlisted", "rejected", "hired"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }
    const application = await Application.findById(req.params.id)
      .populate("applicant", "name email")
      .populate("job", "title companyName");
    if (!application) return res.status(404).json({ message: "Application not found" });
    if (application.employer.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update this application" });
    }
    application.status = status;
    await application.save();
    logActivity("application_status_changed", req.user._id, `Application status set to "${status}"`);

    if (application.applicant?.email) {
      sendEmail({
        to: application.applicant.email,
        subject: `Update on your application — ${application.job?.title || "Dream Job"}`,
        html: statusUpdateEmailTemplate({
          name: application.applicant.name,
          jobTitle: application.job?.title,
          companyName: application.job?.companyName,
          status,
        }),
      }).catch((err) => console.error("Failed to send status update email:", err.message));
    }

    res.json(application);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { applyToJob, getMyApplications, getApplicationsForJob, updateApplicationStatus };