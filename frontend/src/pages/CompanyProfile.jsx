import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/axios";
import JobCard from "../components/JobCard";

const toLpa = (n) => `${(n / 100000).toFixed(1).replace(".0", "")} LPA`;

const StatTile = ({ icon, label, value, accent }) => (
  <div className="bg-white rounded-2xl border border-mist-200 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3 ${accent}`}>{icon}</div>
    <p className="font-display text-2xl text-midnight-950 leading-none">{value}</p>
    <p className="text-sm text-mist-400 mt-1">{label}</p>
  </div>
);

const CompanyProfile = () => {
  const { id } = useParams();
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [typeFilter, setTypeFilter] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .get(`/company/${id}`)
      .then(({ data }) => {
        setCompany(data.company);
        setJobs(data.jobs);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [id]);

  const insights = useMemo(() => {
    const locations = [...new Set(jobs.map((j) => j.location).filter(Boolean))];

    const skillCount = {};
    jobs.forEach((j) => (j.skills || []).forEach((s) => { skillCount[s] = (skillCount[s] || 0) + 1; }));
    const topSkills = Object.entries(skillCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([skill]) => skill);

    const typeCount = {};
    jobs.forEach((j) => { typeCount[j.jobType] = (typeCount[j.jobType] || 0) + 1; });

    const mins = jobs.map((j) => j.salaryMin).filter((n) => n > 0);
    const maxs = jobs.map((j) => j.salaryMax).filter((n) => n > 0);
    const salary =
      mins.length || maxs.length
        ? { min: Math.min(...(mins.length ? mins : maxs)), max: Math.max(...(maxs.length ? maxs : mins)) }
        : null;

    return { locations, topSkills, typeCount, salary };
  }, [jobs]);

  const visibleJobs = typeFilter ? jobs.filter((j) => j.jobType === typeFilter) : jobs;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // clipboard not available, ignore
    }
  };

  if (loading) return <p className="text-mist-400 max-w-6xl mx-auto px-6 py-16">Loading company…</p>;
  if (error || !company)
    return (
      <div className="max-w-6xl mx-auto px-6 py-20 text-center">
        <p className="text-4xl mb-3">🏢</p>
        <p className="font-display text-xl text-midnight-950 mb-2">Company not found</p>
        <Link to="/jobs" className="text-sm text-gold-600 underline">Browse all roles</Link>
      </div>
    );

  const memberSince = company.createdAt ? new Date(company.createdAt).getFullYear() : "—";

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <Link to="/jobs" className="text-sm text-mist-400 hover:text-midnight-950">← Back to all roles</Link>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-midnight-950 bg-star-field p-8 md:p-10 mt-4 mb-6">
        <svg className="absolute right-6 top-4 w-52 h-52 opacity-40 hidden md:block" viewBox="0 0 300 300">
          <g stroke="#F4C95D" strokeOpacity="0.4">
            <line x1="30" y1="40" x2="110" y2="90" />
            <line x1="110" y1="90" x2="90" y2="180" />
            <line x1="110" y1="90" x2="200" y2="70" />
            <line x1="200" y1="70" x2="250" y2="150" />
          </g>
          <g fill="#F4C95D">
            <circle cx="30" cy="40" r="4" />
            <circle cx="110" cy="90" r="5" />
            <circle cx="90" cy="180" r="4" />
            <circle cx="200" cy="70" r="4" />
            <circle cx="250" cy="150" r="5" />
          </g>
        </svg>

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-3xl bg-gold-400 text-midnight-950 font-display text-5xl flex items-center justify-center shrink-0 shadow-lg">
              {(company.companyName || "C")[0].toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-3xl md:text-4xl text-mist-100">{company.companyName}</h1>
                {company.isEmployerVerified && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-gold-400 text-midnight-950">
                    ✓ Verified employer
                  </span>
                )}
              </div>
              <p className="text-mist-400 mt-2">
                {jobs.length > 0
                  ? `Hiring now · ${jobs.length} open role${jobs.length !== 1 ? "s" : ""}`
                  : "Not hiring right now"}
              </p>
              <div className="flex flex-wrap gap-3 mt-4">
                {company.companyWebsite && (
                  <a href={company.companyWebsite} target="_blank" rel="noreferrer"
                    className="px-5 py-2 rounded-full bg-gold-400 text-midnight-950 text-sm font-semibold hover:bg-gold-500 transition-colors">
                    Visit website ↗
                  </a>
                )}
                <button onClick={handleCopy}
                  className="px-5 py-2 rounded-full border border-midnight-700 text-mist-100 text-sm hover:border-gold-400 hover:text-gold-400 transition-colors focus-ring">
                  {copied ? "✓ Link copied" : "🔗 Share profile"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatTile icon="💼" label="Open roles" value={jobs.length} accent="bg-green-100" />
        <StatTile icon="📍" label="Locations" value={insights.locations.length} accent="bg-blue-100" />
        <StatTile icon="🗂️" label="Job types" value={Object.keys(insights.typeCount).length} accent="bg-gold-400/20" />
        <StatTile icon="📅" label="On Dream Job since" value={memberSince} accent="bg-mist-100" />
      </section>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Jobs */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-xl text-midnight-950">
              Open roles at {company.companyName}
            </h2>
          </div>

          {jobs.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-5">
              <button onClick={() => setTypeFilter("")}
                className={`text-xs px-4 py-2 rounded-full border focus-ring transition-colors ${
                  typeFilter === "" ? "border-gold-400 bg-gold-400/20 text-gold-600 font-semibold" : "border-mist-200 text-midnight-700 hover:border-gold-400"
                }`}>
                All ({jobs.length})
              </button>
              {Object.entries(insights.typeCount).map(([type, count]) => (
                <button key={type} onClick={() => setTypeFilter(typeFilter === type ? "" : type)}
                  className={`text-xs px-4 py-2 rounded-full border focus-ring transition-colors ${
                    typeFilter === type ? "border-gold-400 bg-gold-400/20 text-gold-600 font-semibold" : "border-mist-200 text-midnight-700 hover:border-gold-400"
                  }`}>
                  {type} ({count})
                </button>
              ))}
            </div>
          )}

          {jobs.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-mist-200">
              <p className="text-4xl mb-3">🌙</p>
              <p className="font-display text-lg text-midnight-950 mb-1">No open roles right now</p>
              <p className="text-sm text-mist-400">Check back soon. New roles are posted regularly.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {visibleJobs.map((job) => (
                <JobCard key={job._id} job={job} />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          <div className="bg-white rounded-2xl border border-mist-200 p-5">
            <h3 className="font-display text-lg text-midnight-950 mb-3">About us</h3>
            {company.companyDescription ? (
              <p className="text-sm text-midnight-700 leading-relaxed whitespace-pre-line">
                {company.companyDescription}
              </p>
            ) : (
              <p className="text-sm text-mist-400">This company hasn't added a description yet.</p>
            )}
          </div>

          {insights.locations.length > 0 && (
            <div className="bg-white rounded-2xl border border-mist-200 p-5">
              <h3 className="font-display text-lg text-midnight-950 mb-3">Where we hire</h3>
              <div className="flex flex-wrap gap-2">
                {insights.locations.map((loc) => (
                  <span key={loc} className="text-xs px-3 py-1 rounded-full bg-blue-100 text-blue-700">📍 {loc}</span>
                ))}
              </div>
            </div>
          )}

          {insights.topSkills.length > 0 && (
            <div className="bg-white rounded-2xl border border-mist-200 p-5">
              <h3 className="font-display text-lg text-midnight-950 mb-3">Skills in demand</h3>
              <div className="flex flex-wrap gap-2">
                {insights.topSkills.map((s) => (
                  <span key={s} className="text-xs px-3 py-1 rounded-full bg-midnight-950 text-gold-400">{s}</span>
                ))}
              </div>
            </div>
          )}

          {insights.salary && (
            <div className="rounded-2xl bg-midnight-950 p-5">
              <p className="text-gold-400 text-xs font-semibold tracking-[0.15em] uppercase mb-2">Salary range</p>
              <p className="font-display text-2xl text-mist-100">
                {toLpa(insights.salary.min)} – {toLpa(insights.salary.max)}
              </p>
              <p className="text-xs text-mist-400 mt-1">Across current open roles</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

export default CompanyProfile;