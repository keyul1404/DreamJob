const express = require("express");
const router = express.Router();
const {
  register, login, getMe, updateMe,
  verifyOtp, resendOtp, forgotPassword, resetPassword,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const { loginLimiter, otpRequestLimiter, otpVerifyLimiter } = require("../middleware/rateLimiter");

router.post("/register", otpRequestLimiter, register);
router.post("/verify-otp", otpVerifyLimiter, verifyOtp);
router.post("/resend-otp", otpRequestLimiter, resendOtp);
router.post("/login", loginLimiter, login);
router.post("/forgot-password", otpRequestLimiter, forgotPassword);
router.post("/reset-password", otpVerifyLimiter, resetPassword);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);

module.exports = router;
