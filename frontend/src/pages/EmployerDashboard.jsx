import { useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace("/api", "");

const emptyJob = {
  title: "", description: "", location: "", jobType: "Full-time", experienceLevel: "Entry",
  skills: "", requirements: "", salaryMin: "", salaryMax: "", expiresAt: "",
};

const STATUSES = ["applied", "reviewed", "shortlisted", "rejected", "hired"];

const statusColors = {
  applied: "bg-mist-200 text-midnight-700",
  reviewed: "bg-blue-100 text-blue-700",
  shortlisted: "bg-gold-400/20 text-gold-600",
  hired: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

const dotColors = {
  applied: "bg-mist-400",
  reviewed: "bg-blue-400",
  shortlisted: "bg-gold-400",
  hired: "bg-green-500",
  rejected: "bg-red-400",
};

const getInitials = (name = "") =>
  name.split(" ").filter(Boolean).map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "?";

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short" });

const toDateInput = (d) => (d ? new Date(d).toISOString().split("T")[0] : "");

const daysLeft = (expiresAt) => {
  if (!expiresAt) return null;
  return Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 86400000);
};

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

const inputClass =
  "mt-1 w-full rounded-xl border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400 bg-white";

const StatTile = ({ icon, label, value, accent }) => (
  <div className="bg-white rounded-2xl border border-mist-200 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3 ${accent}`}>{icon}</div>
    <p className="font-display text-3xl text-midnight-950 leading-none">{value}</p>
    <p className="text-sm text-mist-400 mt-1">{label}</p>
  </div>
);

const EmployerDashboard = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [form, setForm] = useState(emptyJob);
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState("");
  const [selectedJob, setSelectedJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [applicantsLoading, setApplicantsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [analyticsJob, setAnalyticsJob] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const loadJobs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/jobs/employer/mine");
      setJobs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadJobs(); }, []);

  const stats = useMemo(() => {
    const openJobs = jobs.filter((j) => j.status === "open").length;
    const totalApplicants = jobs.reduce((sum, j) => sum + (j.applicationsCount || 0), 0);
    const totalViews = jobs.reduce((sum, j) => sum + (j.views || 0), 0);
    const topJob = jobs.reduce(
      (best, j) => ((j.applicationsCount || 0) > (best?.applicationsCount || 0) ? j : best),
      null
    );
    const expiringSoon = jobs.filter((j) => {
      const d = daysLeft(j.expiresAt);
      return j.status === "open" && d !== null && d >= 0 && d <= 7;
    }).length;
    return { openJobs, totalApplicants, totalViews, topJob, expiringSoon };
  }, [jobs]);

  /* ---------- post / edit form ---------- */

  const openNewForm = () => {
    setEditingJob(null);
    setForm(emptyJob);
    setPostError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingJob(null);
    setForm(emptyJob);
    setPostError("");
  };

  const startEdit = (job) => {
    setEditingJob(job);
    setForm({
      title: job.title || "",
      description: job.description || "",
      location: job.location || "",
      jobType: job.jobType || "Full-time",
      experienceLevel: job.experienceLevel || "Entry",
      skills: (job.skills || []).join(", "),
      requirements: (job.requirements || []).join("\n"),
      salaryMin: job.salaryMin ? String(job.salaryMin) : "",
      salaryMax: job.salaryMax ? String(job.salaryMax) : "",
      expiresAt: toDateInput(job.expiresAt),
    });
    setPostError("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPosting(true);
    setPostError("");

    const payload = {
      ...form,
      skills: form.skills.split(",").map((s) => s.trim()).filter(Boolean),
      requirements: form.requirements.split("\n").map((s) => s.trim()).filter(Boolean),
      salaryMin: Number(form.salaryMin) || 0,
      salaryMax: Number(form.salaryMax) || 0,
      expiresAt: form.expiresAt || null,
    };

    try {
      if (editingJob) {
        const { data } = await api.put(`/jobs/${editingJob._id}`, payload);
        if (selectedJob?._id === data._id) setSelectedJob(data);
      } else {
        await api.post("/jobs", { ...payload, companyName: user.companyName });
      }
      closeForm();
      loadJobs();
    } catch (err) {
      setPostError(
        err.response?.data?.message ||
          (editingJob ? "Could not save changes. Try again." : "Could not publish the job. Try again.")
      );
    } finally {
      setPosting(false);
    }
  };

  /* ---------- job actions ---------- */

  const toggleJobStatus = async (job) => {
    const newStatus = job.status === "open" ? "closed" : "open";
    try {
      await api.put(`/jobs/${job._id}`, { status: newStatus });
      loadJobs();
    } catch (err) {
      alert(err.response?.data?.message || "Could not update the job status.");
      if (newStatus === "open") startEdit(job);
    }
  };

  const deleteJob = async (job) => {
    if (!confirm(`Delete "${job.title}"? This also removes its applications.`)) return;
    await api.delete(`/jobs/${job._id}`);
    loadJobs();
    if (editingJob?._id === job._id) closeForm();
    if (selectedJob?._id === job._id) {
      setSelectedJob(null);
      setApplicants([]);
    }
  };

  const viewApplicants = async (job) => {
    setSelectedJob(job);
    setApplicantsLoading(true);
    setSelectedIds([]);
    setStatusFilter("");
    try {
      const { data } = await api.get(`/applications/job/${job._id}`);
      setApplicants(data);
    } finally {
      setApplicantsLoading(false);
    }
  };

  const viewAnalytics = async (job) => {
    setAnalyticsJob(job);
    setAnalytics(null);
    setAnalyticsLoading(true);
    try {
      const { data } = await api.get(`/jobs/${job._id}/analytics`);
      setAnalytics(data);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const updateStatus = async (appId, status) => {
    await api.put(`/applications/${appId}/status`, { status });
    setApplicants((prev) => prev.map((a) => (a._id === appId ? { ...a, status } : a)));
  };

  const toggleSelect = (appId) => {
    setSelectedIds((prev) => (prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]));
  };

  const toggleSelectAll = (visibleIds) => {
    const allSelected = visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : visibleIds);
  };

  const bulkUpdateStatus = async (status) => {
    if (selectedIds.length === 0) return;
    setBulkUpdating(true);
    try {
      await Promise.all(selectedIds.map((id) => api.put(`/applications/${id}/status`, { status })));
      setApplicants((prev) => prev.map((a) => (selectedIds.includes(a._id) ? { ...a, status } : a)));
      setSelectedIds([]);
    } finally {
      setBulkUpdating(false);
    }
  };

  const visibleApplicants = useMemo(() => {
    let result = [...applicants];
    if (statusFilter) result = result.filter((a) => a.status === statusFilter);
    if (sortBy === "newest") result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    else if (sortBy === "oldest") result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sortBy === "experience")
      result.sort((a, b) => (b.applicant?.experienceYears || 0) - (a.applicant?.experienceYears || 0));
    return result;
  }, [applicants, statusFilter, sortBy]);

  const applicantCounts = useMemo(() => {
    const c = { applied: 0, reviewed: 0, shortlisted: 0, rejected: 0, hired: 0 };
    applicants.forEach((a) => { if (c[a.status] !== undefined) c[a.status] += 1; });
    return c;
  }, [applicants]);

  const resumeHref = (url) => (url.startsWith("http") ? url : `${API_ORIGIN}${url}`);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-midnight-950 bg-star-field p-8 mb-8">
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
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-gold-400 text-midnight-950 font-display text-2xl flex items-center justify-center shrink-0">
              {(user?.companyName || "C")[0].toUpperCase()}
            </div>
            <div>
              <p className="text-gold-400 text-xs font-semibold tracking-[0.2em] uppercase">
                {getGreeting()}, {user?.name?.split(" ")[0]}
              </p>
              <h1 className="font-display text-3xl text-mist-100 mt-1">
                {user?.companyName}
                {user?.isEmployerVerified && (
                  <span className="ml-3 align-middle text-xs font-semibold px-2.5 py-1 rounded-full bg-gold-400 text-midnight-950">
                    ✓ Verified
                  </span>
                )}
              </h1>
              <p className="text-mist-400 text-sm mt-1">Hire great people. Everything you need in one place.</p>
            </div>
          </div>
          <button
            onClick={() => (showForm ? closeForm() : openNewForm())}
            className="px-6 py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 focus-ring transition-colors self-start md:self-auto"
          >
            {showForm ? "Close form" : "+ Post a new job"}
          </button>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatTile icon="💼" label="Open roles" value={stats.openJobs} accent="bg-green-100" />
        <StatTile icon="👥" label="Total applicants" value={stats.totalApplicants} accent="bg-gold-400/20" />
        <StatTile icon="👁️" label="Unique views" value={stats.totalViews} accent="bg-blue-100" />
        <StatTile icon="📁" label="All postings" value={jobs.length} accent="bg-mist-100" />
      </section>

      {/* Insights */}
      {jobs.length > 0 && (
        <section className="grid md:grid-cols-2 gap-4 mb-8">
          <div className="rounded-2xl bg-midnight-950 p-5 flex items-start gap-4">
            <div className="text-2xl">🏆</div>
            <div className="min-w-0">
              <p className="text-gold-400 text-xs font-semibold tracking-[0.15em] uppercase">Top performing role</p>
              {stats.topJob && (stats.topJob.applicationsCount || 0) > 0 ? (
                <>
                  <p className="font-display text-lg text-mist-100 mt-1 truncate">{stats.topJob.title}</p>
                  <p className="text-sm text-mist-400">
                    {stats.topJob.applicationsCount} applicants · {stats.topJob.views || 0} views
                  </p>
                </>
              ) : (
                <p className="text-sm text-mist-400 mt-1">No applicants yet. Share your listings to get started.</p>
              )}
            </div>
          </div>
          <div className="rounded-2xl bg-white border border-mist-200 p-5 flex items-start gap-4">
            <div className="text-2xl">⏳</div>
            <div>
              <p className="text-gold-600 text-xs font-semibold tracking-[0.15em] uppercase">Needs attention</p>
              {stats.expiringSoon > 0 ? (
                <p className="text-sm text-midnight-950 mt-1">
                  <span className="font-display text-lg">{stats.expiringSoon}</span> open role
                  {stats.expiringSoon !== 1 && "s"} closing within 7 days.
                </p>
              ) : (
                <p className="text-sm text-mist-400 mt-1">Nothing is expiring soon. You're all caught up.</p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Post / edit job form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-mist-200 p-7 mb-8 shadow-sm space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl text-midnight-950">
                {editingJob ? "Edit job" : "Post a new job"}
              </h2>
              <p className="text-sm text-mist-400">
                {editingJob
                  ? "Changes go live right away for job seekers. Views and applicants are kept."
                  : "Clear titles and honest salary ranges attract better candidates."}
              </p>
            </div>
            {editingJob && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-gold-400/20 text-gold-600 shrink-0">
                ✎ Editing
              </span>
            )}
          </div>

          {postError && (
            <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2">{postError}</div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-midnight-950">Job title</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Senior Frontend Developer" className={inputClass} />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-midnight-950">Description</label>
              <textarea required rows={4} value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Location</label>
              <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Job type</label>
              <select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })} className={inputClass}>
                {["Full-time", "Part-time", "Contract", "Internship", "Remote"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Experience level</label>
              <select value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })} className={inputClass}>
                {["Entry", "Mid", "Senior", "Lead"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Application deadline (optional)</label>
              <input type="date" value={form.expiresAt}
                min={editingJob ? undefined : new Date().toISOString().split("T")[0]}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Min salary (₹/yr)</label>
              <input type="number" value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-medium text-midnight-950">Max salary (₹/yr)</label>
              <input type="number" value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                className={inputClass} />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-midnight-950">Skills (comma separated)</label>
              <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })}
                placeholder="React, Node.js, MongoDB" className={inputClass} />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-medium text-midnight-950">Requirements (one per line)</label>
              <textarea rows={3} value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })} className={inputClass} />
            </div>
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={posting}
              className="px-7 py-3 rounded-full bg-midnight-950 text-gold-400 font-semibold hover:bg-midnight-900 disabled:opacity-60 focus-ring transition-colors">
              {posting
                ? (editingJob ? "Saving…" : "Publishing…")
                : (editingJob ? "Save changes" : "Publish job")}
            </button>
            <button type="button" onClick={closeForm}
              className="px-6 py-3 rounded-full text-mist-400 hover:text-midnight-950 focus-ring">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-5 gap-8">
        {/* Jobs column */}
        <div className="lg:col-span-2">
          <h2 className="font-display text-xl text-midnight-950 mb-4">Your postings</h2>
          {loading ? (
            <p className="text-mist-400">Loading…</p>
          ) : jobs.length === 0 ? (
            <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-mist-200">
              <p className="text-4xl mb-3">📝</p>
              <p className="font-display text-lg text-midnight-950 mb-1">No jobs posted yet</p>
              <p className="text-sm text-mist-400 mb-5">Post your first role and start receiving applications.</p>
              <button onClick={openNewForm}
                className="px-5 py-2.5 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors">
                + Post a job
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {jobs.map((job) => {
                const d = daysLeft(job.expiresAt);
                const isSelected = selectedJob?._id === job._id;
                const isEditing = editingJob?._id === job._id;
                return (
                  <div key={job._id}
                    className={`bg-white rounded-2xl border p-5 transition-all ${
                      isEditing ? "border-gold-400 ring-2 ring-gold-400/30"
                        : isSelected ? "border-gold-400 shadow-md"
                        : "border-mist-200 hover:border-gold-400"
                    }`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-display text-lg text-midnight-950 truncate">{job.title}</p>
                        <p className="text-xs text-mist-400 mt-0.5">
                          {job.location} · {job.jobType} · {job.experienceLevel}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize shrink-0 ${
                        job.status === "open" ? "bg-green-100 text-green-700"
                          : job.status === "flagged" ? "bg-gold-400/20 text-gold-600"
                          : "bg-red-100 text-red-700"
                      }`}>
                        {job.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-4">
                      <div className="bg-mist-100 rounded-xl py-2 text-center">
                        <p className="font-display text-lg text-midnight-950 leading-none">{job.applicationsCount || 0}</p>
                        <p className="text-[11px] text-mist-400 mt-1">Applicants</p>
                      </div>
                      <div className="bg-mist-100 rounded-xl py-2 text-center" title="Each person is counted once">
                        <p className="font-display text-lg text-midnight-950 leading-none">{job.views || 0}</p>
                        <p className="text-[11px] text-mist-400 mt-1">Unique views</p>
                      </div>
                      <div className="bg-mist-100 rounded-xl py-2 text-center">
                        <p className={`font-display text-lg leading-none ${
                          d !== null && d <= 7 && d >= 0 ? "text-gold-600" : "text-midnight-950"
                        }`}>
                          {d === null ? "∞" : d < 0 ? "0" : d}
                        </p>
                        <p className="text-[11px] text-mist-400 mt-1">Days left</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 mt-4">
                      <button onClick={() => viewApplicants(job)}
                        className="text-xs px-3.5 py-1.5 rounded-full bg-midnight-950 text-gold-400 font-semibold hover:bg-midnight-900 focus-ring transition-colors">
                        Applicants
                      </button>
                      <button onClick={() => startEdit(job)}
                        className="text-xs px-3.5 py-1.5 rounded-full border border-gold-400 text-gold-600 font-semibold hover:bg-gold-400/10 focus-ring transition-colors">
                        ✎ Edit
                      </button>
                      <button onClick={() => viewAnalytics(job)}
                        className="text-xs px-3.5 py-1.5 rounded-full border border-mist-200 text-midnight-700 hover:border-gold-400 focus-ring transition-colors">
                        Analytics
                      </button>
                      {job.status === "flagged" ? (
                        <span title="An admin flagged this job. Contact support to have it reviewed."
                          className="text-xs px-3.5 py-1.5 rounded-full bg-gold-400/20 text-gold-600 font-semibold cursor-help">
                          Under review
                        </span>
                      ) : (
                        <button onClick={() => toggleJobStatus(job)}
                          className="text-xs px-3.5 py-1.5 rounded-full border border-mist-200 text-midnight-700 hover:border-gold-400 focus-ring transition-colors">
                          {job.status === "open" ? "Close" : "Reopen"}
                        </button>
                      )}
                      <button onClick={() => deleteJob(job)}
                        className="text-xs px-3.5 py-1.5 rounded-full text-red-600 hover:bg-red-50 focus-ring transition-colors">
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Applicants column */}
        <div className="lg:col-span-3">
          <h2 className="font-display text-xl text-midnight-950 mb-4">
            {selectedJob ? `Applicants · ${selectedJob.title}` : "Applicants"}
          </h2>

          {!selectedJob ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-mist-200">
              <p className="text-4xl mb-3">👈</p>
              <p className="font-display text-lg text-midnight-950 mb-1">Select a job</p>
              <p className="text-sm text-mist-400">Pick a posting on the left to review its applicants.</p>
            </div>
          ) : applicantsLoading ? (
            <p className="text-mist-400">Loading applicants…</p>
          ) : applicants.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-mist-200">
              <p className="text-4xl mb-3">📭</p>
              <p className="font-display text-lg text-midnight-950 mb-1">No applicants yet</p>
              <p className="text-sm text-mist-400">They'll show up here as soon as someone applies.</p>
            </div>
          ) : (
            <>
              {/* Pipeline chips */}
              <div className="flex flex-wrap gap-2 mb-4">
                <button onClick={() => setStatusFilter("")}
                  className={`text-xs px-3.5 py-1.5 rounded-full border focus-ring transition-colors ${
                    statusFilter === "" ? "border-gold-400 bg-gold-400/20 text-gold-600 font-semibold" : "border-mist-200 text-midnight-700"
                  }`}>
                  All ({applicants.length})
                </button>
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => setStatusFilter(statusFilter === s ? "" : s)}
                    className={`text-xs px-3.5 py-1.5 rounded-full border capitalize flex items-center gap-1.5 focus-ring transition-colors ${
                      statusFilter === s ? "border-gold-400 bg-gold-400/20 text-gold-600 font-semibold" : "border-mist-200 text-midnight-700"
                    }`}>
                    <span className={`w-2 h-2 rounded-full ${dotColors[s]}`} />
                    {s} ({applicantCounts[s]})
                  </button>
                ))}
              </div>

              {/* Toolbar */}
              <div className="flex flex-wrap items-center gap-3 mb-4 bg-white rounded-2xl border border-mist-200 px-4 py-3">
                <label className="flex items-center gap-2 text-xs text-mist-400">
                  <input type="checkbox"
                    checked={visibleApplicants.length > 0 && visibleApplicants.every((a) => selectedIds.includes(a._id))}
                    onChange={() => toggleSelectAll(visibleApplicants.map((a) => a._id))}
                    className="rounded" />
                  Select all
                </label>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                  className="text-xs rounded-lg border border-mist-200 px-3 py-1.5 focus-ring focus:border-gold-400">
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="experience">Most experienced</option>
                </select>

                {selectedIds.length > 0 && (
                  <div className="flex items-center gap-2 ml-auto">
                    <span className="text-xs text-mist-400">{selectedIds.length} selected</span>
                    <button onClick={() => bulkUpdateStatus("shortlisted")} disabled={bulkUpdating}
                      className="text-xs px-3 py-1.5 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 disabled:opacity-60 focus-ring">
                      Shortlist
                    </button>
                    <button onClick={() => bulkUpdateStatus("rejected")} disabled={bulkUpdating}
                      className="text-xs px-3 py-1.5 rounded-full bg-red-100 text-red-700 font-semibold hover:bg-red-200 disabled:opacity-60 focus-ring">
                      Reject
                    </button>
                    <button onClick={() => setSelectedIds([])}
                      className="text-xs text-mist-400 hover:text-midnight-950 focus-ring">
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {visibleApplicants.length === 0 ? (
                <p className="text-mist-400 text-sm text-center py-10">No applicants match this filter.</p>
              ) : (
                <div className="space-y-3">
                  {visibleApplicants.map((app) => (
                    <div key={app._id}
                      className={`bg-white rounded-2xl border p-4 transition-all ${
                        selectedIds.includes(app._id) ? "border-gold-400 bg-gold-400/5" : "border-mist-200"
                      }`}>
                      <div className="flex items-start gap-3">
                        <input type="checkbox" checked={selectedIds.includes(app._id)}
                          onChange={() => toggleSelect(app._id)} className="mt-3 rounded" />
                        <div className="w-11 h-11 rounded-xl bg-midnight-950 text-gold-400 font-display flex items-center justify-center shrink-0">
                          {getInitials(app.applicant?.name)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="font-medium text-midnight-950 truncate">{app.applicant?.name}</p>
                              <p className="text-xs text-mist-400 truncate">{app.applicant?.email}</p>
                            </div>
                            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize shrink-0 ${statusColors[app.status]}`}>
                              {app.status}
                            </span>
                          </div>

                          {app.applicant?.headline && (
                            <p className="text-sm text-midnight-700 mt-2">{app.applicant.headline}</p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 mt-2">
                            {app.applicant?.experienceYears > 0 && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                {app.applicant.experienceYears} yrs exp
                              </span>
                            )}
                            {app.applicant?.location && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-mist-100 text-midnight-700">
                                📍 {app.applicant.location}
                              </span>
                            )}
                            {(app.applicant?.skills || []).slice(0, 4).map((s) => (
                              <span key={s} className="text-[11px] px-2 py-0.5 rounded-full bg-midnight-950 text-gold-400">{s}</span>
                            ))}
                          </div>

                          {app.coverLetter && (
                            <p className="text-xs text-midnight-700 bg-mist-100 rounded-xl px-3 py-2 mt-3 line-clamp-2">
                              “{app.coverLetter}”
                            </p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                            <div className="flex items-center gap-3 text-xs text-mist-400">
                              <span>Applied {formatDate(app.createdAt)}</span>
                              {app.applicant?.resumeUrl && (
                                <a href={resumeHref(app.applicant.resumeUrl)} target="_blank" rel="noreferrer"
                                  className="text-gold-600 underline font-medium">
                                  View resume
                                </a>
                              )}
                            </div>
                            <select value={app.status} onChange={(e) => updateStatus(app._id, e.target.value)}
                              className="text-xs rounded-lg border border-mist-200 px-3 py-1.5 capitalize focus-ring focus:border-gold-400">
                              {STATUSES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Analytics modal */}
      {analyticsJob && (
        <div className="fixed inset-0 bg-midnight-950/60 flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-7 relative">
            <button
              onClick={() => { setAnalyticsJob(null); setAnalytics(null); }}
              className="absolute top-5 right-5 text-mist-400 hover:text-midnight-950 focus-ring rounded"
              aria-label="Close analytics"
            >
              ✕
            </button>
            <h2 className="font-display text-xl text-midnight-950 mb-1 pr-8">{analyticsJob.title}</h2>
            <p className="text-sm text-mist-400 mb-6">Performance over the last 30 days</p>

            {analyticsLoading ? (
              <p className="text-mist-400 text-sm">Loading analytics…</p>
            ) : analytics ? (
              <>
                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className="bg-mist-100 rounded-2xl p-4 text-center">
                    <p className="text-2xl font-display text-midnight-950">{analytics.views}</p>
                    <p className="text-xs text-mist-400 mt-1">Unique views</p>
                  </div>
                  <div className="bg-mist-100 rounded-2xl p-4 text-center">
                    <p className="text-2xl font-display text-midnight-950">{analytics.applicationsCount}</p>
                    <p className="text-xs text-mist-400 mt-1">Applicants</p>
                  </div>
                  <div className="bg-gold-400/20 rounded-2xl p-4 text-center">
                    <p className="text-2xl font-display text-gold-600">{analytics.conversionRate}%</p>
                    <p className="text-xs text-mist-400 mt-1">Conversion</p>
                  </div>
                </div>

                {analytics.applicationsByDay.length === 0 ? (
                  <p className="text-mist-400 text-sm text-center py-8">No applications in the last 30 days yet.</p>
                ) : (
                  <div style={{ width: "100%", height: 220 }}>
                    <ResponsiveContainer>
                      <BarChart data={analytics.applicationsByDay}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E9F5" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#F4C95D" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            ) : (
              <p className="text-mist-400 text-sm">Could not load analytics.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployerDashboard;