const express = require("express");
const router = express.Router();
const { uploadResumeFile } = require("../controllers/uploadController");
const { protect, authorize } = require("../middleware/auth");
const uploadResume = require("../middleware/upload");

router.post(
  "/resume",
  protect,
  authorize("jobseeker"),
  (req, res, next) => {
    uploadResume.single("resume")(req, res, (err) => {
      if (err) return res.status(400).json({ message: err.message });
      next();
    });
  },
  uploadResumeFile
);

module.exports = router;