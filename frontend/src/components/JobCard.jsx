import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const formatSalary = (min, max) => {
  if (!min && !max) return null;
  const fmt = (n) => `${(n / 1000).toFixed(0)}k`;
  if (min && max) return `₹${fmt(min)} – ₹${fmt(max)}`;
  return `₹${fmt(min || max)}+`;
};

const JobCard = ({ job, isSaved = false, onSaveChange }) => {
  const { user, savedJobIds, toggleSaved } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const salary = formatSalary(job.salaryMin, job.salaryMax);
  const saved = savedJobIds.includes(job._id) || isSaved;
  // Visible to job seekers and to visitors (who are sent to log in). Hidden for employers/admins.
  const showSave = !user || user.role === "jobseeker";

  const handleSave = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const nowSaved = await toggleSaved(job._id, saved);
      onSaveChange?.(job._id, nowSaved);
    } catch (err) {
      // non-critical: the star is reverted automatically
    } finally {
      setBusy(false);
    }
  };

  return (
    <Link
      to={`/jobs/${job._id}`}
      className="block bg-white rounded-2xl border border-mist-200 p-6 hover:border-gold-400 hover:shadow-lg transition-all group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-lg text-midnight-950 group-hover:text-midnight-700">
            {job.title}
          </h3>
          <p className="text-sm text-midnight-700 mt-1">
            {job.companyName}
            {job.employer?.isEmployerVerified && (
              <span className="text-gold-600 ml-1" title="Verified employer">✓</span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-midnight-950 text-gold-400">
            {job.jobType}
          </span>
          {showSave && (
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              aria-label={saved ? "Remove from saved jobs" : "Save job"}
              title={saved ? "Saved. Click to remove" : "Save this job"}
              className={`w-9 h-9 rounded-full flex items-center justify-center text-lg border transition-colors focus-ring disabled:opacity-60 ${
                saved
                  ? "bg-gold-400 border-gold-400 text-midnight-950"
                  : "bg-white border-mist-200 text-mist-400 hover:border-gold-400 hover:text-gold-600"
              }`}
            >
              {saved ? "★" : "☆"}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-4 text-sm text-mist-400">
        <span>📍 {job.location}</span>
        <span>{job.experienceLevel} level</span>
        {salary && <span>{salary}/yr</span>}
        {job.expiresAt && (
          <span>
            Apply by {new Date(job.expiresAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
          </span>
        )}
      </div>

      {job.skills?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4">
          {job.skills.slice(0, 4).map((skill) => (
            <span key={skill} className="text-xs px-2.5 py-1 rounded-full bg-mist-100 text-midnight-700">
              {skill}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
};

export default JobCard;