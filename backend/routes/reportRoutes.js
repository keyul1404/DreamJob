const express = require("express");
const router = express.Router();
const { createReport } = require("../controllers/reportController");
const { protect, authorize } = require("../middleware/auth");

router.post("/:jobId", protect, authorize("jobseeker"), createReport);

module.exports = router;