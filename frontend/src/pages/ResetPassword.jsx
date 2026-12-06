import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ResetPassword = () => {
  const { resetPassword, forgotPassword } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const emailFromState = location.state?.email || "";

  const [email, setEmail] = useState(emailFromState);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendMsg, setResendMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      await resetPassword(email, otp, newPassword);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset password.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setResendMsg("");
    try {
      await forgotPassword(email);
      setResendMsg("A new reset code has been sent.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend code.");
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-mist-100 px-6 py-16">
      <div className="w-full max-w-md bg-white rounded-2xl border border-mist-200 p-8 shadow-sm">
        <h1 className="font-display text-2xl text-midnight-950 mb-1">Reset your password</h1>
        <p className="text-mist-400 text-sm mb-6">
          Enter the code we emailed you along with your new password.
        </p>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            {error}
          </div>
        )}
        {resendMsg && (
          <div className="mb-4 text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-4 py-2">
            {resendMsg}
          </div>
        )}
        {success ? (
          <div className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
            Password updated. Redirecting you to log in…
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-midnight-950">Email</label>
              <input
                type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Reset code</label>
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric" placeholder="123456" required
                className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 text-center text-xl tracking-[0.3em] focus-ring focus:border-gold-400"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">New password</label>
              <input
                type="password" required minLength={6} value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Confirm new password</label>
              <input
                type="password" required minLength={6} value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
              />
            </div>
            <button
              type="submit" disabled={loading}
              className="w-full py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors disabled:opacity-60 focus-ring"
            >
              {loading ? "Updating…" : "Reset password"}
            </button>
          </form>
        )}

        {!success && (
          <div className="text-sm text-mist-400 mt-6 text-center">
            Didn't get a code?{" "}
            <button onClick={handleResend} className="text-midnight-950 font-medium hover:text-gold-600">
              Resend
            </button>
          </div>
        )}
        <p className="text-sm text-mist-400 mt-2 text-center">
          <Link to="/login" className="hover:text-gold-600">Back to login</Link>
        </p>
      </div>
    </div>
  );
};

export default ResetPassword;
