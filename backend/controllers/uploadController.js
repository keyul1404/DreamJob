const fs = require("fs");
const path = require("path");
const User = require("../models/User");

const uploadsRoot = path.resolve(__dirname, "..", "uploads");

// Deletes a previously uploaded file, but only if it really lives inside the uploads folder
const deleteUploadedFile = (relativeUrl) => {
  if (!relativeUrl || !relativeUrl.startsWith("/uploads/")) return;
  const filePath = path.resolve(__dirname, "..", "." + relativeUrl);
  if (!filePath.startsWith(uploadsRoot + path.sep)) return;
  fs.unlink(filePath, () => {});
};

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

// @desc Upload a profile photo and save its URL to the logged-in user's profile
// @route POST /api/upload/avatar
const uploadAvatarFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image uploaded" });
    }
    const previousUrl = req.user.avatarUrl;
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl },
      { new: true }
    );
    deleteUploadedFile(previousUrl); // don't keep the old photo on disk
    res.json({ message: "Profile photo updated", avatarUrl, user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Remove the logged-in user's profile photo
// @route DELETE /api/upload/avatar
const removeAvatar = async (req, res) => {
  try {
    const previousUrl = req.user.avatarUrl;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatarUrl: "" },
      { new: true }
    );
    deleteUploadedFile(previousUrl);
    res.json({ message: "Profile photo removed", user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { uploadResumeFile, uploadAvatarFile, removeAvatar };