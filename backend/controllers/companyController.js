const User = require("../models/User");
const Job = require("../models/Job");

// @desc Get a public company profile (employer info + their open jobs)
// @route GET /api/company/:id
const getCompanyProfile = async (req, res) => {
  try {
    const employer = await User.findOne({ _id: req.params.id, role: "employer" }).select(
      "companyName companyWebsite companyDescription name createdAt"
    );
    if (!employer) return res.status(404).json({ message: "Company not found" });

    const jobs = await Job.find({ employer: employer._id, status: "open" })
      .sort({ createdAt: -1 })
      .populate("employer", "companyName name");

    res.json({ company: employer, jobs });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getCompanyProfile };