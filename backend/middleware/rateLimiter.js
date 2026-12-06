const rateLimit = require("express-rate-limit");

// Login: 10 attempts per 15 minutes per IP — slows brute-force password guessing
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many login attempts. Please try again in 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// OTP requests (register / resend / forgot-password): 5 per 15 minutes per IP —
// stops someone spamming an inbox or racking up your email provider's quota
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: "Too many code requests. Please wait a while before trying again." },
  standardHeaders: true,
  legacyHeaders: false,
});

// OTP verification (checking the code): 10 attempts per 15 minutes per IP —
// stops brute-forcing the 6-digit code
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many attempts. Please request a new code and try again shortly." },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { loginLimiter, otpRequestLimiter, otpVerifyLimiter };