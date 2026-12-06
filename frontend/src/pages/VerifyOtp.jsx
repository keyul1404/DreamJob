import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const RESEND_COOLDOWN = 30;

const VerifyOtp = () => {
  const { verifyOtp, resendOtp } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!email) navigate("/register");
  }, [email, navigate]);

  useEffect(() => {
    if (cooldown <= 0) return;
    timerRef.current = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timerRef.current);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await verifyOtp(email, otp);
      const path = data.role === "employer" ? "/employer" : "/dashboard";
      navigate(path);
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfo("");
    try {
      await resendOtp(email);
      setInfo("A new code has been sent to your email.");
      setCooldown(RESEND_COOLDOWN);
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend code.");
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-mist-100 px-6 py-16">
      <div className="w-full max-w-md bg-white rounded-2xl border border-mist-200 p-8 shadow-sm">
        <h1 className="font-display text-2xl text-midnight-950 mb-1">Check your email</h1>
        <p className="text-mist-400 text-sm mb-6">
          We sent a 6-digit code to <span className="text-midnight-950 font-medium">{email}</span>.
          Enter it below to verify your account.
        </p>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg px-4 py-2">
            {info}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-midnight-950">Verification code</label>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              placeholder="123456"
              required
              className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 text-center text-2xl tracking-[0.4em] focus-ring focus:border-gold-400"
            />
          </div>
          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors disabled:opacity-60 focus-ring"
          >
            {loading ? "Verifying…" : "Verify account"}
          </button>
        </form>

        <div className="text-sm text-mist-400 mt-6 text-center">
          Didn't get a code?{" "}
          <button
            onClick={handleResend}
            disabled={cooldown > 0}
            className="text-midnight-950 font-medium hover:text-gold-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
          </button>
        </div>
        <p className="text-sm text-mist-400 mt-2 text-center">
          <Link to="/login" className="hover:text-gold-600">Back to login</Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyOtp;
