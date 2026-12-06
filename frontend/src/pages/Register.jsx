import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("jobseeker");
  const [form, setForm] = useState({ name: "", email: "", password: "", companyName: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await register({ ...form, role });
      navigate("/verify-otp", { state: { email: data.email } });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-mist-100 px-6 py-16">
      <div className="w-full max-w-md bg-white rounded-2xl border border-mist-200 p-8 shadow-sm">
        <h1 className="font-display text-2xl text-midnight-950 mb-1">Create your account</h1>
        <p className="text-mist-400 text-sm mb-6">
          Join Dream Job in under a minute — we'll email you a code to verify your address.
        </p>

        <div className="flex gap-2 mb-6 bg-mist-100 rounded-full p-1">
          {["jobseeker", "employer"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              className={`flex-1 py-2 rounded-full text-sm font-medium transition-colors focus-ring ${
                role === r ? "bg-midnight-950 text-gold-400" : "text-midnight-700"
              }`}
            >
              {r === "jobseeker" ? "Job seeker" : "Employer"}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-midnight-950">Full name</label>
            <input
              name="name" required value={form.name} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
            />
          </div>
          {role === "employer" && (
            <div>
              <label className="text-sm font-medium text-midnight-950">Company name</label>
              <input
                name="companyName" required value={form.companyName} onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
              />
            </div>
          )}
          <div>
            <label className="text-sm font-medium text-midnight-950">Email</label>
            <input
              type="email" name="email" required value={form.email} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-midnight-950">Password</label>
            <input
              type="password" name="password" required minLength={6} value={form.password} onChange={handleChange}
              className="mt-1 w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
            />
          </div>
          <button
            type="submit" disabled={loading}
            className="w-full py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors disabled:opacity-60 focus-ring"
          >
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="text-sm text-mist-400 mt-6 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-midnight-950 font-medium hover:text-gold-600">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
