const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const { generateOtp, getOtpExpiry } = require("../utils/otp");
const { sendEmail, otpEmailTemplate } = require("../utils/sendEmail");
const logActivity = require("../utils/logActivity");

// @desc Register a new user (jobseeker or employer) — creates an unverified account and emails an OTP
// @route POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, role, companyName } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    if (role === "admin") {
      return res.status(403).json({ message: "Cannot self-register as admin" });
    }

    const existing = await User.findOne({ email });
    if (existing && existing.isVerified) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    if (role === "employer" && !companyName) {
      return res.status(400).json({ message: "Company name is required for employer accounts" });
    }

    const otp = generateOtp();
    const otpExpires = getOtpExpiry();

    let user;
    if (existing && !existing.isVerified) {
      // Re-registration attempt on an unverified account: refresh details + resend OTP
      existing.name = name;
      existing.password = password;
      existing.role = role === "employer" ? "employer" : "jobseeker";
      existing.companyName = companyName || "";
      existing.otp = otp;
      existing.otpExpires = otpExpires;
      await existing.save();
      user = existing;
    } else {
      user = await User.create({
        name,
        email,
        password,
        role: role === "employer" ? "employer" : "jobseeker",
        companyName: companyName || "",
        isVerified: false,
        otp,
        otpExpires,
      });
    }

    try {
      await sendEmail({
        to: user.email,
        subject: "Verify your Dream Job account",
        html: otpEmailTemplate({ name: user.name, otp, purpose: "verify" }),
      });
    } catch (mailErr) {
      console.error("Failed to send verification email:", mailErr.message);
      return res.status(500).json({ message: "Could not send verification email. Try registering again." });
    }

    res.status(201).json({
      message: "Verification code sent to your email.",
      email: user.email,
      requiresVerification: true,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Verify the OTP sent at registration, then log the user in
// @route POST /api/auth/verify-otp
const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and code are required" });
    }

    const user = await User.findOne({ email }).select("+otp +otpExpires");
    if (!user) return res.status(404).json({ message: "Account not found" });
    if (user.isVerified) return res.status(400).json({ message: "Account already verified" });

    if (!user.otp || user.otp !== otp) {
      return res.status(400).json({ message: "Incorrect verification code" });
    }
    if (user.otpExpires < new Date()) {
      return res.status(400).json({ message: "Code expired. Please request a new one." });
    }

    user.isVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    logActivity(
      "user_registered",
      user._id,
      `${user.role === "employer" ? "Employer" : "Job seeker"} "${user.name}" (${user.email}) registered`
    );

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Resend the registration OTP
// @route POST /api/auth/resend-otp
const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "Account not found" });
    if (user.isVerified) return res.status(400).json({ message: "Account already verified" });

    const otp = generateOtp();
    user.otp = otp;
    user.otpExpires = getOtpExpiry();
    await user.save();

    await sendEmail({
      to: user.email,
      subject: "Your new Dream Job verification code",
      html: otpEmailTemplate({ name: user.name, otp, purpose: "verify" }),
    });

    res.json({ message: "A new verification code has been sent." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Login user
// @route POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.role !== "admin" && !user.isVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in.",
        requiresVerification: true,
        email: user.email,
      });
    }
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account has been suspended. Contact support." });
    }
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Request a password-reset OTP
// @route POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    // Always respond with a generic success message so we don't leak which emails exist
    const genericResponse = { message: "If that email is registered, a reset code has been sent." };

    if (!user) return res.json(genericResponse);

    const otp = generateOtp();
    user.resetOtp = otp;
    user.resetOtpExpires = getOtpExpiry();
    await user.save();

    await sendEmail({
      to: user.email,
      subject: "Reset your Dream Job password",
      html: otpEmailTemplate({ name: user.name, otp, purpose: "reset" }),
    });

    res.json(genericResponse);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Verify reset OTP and set a new password
// @route POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: "Email, code, and new password are required" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({ email }).select("+resetOtp +resetOtpExpires");
    if (!user) return res.status(404).json({ message: "Account not found" });

    if (!user.resetOtp || user.resetOtp !== otp) {
      return res.status(400).json({ message: "Incorrect reset code" });
    }
    if (user.resetOtpExpires < new Date()) {
      return res.status(400).json({ message: "Reset code expired. Please request a new one." });
    }

    user.password = newPassword;
    user.resetOtp = undefined;
    user.resetOtpExpires = undefined;
    await user.save();

    res.json({ message: "Password updated. You can now log in." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc Get logged in user's profile
// @route GET /api/auth/me
const getMe = async (req, res) => {
  res.json(req.user);
};

// @desc Update logged in user's profile
// @route PUT /api/auth/me
const updateMe = async (req, res) => {
  try {
    const allowedFields = [
      "name", "headline", "skills", "resumeUrl", "experienceYears", "location",
      "companyName", "companyWebsite", "companyDescription",
    ];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  register, login, getMe, updateMe,
  verifyOtp, resendOtp, forgotPassword, resetPassword,
};