const express = require("express");
const router = express.Router();
const {
  getStats, getAllUsers, updateUserStatus, deleteUser,
  getAllJobsAdmin, updateJobStatusAdmin, setEmployerVerified, getActivityLog, getSearchAnalytics,
} = require("../controllers/adminController");
const { getReports, resolveReport } = require("../controllers/reportController");
const { protect, authorize } = require("../middleware/auth");

router.use(protect, authorize("admin"));

router.get("/stats", getStats);
router.get("/users", getAllUsers);
router.put("/users/:id/status", updateUserStatus);
router.put("/users/:id/verify", setEmployerVerified);
router.delete("/users/:id", deleteUser);
router.get("/jobs", getAllJobsAdmin);
router.put("/jobs/:id/status", updateJobStatusAdmin);
router.get("/reports", getReports);
router.put("/reports/:id/resolve", resolveReport);
router.get("/activity", getActivityLog);
router.get("/search-analytics", getSearchAnalytics);

module.exports = router;