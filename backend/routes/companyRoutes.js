const express = require("express");
const router = express.Router();
const { getCompanyProfile } = require("../controllers/companyController");

router.get("/:id", getCompanyProfile);

module.exports = router;