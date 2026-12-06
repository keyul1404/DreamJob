import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/jobs?search=${encodeURIComponent(searchTerm.trim())}`);
      setSearchTerm("");
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const dashboardPath =
    user?.role === "admin" ? "/admin" : user?.role === "employer" ? "/employer" : "/dashboard";

  return (
    <header className="sticky top-0 z-50 bg-midnight-950/95 backdrop-blur border-b border-midnight-700">
      <nav className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="text-gold-400 text-xl">✦</span>
          <span className="font-display text-lg text-mist-100 tracking-tight">
            Dream<span className="text-gold-400">Job</span>
          </span>
        </Link>

        <form onSubmit={handleSearch} className="hidden md:flex items-center flex-1 max-w-xs mx-6">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search jobs, skills…"
            className="w-full bg-midnight-900 border border-midnight-700 rounded-full px-4 py-1.5 text-sm text-mist-100 placeholder:text-mist-400 focus-ring focus:border-gold-400"
          />
        </form>

        <div className="flex items-center gap-6 text-sm font-medium">
          <Link to="/jobs" className="text-mist-200 hover:text-gold-400 transition-colors focus-ring rounded">
            Browse jobs
          </Link>

          {user ? (
            <>
              <Link to={dashboardPath} className="text-mist-200 hover:text-gold-400 transition-colors focus-ring rounded">
                Dashboard
              </Link>
              <span className="text-mist-400 hidden sm:inline">{user.name}</span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-full border border-midnight-700 text-mist-100 hover:border-gold-400 hover:text-gold-400 transition-colors focus-ring"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-mist-200 hover:text-gold-400 transition-colors focus-ring rounded">
                Log in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors focus-ring"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
