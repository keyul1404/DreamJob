import { Link } from "react-router-dom";

const formatSalary = (min, max) => {
  if (!min && !max) return null;
  const fmt = (n) => `${(n / 1000).toFixed(0)}k`;
  if (min && max) return `₹${fmt(min)} – ₹${fmt(max)}`;
  return `₹${fmt(min || max)}+`;
};

const JobCard = ({ job }) => {
  const salary = formatSalary(job.salaryMin, job.salaryMax);
  return (
    <Link
      to={`/jobs/${job._id}`}
      className="block bg-white rounded-2xl border border-mist-200 p-6 hover:border-gold-400 hover:shadow-lg transition-all group"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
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
        <span className="shrink-0 text-xs font-semibold px-3 py-1 rounded-full bg-midnight-950 text-gold-400">
          {job.jobType}
        </span>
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