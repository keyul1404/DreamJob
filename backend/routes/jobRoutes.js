const express = require("express");
const router = express.Router();
const {
  getJobs, getJobById, createJob, updateJob, deleteJob, getMyJobs,
  saveJob, unsaveJob, getSavedJobs, getSimilarJobs, getJobAnalytics,
} = require("../controllers/jobController");
const { protect, optionalAuth, authorize } = require("../middleware/auth");

router.get("/", getJobs);
router.get("/employer/mine", protect, authorize("employer"), getMyJobs);
router.get("/saved/mine", protect, authorize("jobseeker"), getSavedJobs);
router.post("/:id/save", protect, authorize("jobseeker"), saveJob);
router.delete("/:id/save", protect, authorize("jobseeker"), unsaveJob);
router.get("/:id/similar", getSimilarJobs);
router.get("/:id/analytics", protect, authorize("employer", "admin"), getJobAnalytics);
router.get("/:id", optionalAuth, getJobById);
router.post("/", protect, authorize("employer"), createJob);
router.put("/:id", protect, authorize("employer", "admin"), updateJob);
router.delete("/:id", protect, authorize("employer", "admin"), deleteJob);

module.exports = router;