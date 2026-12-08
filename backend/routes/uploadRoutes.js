const express = require("express");
const router = express.Router();
const { uploadResumeFile, uploadAvatarFile, removeAvatar } = require("../controllers/uploadController");
const { protect, authorize } = require("../middleware/auth");
const uploadResume = require("../middleware/upload");
const uploadAvatar = require("../middleware/uploadAvatar");

// Runs a multer uploader and turns its errors into a clean 400 response
const handleUpload = (uploader, field, tooLargeMessage) => (req, res, next) => {
  uploader.single(field)(req, res, (err) => {
    if (err) {
      const message = err.code === "LIMIT_FILE_SIZE" ? tooLargeMessage : err.message;
      return res.status(400).json({ message });
    }
    next();
  });
};

router.post(
  "/resume",
  protect,
  authorize("jobseeker"),
  handleUpload(uploadResume, "resume", "File must be under 5MB"),
  uploadResumeFile
);

router.post(
  "/avatar",
  protect,
  authorize("jobseeker"),
  handleUpload(uploadAvatar, "avatar", "Image must be under 2MB"),
  uploadAvatarFile
);

router.delete("/avatar", protect, authorize("jobseeker"), removeAvatar);

module.exports = router;