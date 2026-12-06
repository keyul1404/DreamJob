const crypto = require("crypto");

// Generates a 6-digit numeric OTP
const generateOtp = () => crypto.randomInt(100000, 999999).toString();

const getOtpExpiry = () => {
  const minutes = Number(process.env.OTP_EXPIRES_MINUTES) || 10;
  return new Date(Date.now() + minutes * 60 * 1000);
};

module.exports = { generateOtp, getOtpExpiry };
