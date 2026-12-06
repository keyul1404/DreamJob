const crypto = require("crypto");
const Job = require("../models/Job");
const JobView = require("../models/JobView");
const Application = require("../models/Application");
const SearchLog = require("../models/SearchLog");
const User = require("../models/User");
const autoCloseExpiredJobs = require("../utils/expireJobs");
const logActivity = require("../utils/logActivity");

// Only these fields can be set by an employer when creating/editing a job.
// (views, employer, applicationsCount, etc. can never be changed from the request body)
const EDITABLE_FIELDS = [
  "title", "description", "location", "jobType", "experienceLevel",
  "skills", "requirements", "responsibilities", "salaryMin", "salaryMax", "expiresAt",
];

const pickJobFields = (body) => {
  const fields = {};
  EDITABLE_FIELDS.forEach((f) => {
    if (body[f] !== undefined) fields[f] = body[f];
  });
  if (fields.expiresAt === "") fields.expiresAt = null;
  return fields;
};

// Identifies a viewer: logged-in users by id, anonymous visitors by a hash of IP + browser
const getViewerKey = (req) => {
  if (req.user) return `u:${req.user._id}`;
  const raw = `${req.ip || ""}|${req.headers["user-agent"] || ""}`;
  return `a:${crypto.createHash("sha256").update(raw).digest("hex").slice(0, 32)}`;
};

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  salary_high: { salaryMax: -1 },
  salary_low: { salaryMin: 1 },
};

// @desc Get all jobs (public) with search/filter/sort/pagination
// @route GET /api/jobs
const getJobs = async (req, res) => {
  try {
    await autoCloseExpiredJobs();
    const { search, location, jobType, experienceLevel, page = 1, limit = 10, sort = "newest" } = req.query;
    const query = { status: "open" };

    if (search) query.$text = { $search: search };
    if (location) query.location = { $regex: location, $options: "i" };
    if (jobType) query.jobType = jobType;
    if (experienceLevel) query.experienceLevel = experienceLevel;

    const sortOption = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;
    const skip = (Number(page) - 1) * Number(limit);
    const [jobs, total] = await Promise.all([
      Job.find(query)
        .sort(sortOption)
        .skip(skip)
        .limit(Number(limit))
        .populate("employer", "companyName name isEmployerVerified"),
      Job.countDocuments(query),
    ]);

    if (search || location) {
      SearchLog.create({ term: search || "", location: location || "", resultsCount: total }).catch(() => {});
    }

    res.json({ jobs, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get single job by id. Counts a UNIQUE view (once per viewer), never the owner's own views.
// @route GET /api/jobs/:id
const getJobById = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate(
      "employer",
      "companyName name companyWebsite isEmployerVerified"
    );
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isOwner = req.user && job.employer && job.employer._id.toString() === req.user._id.toString();

    if (!isOwner) {
      try {
        // The unique index (job + viewerKey) makes this throw on a repeat view,
        // so each viewer can only increment the counter once.
        await JobView.create({ job: job._id, viewerKey: getViewerKey(req) });
        await Job.updateOne({ _id: job._id }, { $inc: { views: 1 } });
        job.views += 1;
      } catch (err) {
        if (err.code !== 11000) console.error("Failed to record job view:", err.message);
      }
    }

    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get analytics for one job (unique views, applications, applications per day)
// @route GET /api/jobs/:id/analytics
const getJobAnalytics = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.employer.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view analytics for this job" });
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const applicationsByDay = await Application.aggregate([
      { $match: { job: job._id, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      views: job.views,
      applicationsCount: job.applicationsCount,
      conversionRate: job.views > 0 ? Math.round((job.applicationsCount / job.views) * 100) : 0,
      applicationsByDay: applicationsByDay.map((d) => ({ date: d._id, count: d.count })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Create a job (employer only)
// @route POST /api/jobs
const createJob = async (req, res) => {
  try {
    const job = await Job.create({
      ...pickJobFields(req.body),
      employer: req.user._id,
      companyName: req.user.companyName || req.body.companyName,
    });
    logActivity("job_posted", req.user._id, `"${job.title}" was posted by ${req.user.companyName || req.user.name}`);
    res.status(201).json(job);
  } catch (err) {
    if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
    res.status(500).json({ message: err.message });
  }
};

// @desc Update a job (owning employer or admin). Only whitelisted fields can change.
// @route PUT /api/jobs/:id
const updateJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const isAdmin = req.user.role === "admin";
    if (job.employer.toString() !== req.user._id.toString() && !isAdmin) {
      return res.status(403).json({ message: "Not authorized to edit this job" });
    }

    const fields = pickJobFields(req.body);
    Object.assign(job, fields);

    if (req.body.status !== undefined) {
      const allowed = isAdmin ? ["open", "closed", "flagged"] : ["open", "closed"];
      if (!allowed.includes(req.body.status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      if (job.status === "flagged" && !isAdmin) {
        return res.status(403).json({
          message: "This job was flagged by an admin, so you can't change its status. Contact support.",
        });
      }
      job.status = req.body.status;
    }

    if (job.status === "open" && job.expiresAt && new Date(job.expiresAt) <= new Date()) {
      return res.status(400).json({
        message: "This job's deadline has passed. Set a new deadline before keeping it open.",
      });
    }

    await job.save();

    if (Object.keys(fields).length > 0) {
      logActivity("job_updated", req.user._id, `"${job.title}" was edited`);
    }

    res.json(job);
  } catch (err) {
    if (err.name === "ValidationError") return res.status(400).json({ message: err.message });
    res.status(500).json({ message: err.message });
  }
};

// @desc Delete a job (owning employer or admin)
// @route DELETE /api/jobs/:id
const deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.employer.toString() !== req.user._id.toString() && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to delete this job" });
    }
    await job.deleteOne();
    await Application.deleteMany({ job: job._id });
    await JobView.deleteMany({ job: job._id });
    res.json({ message: "Job deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get jobs posted by logged in employer
// @route GET /api/jobs/employer/mine
const getMyJobs = async (req, res) => {
  try {
    await autoCloseExpiredJobs();
    const jobs = await Job.find({ employer: req.user._id }).sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Save a job to the logged in jobseeker's bookmarks
// @route POST /api/jobs/:id/save
const saveJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const user = await User.findById(req.user._id);
    if (user.savedJobs.includes(job._id)) {
      return res.status(400).json({ message: "Job already saved" });
    }
    user.savedJobs.push(job._id);
    await user.save();
    res.json({ message: "Job saved", savedJobs: user.savedJobs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Remove a job from the logged in jobseeker's bookmarks
// @route DELETE /api/jobs/:id/save
const unsaveJob = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.savedJobs = user.savedJobs.filter((id) => id.toString() !== req.params.id);
    await user.save();
    res.json({ message: "Job removed from saved", savedJobs: user.savedJobs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get the logged in jobseeker's saved jobs
// @route GET /api/jobs/saved/mine
const getSavedJobs = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: "savedJobs",
      populate: { path: "employer", select: "companyName name isEmployerVerified" },
    });
    res.json(user.savedJobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get jobs similar to a given job (shared skills or same type+level), excluding itself
// @route GET /api/jobs/:id/similar
const getSimilarJobs = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: "Job not found" });

    const similar = await Job.find({
      _id: { $ne: job._id },
      status: "open",
      $or: [
        { skills: { $in: job.skills } },
        { jobType: job.jobType, experienceLevel: job.experienceLevel },
      ],
    })
      .limit(3)
      .populate("employer", "companyName name isEmployerVerified");

    res.json(similar);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getJobs, getJobById, createJob, updateJob, deleteJob, getMyJobs,
  saveJob, unsaveJob, getSavedJobs, getSimilarJobs, getJobAnalytics,
};