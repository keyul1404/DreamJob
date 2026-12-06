import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ForgotPassword = () => {
  const { forgotPassword } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await forgotPassword(email);
      navigate("/reset-password", { state: { email } });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-mist-100 px-6 py-16">
      <div className="w-full max-w-md bg-white rounded-2xl border border-mist-200 p-8 shadow-sm">
        <h1 className="font-display text-2xl text-midnight-950 mb-1">Forgot your password?</h1>
        <p className="text-mist-400 text-sm mb-6">
          Enter your account email and we'll send you a reset code.
        </p>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-midnight-950">Email</label>
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
            />
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors disabled:opacity-60 focus-ring"
          >
            {loading ? "Sending code…" : "Send reset code"}
          </button>
        </form>

        <p className="text-sm text-mist-400 mt-6 text-center">
          <Link to="/login" className="hover:text-gold-600">Back to login</Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
