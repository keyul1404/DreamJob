import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";

const NAV = [
  { id: "users", label: "Users", icon: "👥" },
  { id: "jobs", label: "Jobs", icon: "💼" },
  { id: "reports", label: "Reports", icon: "🚩" },
  { id: "activity", label: "Activity", icon: "🕒" },
  { id: "search", label: "Search trends", icon: "🔎" },
];

const getInitials = (name = "") =>
  name.split(" ").filter(Boolean).map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "?";

const timeAgo = (date) => {
  const secs = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (secs < 60) return "just now";
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

const actionDot = (action = "") => {
  if (action.includes("deleted") || action.includes("suspended")) return "bg-red-400";
  if (action.includes("verified")) return "bg-gold-400";
  if (action.includes("registered")) return "bg-green-500";
  if (action.includes("report")) return "bg-orange-400";
  if (action.includes("job")) return "bg-blue-400";
  return "bg-mist-400";
};

const jobStatusStyle = {
  open: "bg-green-100 text-green-700",
  flagged: "bg-gold-400/20 text-gold-600",
  closed: "bg-red-100 text-red-700",
};

const searchInput =
  "w-full md:w-72 rounded-full border border-mist-200 bg-white px-4 py-2 text-sm focus-ring focus:border-gold-400";

const StatTile = ({ icon, label, value, accent }) => (
  <div className="bg-white rounded-2xl border border-mist-200 p-4 hover:shadow-md hover:-translate-y-0.5 transition-all">
    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base mb-3 ${accent}`}>{icon}</div>
    <p className="font-display text-2xl text-midnight-950 leading-none">{value}</p>
    <p className="text-xs text-mist-400 mt-1">{label}</p>
  </div>
);

const AttentionCard = ({ icon, count, label, tone, onClick }) => (
  <button
    onClick={onClick}
    className={`text-left rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-ring ${
      count > 0 ? tone : "bg-white border-mist-200"
    }`}
  >
    <div className="flex items-center justify-between">
      <span className="text-xl">{icon}</span>
      <span className="font-display text-2xl text-midnight-950">{count}</span>
    </div>
    <p className="text-xs text-midnight-700 mt-2">{label}</p>
  </button>
);

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("users");
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [activity, setActivity] = useState([]);
  const [searchAnalytics, setSearchAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const [roleFilter, setRoleFilter] = useState("");
  const [userQuery, setUserQuery] = useState("");
  const [jobStatusFilter, setJobStatusFilter] = useState("");
  const [jobQuery, setJobQuery] = useState("");

  const loadStats = () => api.get("/admin/stats").then(({ data }) => setStats(data)).catch(() => {});
  const loadUsers = () => api.get("/admin/users").then(({ data }) => setUsers(data)).catch(() => {});
  const loadJobs = () => api.get("/admin/jobs").then(({ data }) => setJobs(data)).catch(() => {});
  const loadReports = () =>
    api.get("/admin/reports", { params: { status: "pending" } }).then(({ data }) => setReports(data)).catch(() => {});
  const loadActivity = () =>
    api.get("/admin/activity", { params: { limit: 50 } }).then(({ data }) => setActivity(data)).catch(() => {});
  const loadSearchAnalytics = () =>
    api.get("/admin/search-analytics").then(({ data }) => setSearchAnalytics(data)).catch(() => {});

  useEffect(() => {
    setLoading(true);
    Promise.all([
      loadStats(), loadUsers(), loadJobs(), loadReports(), loadActivity(), loadSearchAnalytics(),
    ]).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleEmployerVerified = async (u) => {
    await api.put(`/admin/users/${u._id}/verify`, { verified: !u.isEmployerVerified });
    loadUsers();
    loadActivity();
  };

  const toggleUserStatus = async (u) => {
    const newStatus = u.status === "active" ? "suspended" : "active";
    await api.put(`/admin/users/${u._id}/status`, { status: newStatus });
    loadUsers();
    loadActivity();
  };

  const removeUser = async (u) => {
    if (!confirm(`Permanently delete ${u.name}? This cannot be undone.`)) return;
    await api.delete(`/admin/users/${u._id}`);
    loadUsers();
    loadStats();
    loadActivity();
  };

  const setJobStatus = async (job, status) => {
    await api.put(`/admin/jobs/${job._id}/status`, { status });
    loadJobs();
    loadActivity();
  };

  const resolveReport = async (report, action) => {
    await api.put(`/admin/reports/${report._id}/resolve`, { action });
    loadReports();
    loadActivity();
    if (action === "flag") loadJobs();
  };

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.companyName || "").toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, userQuery]);

  const userCounts = useMemo(
    () => ({
      all: users.length,
      jobseeker: users.filter((u) => u.role === "jobseeker").length,
      employer: users.filter((u) => u.role === "employer").length,
    }),
    [users]
  );

  const filteredJobs = useMemo(() => {
    const q = jobQuery.trim().toLowerCase();
    return jobs.filter((j) => {
      if (jobStatusFilter && j.status !== jobStatusFilter) return false;
      if (!q) return true;
      return (j.title || "").toLowerCase().includes(q) || (j.companyName || "").toLowerCase().includes(q);
    });
  }, [jobs, jobStatusFilter, jobQuery]);

  const jobCounts = useMemo(
    () => ({
      all: jobs.length,
      open: jobs.filter((j) => j.status === "open").length,
      closed: jobs.filter((j) => j.status === "closed").length,
      flagged: jobs.filter((j) => j.status === "flagged").length,
    }),
    [jobs]
  );

  const attention = useMemo(
    () => ({
      reports: reports.length,
      flagged: jobs.filter((j) => j.status === "flagged").length,
      suspended: users.filter((u) => u.status === "suspended").length,
      unverified: users.filter((u) => u.role === "employer" && !u.isEmployerVerified).length,
    }),
    [reports, jobs, users]
  );

  const seekerPct =
    stats && stats.totalUsers > 0 ? Math.round((stats.totalJobseekers / stats.totalUsers) * 100) : 0;

  const maxTerm = Math.max(1, ...(searchAnalytics?.topTerms || []).map((t) => t.count));
  const maxLoc = Math.max(1, ...(searchAnalytics?.topLocations || []).map((l) => l.count));

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-midnight-950 bg-star-field p-8 mb-6">
        <svg className="absolute right-6 top-4 w-48 h-48 opacity-40 hidden md:block" viewBox="0 0 300 300">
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
          <div>
            <p className="text-gold-400 text-xs font-semibold tracking-[0.2em] uppercase">
              {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="font-display text-3xl text-mist-100 mt-1">Admin control room</h1>
            <p className="text-mist-400 text-sm mt-1">Everything happening on Dream Job, at a glance.</p>
          </div>
          <div className="flex items-center gap-3">
            {stats && (
              <div className="bg-midnight-900 border border-midnight-700 rounded-2xl px-5 py-3 min-w-[190px]">
                <p className="text-xs text-mist-400 mb-2">Seekers vs employers</p>
                <div className="flex h-2 rounded-full overflow-hidden bg-midnight-700">
                  <div className="bg-gold-400" style={{ width: `${seekerPct}%` }} />
                  <div className="bg-blue-400" style={{ width: `${100 - seekerPct}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-mist-400 mt-2">
                  <span>{stats.totalJobseekers} seekers</span>
                  <span>{stats.totalEmployers} employers</span>
                </div>
              </div>
            )}
            <button
              onClick={() => setTab("reports")}
              className={`px-5 py-3 rounded-full text-sm font-semibold focus-ring transition-colors ${
                reports.length > 0
                  ? "bg-gold-400 text-midnight-950 hover:bg-gold-500"
                  : "border border-midnight-700 text-mist-100 hover:border-gold-400"
              }`}
            >
              {reports.length > 0 ? `🚩 ${reports.length} pending` : "✓ No pending reports"}
            </button>
          </div>
        </div>
      </section>

      {/* Stats */}
      {stats && (
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          <StatTile icon="👥" label="Total users" value={stats.totalUsers} accent="bg-mist-100" />
          <StatTile icon="🧑‍💻" label="Job seekers" value={stats.totalJobseekers} accent="bg-gold-400/20" />
          <StatTile icon="🏢" label="Employers" value={stats.totalEmployers} accent="bg-blue-100" />
          <StatTile icon="💼" label="Total jobs" value={stats.totalJobs} accent="bg-mist-100" />
          <StatTile icon="🟢" label="Open jobs" value={stats.openJobs} accent="bg-green-100" />
          <StatTile icon="📨" label="Applications" value={stats.totalApplications} accent="bg-gold-400/20" />
        </section>
      )}

      {/* Needs attention */}
      <section className="mb-8">
        <h2 className="font-display text-lg text-midnight-950 mb-3">Needs attention</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <AttentionCard icon="🚩" count={attention.reports} label="Pending reports"
            tone="bg-red-50 border-red-200" onClick={() => setTab("reports")} />
          <AttentionCard icon="⚠️" count={attention.flagged} label="Flagged jobs"
            tone="bg-gold-400/10 border-gold-400" onClick={() => { setTab("jobs"); setJobStatusFilter("flagged"); }} />
          <AttentionCard icon="⏸️" count={attention.suspended} label="Suspended users"
            tone="bg-orange-50 border-orange-200" onClick={() => { setTab("users"); setRoleFilter(""); }} />
          <AttentionCard icon="🪪" count={attention.unverified} label="Unverified employers"
            tone="bg-blue-50 border-blue-200" onClick={() => { setTab("users"); setRoleFilter("employer"); }} />
        </div>
      </section>

      <div className="grid lg:grid-cols-[230px_1fr] gap-8">
        {/* Sidebar */}
        <aside>
          <nav className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible bg-white rounded-2xl border border-mist-200 p-2">
            {NAV.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap focus-ring transition-colors ${
                  tab === item.id
                    ? "bg-midnight-950 text-gold-400"
                    : "text-midnight-700 hover:bg-mist-100"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span className="flex-1 text-left">{item.label}</span>
                {item.id === "reports" && reports.length > 0 && (
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                    tab === item.id ? "bg-gold-400 text-midnight-950" : "bg-red-100 text-red-700"
                  }`}>
                    {reports.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <main className="min-w-0">
          {loading ? (
            <p className="text-mist-400">Loading…</p>
          ) : tab === "users" ? (
            <div>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "", label: `All (${userCounts.all})` },
                    { id: "jobseeker", label: `Job seekers (${userCounts.jobseeker})` },
                    { id: "employer", label: `Employers (${userCounts.employer})` },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      onClick={() => setRoleFilter(chip.id)}
                      className={`text-xs px-4 py-2 rounded-full border focus-ring transition-colors ${
                        roleFilter === chip.id
                          ? "border-gold-400 bg-gold-400/20 text-gold-600 font-semibold"
                          : "border-mist-200 text-midnight-700 hover:border-gold-400"
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <input
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Search name, email or company…"
                  className={searchInput}
                />
              </div>

              <div className="space-y-3">
                {filteredUsers.map((u) => (
                  <div key={u._id}
                    className="bg-white rounded-2xl border border-mist-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-gold-400 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-midnight-950 text-gold-400 font-display flex items-center justify-center shrink-0">
                        {getInitials(u.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-midnight-950 truncate">
                          {u.name}
                          {u.role === "employer" && u.isEmployerVerified && (
                            <span className="ml-2 text-xs text-gold-600" title="Verified employer">✓ Verified</span>
                          )}
                        </p>
                        <p className="text-xs text-mist-400 truncate">
                          {u.email}{u.companyName ? ` · ${u.companyName}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span className="text-xs px-2.5 py-1 rounded-full bg-mist-100 text-midnight-700 capitalize">{u.role}</span>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                        u.status === "active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      }`}>
                        {u.status}
                      </span>
                      {u.role !== "admin" && (
                        <>
                          {u.role === "employer" && (
                            <button onClick={() => toggleEmployerVerified(u)}
                              className="text-xs px-3 py-1.5 rounded-full border border-mist-200 text-midnight-700 hover:border-gold-400 focus-ring transition-colors">
                              {u.isEmployerVerified ? "Unverify" : "Verify"}
                            </button>
                          )}
                          <button onClick={() => toggleUserStatus(u)}
                            className="text-xs px-3 py-1.5 rounded-full border border-mist-200 text-midnight-700 hover:border-gold-400 focus-ring transition-colors">
                            {u.status === "active" ? "Suspend" : "Reactivate"}
                          </button>
                          <button onClick={() => removeUser(u)}
                            className="text-xs px-3 py-1.5 rounded-full text-red-600 hover:bg-red-50 focus-ring transition-colors">
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {filteredUsers.length === 0 && (
                  <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-mist-200">
                    <p className="text-3xl mb-2">🔍</p>
                    <p className="text-sm text-mist-400">No users match your search.</p>
                  </div>
                )}
              </div>
            </div>
          ) : tab === "jobs" ? (
            <div>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "", label: `All (${jobCounts.all})` },
                    { id: "open", label: `Open (${jobCounts.open})` },
                    { id: "flagged", label: `Flagged (${jobCounts.flagged})` },
                    { id: "closed", label: `Closed (${jobCounts.closed})` },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      onClick={() => setJobStatusFilter(chip.id)}
                      className={`text-xs px-4 py-2 rounded-full border focus-ring transition-colors ${
                        jobStatusFilter === chip.id
                          ? "border-gold-400 bg-gold-400/20 text-gold-600 font-semibold"
                          : "border-mist-200 text-midnight-700 hover:border-gold-400"
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
                <input
                  value={jobQuery}
                  onChange={(e) => setJobQuery(e.target.value)}
                  placeholder="Search job or company…"
                  className={searchInput}
                />
              </div>

              <div className="space-y-3">
                {filteredJobs.map((job) => (
                  <div key={job._id}
                    className="bg-white rounded-2xl border border-mist-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-gold-400 transition-colors">
                    <div className="min-w-0">
                      <p className="font-display text-lg text-midnight-950 truncate">{job.title}</p>
                      <p className="text-xs text-mist-400 truncate">
                        {job.companyName} · {job.employer?.email}
                      </p>
                      <div className="flex gap-2 mt-2">
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-mist-100 text-midnight-700">
                          👥 {job.applicationsCount || 0} applicants
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-mist-100 text-midnight-700">
                          👁 {job.views || 0} views
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${jobStatusStyle[job.status]}`}>
                        {job.status}
                      </span>
                      <select
                        value={job.status}
                        onChange={(e) => setJobStatus(job, e.target.value)}
                        className="text-xs rounded-lg border border-mist-200 px-3 py-2 focus-ring focus:border-gold-400"
                      >
                        <option value="open">Open</option>
                        <option value="closed">Closed</option>
                        <option value="flagged">Flagged</option>
                      </select>
                    </div>
                  </div>
                ))}
                {filteredJobs.length === 0 && (
                  <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-mist-200">
                    <p className="text-3xl mb-2">💼</p>
                    <p className="text-sm text-mist-400">No jobs match this filter.</p>
                  </div>
                )}
              </div>
            </div>
          ) : tab === "reports" ? (
            <div className="space-y-4">
              {reports.map((report) => (
                <div key={report._id} className="bg-white rounded-2xl border border-red-100 p-5">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="min-w-0">
                      <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-red-100 text-red-700 mb-2">
                        🚩 {report.reason}
                      </span>
                      <p className="font-display text-lg text-midnight-950">{report.job?.title || "Job removed"}</p>
                      <p className="text-sm text-mist-400">{report.job?.companyName}</p>
                      {report.details && (
                        <p className="text-sm text-midnight-700 bg-mist-100 rounded-xl px-3 py-2 mt-3">“{report.details}”</p>
                      )}
                      <p className="text-xs text-mist-400 mt-3">
                        Reported by {report.reporter?.name} ({report.reporter?.email}) · {timeAgo(report.createdAt)}
                      </p>
                    </div>
                    <div className="flex md:flex-col gap-2 shrink-0">
                      <button onClick={() => resolveReport(report, "flag")}
                        className="text-xs px-4 py-2 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 focus-ring transition-colors">
                        Flag job
                      </button>
                      <button onClick={() => resolveReport(report, "dismiss")}
                        className="text-xs px-4 py-2 rounded-full bg-mist-100 text-midnight-700 font-semibold hover:bg-mist-200 focus-ring transition-colors">
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {reports.length === 0 && (
                <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-mist-200">
                  <p className="text-4xl mb-3">🎉</p>
                  <p className="font-display text-lg text-midnight-950 mb-1">All clear</p>
                  <p className="text-sm text-mist-400">No pending reports. Nice and clean.</p>
                </div>
              )}
            </div>
          ) : tab === "activity" ? (
            <div className="bg-white rounded-2xl border border-mist-200 p-6">
              {activity.length === 0 ? (
                <p className="text-sm text-mist-400 text-center py-8">No activity recorded yet.</p>
              ) : (
                <ol className="relative border-l-2 border-mist-200 ml-2 space-y-6">
                  {activity.map((log) => (
                    <li key={log._id} className="ml-6 relative">
                      <span className={`absolute -left-[33px] top-1 w-3.5 h-3.5 rounded-full ring-4 ring-white ${actionDot(log.action)}`} />
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm text-midnight-950">{log.description}</p>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-mist-100 text-midnight-700 capitalize shrink-0">
                          {log.action.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="text-xs text-mist-400 mt-1">
                        {log.actor ? `${log.actor.name} · ` : ""}{timeAgo(log.createdAt)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ) : (
            <div>
              <p className="text-sm text-mist-400 mb-5">
                What job seekers searched for in the last 30 days
                {searchAnalytics && ` · ${searchAnalytics.totalSearches} total searches`}
              </p>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-mist-200 p-5">
                  <h3 className="font-display text-lg text-midnight-950 mb-4">Top search terms</h3>
                  <div className="space-y-3">
                    {searchAnalytics?.topTerms.map((t) => (
                      <div key={t.term}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-midnight-950 capitalize">{t.term}</span>
                          <span className="text-gold-600 font-semibold">{t.count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-mist-100 overflow-hidden">
                          <div className="h-full bg-gold-400 rounded-full" style={{ width: `${(t.count / maxTerm) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                    {(!searchAnalytics || searchAnalytics.topTerms.length === 0) && (
                      <p className="text-sm text-mist-400 py-6 text-center">No search data yet.</p>
                    )}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-mist-200 p-5">
                  <h3 className="font-display text-lg text-midnight-950 mb-4">Top searched locations</h3>
                  <div className="space-y-3">
                    {searchAnalytics?.topLocations.map((l) => (
                      <div key={l.location}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="text-midnight-950 capitalize">📍 {l.location}</span>
                          <span className="text-blue-600 font-semibold">{l.count}</span>
                        </div>
                        <div className="h-2 rounded-full bg-mist-100 overflow-hidden">
                          <div className="h-full bg-blue-400 rounded-full" style={{ width: `${(l.count / maxLoc) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                    {(!searchAnalytics || searchAnalytics.topLocations.length === 0) && (
                      <p className="text-sm text-mist-400 py-6 text-center">No location search data yet.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;