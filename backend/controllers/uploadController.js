const User = require("../models/User");

// @desc Upload a resume PDF and save its URL to the logged-in user's profile
// @route POST /api/upload/resume
const uploadResumeFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    const resumeUrl = `/uploads/resumes/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { resumeUrl },
      { new: true }
    );
    res.json({ message: "Resume uploaded", resumeUrl, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { uploadResumeFile };