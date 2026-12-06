const nodemailer = require("nodemailer");

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: Number(process.env.EMAIL_PORT) === 465,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
  return transporter;
};

// Call this once at server startup to fail fast with a clear message
const verifyEmailConfig = async () => {
  try {
    await getTransporter().verify();
    console.log("Email transporter ready — OTP emails will send.");
  } catch (err) {
    console.error("EMAIL CONFIG ERROR — OTP emails will NOT send:", err.message);
    console.error("Check EMAIL_HOST / EMAIL_PORT / EMAIL_USER / EMAIL_PASS in backend/.env");
  }
};

// options: { to, subject, html }
const sendEmail = async ({ to, subject, html }) => {
  const t = getTransporter();
  await t.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to,
    subject,
    html,
  });
};

const otpEmailTemplate = ({ name, otp, purpose }) => `
  <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #E7E9F5; border-radius: 12px;">
    <h2 style="color: #10163C; margin-bottom: 4px;">Dream Job</h2>
    <p style="color: #444;">Hi ${name || "there"},</p>
    <p style="color: #444;">
      ${purpose === "reset"
        ? "You requested to reset your Dream Job password. Use the code below to continue:"
        : "Use the code below to verify your email and finish creating your Dream Job account:"}
    </p>
    <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #10163C; background: #F5F6FA; padding: 16px; text-align: center; border-radius: 8px; margin: 20px 0;">
      ${otp}
    </div>
    <p style="color: #888; font-size: 13px;">
      This code expires in ${process.env.OTP_EXPIRES_MINUTES || 10} minutes.
      If you didn't request this, you can safely ignore this email.
    </p>
  </div>
`;

const STATUS_COPY = {
  reviewed: { headline: "Your application is being reviewed", tone: "The employer has started reviewing your application." },
  shortlisted: { headline: "You've been shortlisted! 🎉", tone: "Great news — you've moved forward in the process." },
  rejected: { headline: "Application update", tone: "The employer has decided not to move forward with your application this time." },
  hired: { headline: "Congratulations — you got the job! 🎉", tone: "The employer would like to move forward and hire you." },
  applied: { headline: "Application received", tone: "Your application has been received." },
};

const statusUpdateEmailTemplate = ({ name, jobTitle, companyName, status }) => {
  const copy = STATUS_COPY[status] || { headline: "Application update", tone: `Your application status is now "${status}".` };
  return `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #E7E9F5; border-radius: 12px;">
      <h2 style="color: #10163C; margin-bottom: 4px;">Dream Job</h2>
      <p style="color: #444;">Hi ${name || "there"},</p>
      <h3 style="color: #10163C; margin: 16px 0 8px;">${copy.headline}</h3>
      <p style="color: #444;">${copy.tone}</p>
      <div style="background: #F5F6FA; padding: 16px; border-radius: 8px; margin: 20px 0;">
        <p style="margin: 0; color: #10163C; font-weight: 600;">${jobTitle || "The role"}</p>
        <p style="margin: 4px 0 0; color: #888; font-size: 14px;">${companyName || ""}</p>
      </div>
      <p style="color: #888; font-size: 13px;">
        Log in to Dream Job to see the full status of all your applications.
      </p>
    </div>
  `;
};

module.exports = { sendEmail, otpEmailTemplate, verifyEmailConfig, statusUpdateEmailTemplate };