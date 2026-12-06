import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await login(form.email, form.password);
      const path = data.role === "admin" ? "/admin" : data.role === "employer" ? "/employer" : "/dashboard";
      navigate(path);
    } catch (err) {
      const resData = err.response?.data;
      if (resData?.requiresVerification) {
        navigate("/verify-otp", { state: { email: resData.email } });
        return;
      }
      setError(resData?.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-mist-100 px-6 py-16">
      <div className="w-full max-w-md bg-white rounded-2xl border border-mist-200 p-8 shadow-sm">
        <h1 className="font-display text-2xl text-midnight-950 mb-1">Welcome back</h1>
        <p className="text-mist-400 text-sm mb-6">Log in to continue your search.</p>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-midnight-950">Email</label>
            <input
              type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-midnight-950">Password</label>
            <input
              type="password" required value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
            />
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors disabled:opacity-60 focus-ring"
          >
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p className="text-sm text-mist-400 mt-4 text-center">
          <Link to="/forgot-password" className="hover:text-gold-600">Forgot password?</Link>
        </p>

        <p className="text-sm text-mist-400 mt-3 text-center">
          Don't have an account?{" "}
          <Link to="/register" className="text-midnight-950 font-medium hover:text-gold-600">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
