import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import JobCard from "../components/JobCard";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace("/api", "");

const STATUS_STYLES = {
  applied: "bg-mist-200 text-midnight-700",
  reviewed: "bg-blue-100 text-blue-700",
  shortlisted: "bg-gold-400/20 text-gold-600",
  hired: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

const BAR_COLORS = {
  applied: "bg-mist-400",
  reviewed: "bg-blue-400",
  shortlisted: "bg-gold-400",
  hired: "bg-green-500",
  rejected: "bg-red-400",
};

const PIPELINE = ["applied", "reviewed", "shortlisted", "hired"];
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const getInitials = (name = "") =>
  name.split(" ").filter(Boolean).map((n) => n[0]).slice(0, 2).join("").toUpperCase() || "U";

/* Profile photo, or the user's initials if there is no photo (or it fails to load) */
const Avatar = ({ user, className = "", textClass = "text-2xl" }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [user?.avatarUrl]);

  if (user?.avatarUrl && !failed) {
    return (
      <img
        src={`${API_ORIGIN}${user.avatarUrl}`}
        alt={user?.name || "Profile photo"}
        onError={() => setFailed(true)}
        className={`${className} object-cover`}
      />
    );
  }
  return (
    <div className={`${className} bg-gold-400 text-midnight-950 font-display flex items-center justify-center ${textClass}`}>
      {getInitials(user?.name)}
    </div>
  );
};

const ProgressRing = ({ percent, size = 96, stroke = 8 }) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (percent / 100) * c;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title="Profile strength">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#2A3270" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          stroke="#F4C95D" strokeWidth={stroke} fill="none"
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl text-mist-100 leading-none">{percent}%</span>
        <span className="text-[10px] text-mist-400 mt-1">complete</span>
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value, accent }) => (
  <div className="bg-white rounded-2xl border border-mist-200 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3 ${accent}`}>{icon}</div>
    <p className="font-display text-3xl text-midnight-950 leading-none">{value}</p>
    <p className="text-sm text-mist-400 mt-1">{label}</p>
  </div>
);

const ApplicationCard = ({ app }) => {
  const rejected = app.status === "rejected";
  const currentIndex = PIPELINE.indexOf(app.status);

  return (
    <div className="bg-white rounded-2xl border border-mist-200 p-5 hover:border-gold-400 hover:shadow-md transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-midnight-950 text-gold-400 font-display flex items-center justify-center shrink-0">
            {(app.job?.companyName || "?")[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <Link
              to={`/jobs/${app.job?._id}`}
              className="font-display text-lg text-midnight-950 hover:text-gold-600 block truncate"
            >
              {app.job?.title || "Job removed"}
            </Link>
            <p className="text-sm text-mist-400 truncate">
              {app.job?.companyName} · {app.job?.location}
            </p>
          </div>
        </div>
        <span className={`text-xs font-semibold px-3 py-1 rounded-full capitalize shrink-0 ${STATUS_STYLES[app.status]}`}>
          {app.status}
        </span>
      </div>

      {rejected ? (
        <div className="mt-4 text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-4 py-2.5">
          Not selected this time. Keep going, the right role is out there.
        </div>
      ) : (
        <div className="mt-5 flex items-center">
          {PIPELINE.map((step, i) => {
            const done = i <= currentIndex;
            return (
              <div key={step} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                      done ? "bg-gold-400 text-midnight-950" : "bg-mist-200 text-mist-400"
                    }`}
                  >
                    {done ? "✓" : i + 1}
                  </div>
                  <span className={`text-[11px] mt-1.5 capitalize ${done ? "text-midnight-950 font-medium" : "text-mist-400"}`}>
                    {step}
                  </span>
                </div>
                {i < PIPELINE.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-2 mb-5 rounded ${i < currentIndex ? "bg-gold-400" : "bg-mist-200"}`} />
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-mist-400 mt-3">Applied on {formatDate(app.createdAt)}</p>
    </div>
  );
};

const inputClass =
  "mt-1 w-full rounded-xl border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400";

const JobSeekerDashboard = () => {
  const { user, refreshUser } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("applications");
  const [statusFilter, setStatusFilter] = useState("all");

  const [savedJobs, setSavedJobs] = useState([]);
  const [savedLoading, setSavedLoading] = useState(true);

  // Edit-profile pop-up
  const [showEdit, setShowEdit] = useState(false);
  const [profile, setProfile] = useState({ headline: "", skills: "", experienceYears: 0, location: "" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    api.get("/applications/mine")
      .then(({ data }) => setApplications(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get("/jobs/saved/mine")
      .then(({ data }) => setSavedJobs(data))
      .catch(() => {})
      .finally(() => setSavedLoading(false));
  }, []);

  // Close the pop-up with the Escape key, and stop the page behind it from scrolling
  useEffect(() => {
    if (!showEdit) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setShowEdit(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [showEdit]);

  // Hide the "Profile updated" message after a few seconds
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleUnsave = (jobId) => setSavedJobs((prev) => prev.filter((j) => j._id !== jobId));

  // Fill the form from the current profile each time the pop-up opens, so Cancel discards edits
  const openEdit = () => {
    setProfile({
      headline: user?.headline || "",
      skills: (user?.skills || []).join(", "),
      experienceYears: user?.experienceYears || 0,
      location: user?.location || "",
    });
    setSaveError("");
    setUploadError("");
    setAvatarError("");
    setShowEdit(true);
  };

  const closeEdit = () => setShowEdit(false);

  // Used only for the strength ring in the banner
  const percent = useMemo(() => {
    const checks = [
      !!user?.headline,
      (user?.skills || []).length > 0,
      !!user?.resumeUrl,
      !!user?.location,
      !!user?.experienceYears,
      !!user?.avatarUrl,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [user]);

  const counts = useMemo(() => {
    const c = { applied: 0, reviewed: 0, shortlisted: 0, hired: 0, rejected: 0 };
    applications.forEach((a) => { if (c[a.status] !== undefined) c[a.status] += 1; });
    return c;
  }, [applications]);

  const visibleApplications =
    statusFilter === "all" ? applications : applications.filter((a) => a.status === statusFilter);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be chosen again later
    if (!file) return;
    if (!AVATAR_TYPES.includes(file.type)) {
      setAvatarError("Please choose a JPG, PNG or WEBP image");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError("Image must be under 2MB");
      return;
    }
    setAvatarError("");
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("avatar", file);
      await api.post("/upload/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshUser();
    } catch (err) {
      setAvatarError(err.response?.data?.message || "Upload failed. Try again.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAvatarRemove = async () => {
    setAvatarError("");
    setUploadingAvatar(true);
    try {
      await api.delete("/upload/avatar");
      await refreshUser();
    } catch (err) {
      setAvatarError(err.response?.data?.message || "Could not remove the photo.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") {
      setUploadError("Please select a PDF file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File must be under 5MB");
      return;
    }
    setUploadError("");
    setUploadingResume(true);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      await api.post("/upload/resume", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshUser();
    } catch (err) {
      setUploadError(err.response?.data?.message || "Upload failed. Try again.");
    } finally {
      setUploadingResume(false);
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    try {
      await api.put("/auth/me", {
        headline: profile.headline,
        skills: profile.skills.split(",").map((s) => s.trim()).filter(Boolean),
        experienceYears: Number(profile.experienceYears),
        location: profile.location,
      });
      await refreshUser();
      setShowEdit(false);
      setToast("Profile updated");
    } catch (err) {
      setSaveError(err.response?.data?.message || "Could not save your profile. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "applications", label: "My applications", count: applications.length },
    { id: "saved", label: "Saved jobs", count: savedJobs.length },
  ];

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
            <button
              type="button"
              onClick={openEdit}
              aria-label="Edit profile photo"
              className="relative shrink-0 group rounded-2xl focus-ring"
            >
              <div className="w-20 h-20 rounded-2xl overflow-hidden ring-2 ring-gold-400/60">
                <Avatar user={user} className="w-20 h-20" textClass="text-3xl" />
              </div>
              {/* <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-gold-400 text-midnight-950 text-xs flex items-center justify-center border-2 border-midnight-950 group-hover:bg-gold-500 transition-colors">
                📷
              </span> */}
            </button>
            <div>
              <p className="text-gold-400 text-xs font-semibold tracking-[0.2em] uppercase">{getGreeting()}</p>
              <h1 className="font-display text-3xl text-mist-100 mt-1">{user?.name}</h1>
              <p className="text-mist-400 text-sm mt-1">
                {user?.headline || "Add a headline so employers know who you are"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <ProgressRing percent={percent} />
            <div className="flex flex-col gap-2">
              <Link
                to="/jobs"
                className="px-5 py-2.5 rounded-full bg-gold-400 text-midnight-950 text-sm font-semibold hover:bg-gold-500 text-center transition-colors"
              >
                Find new roles
              </Link>
              <button
                type="button"
                onClick={openEdit}
                className="px-5 py-2.5 rounded-full border border-midnight-700 text-mist-100 text-sm hover:border-gold-400 hover:text-gold-400 transition-colors"
              >
                Edit profile
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon="📨" label="Applications sent" value={applications.length} accent="bg-mist-100" />
        <StatCard icon="👀" label="Under review" value={counts.reviewed} accent="bg-blue-100" />
        <StatCard icon="⭐" label="Shortlisted" value={counts.shortlisted + counts.hired} accent="bg-gold-400/20" />
        <StatCard icon="🔖" label="Saved jobs" value={savedJobs.length} accent="bg-green-100" />
      </section>

      {/* Pipeline summary */}
      {applications.length > 0 && (
        <section className="bg-white rounded-2xl border border-mist-200 p-5 mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg text-midnight-950">Your application pipeline</h2>
            <span className="text-xs text-mist-400">{applications.length} total</span>
          </div>
          <div className="flex w-full h-3 rounded-full overflow-hidden bg-mist-100">
            {Object.keys(counts).map((key) =>
              counts[key] > 0 ? (
                <div
                  key={key}
                  className={`${BAR_COLORS[key]} transition-all`}
                  style={{ width: `${(counts[key] / applications.length) * 100}%` }}
                  title={`${key}: ${counts[key]}`}
                />
              ) : null
            )}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3">
            {Object.keys(counts).map((key) => (
              <span key={key} className="flex items-center gap-1.5 text-xs text-midnight-700 capitalize">
                <span className={`w-2.5 h-2.5 rounded-full ${BAR_COLORS[key]}`} />
                {key} ({counts[key]})
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main column */}
        <div className="lg:col-span-2">
          <div className="flex gap-1 mb-6 bg-white rounded-full p-1 border border-mist-200 w-fit">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium focus-ring transition-colors ${
                  tab === t.id ? "bg-midnight-950 text-gold-400" : "text-midnight-700 hover:text-midnight-950"
                }`}
              >
                {t.label}
                <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                  tab === t.id ? "bg-gold-400 text-midnight-950" : "bg-mist-100 text-mist-400"
                }`}>
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          {tab === "applications" && (
            loading ? (
              <p className="text-mist-400">Loading applications…</p>
            ) : applications.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-mist-200">
                <p className="text-4xl mb-3">🚀</p>
                <p className="text-midnight-950 font-display text-xl mb-2">Your journey starts here</p>
                <p className="text-mist-400 mb-6 text-sm">Once you apply to a role, you can track every step right here.</p>
                <Link to="/jobs" className="px-6 py-2.5 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors">
                  Browse open roles
                </Link>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap gap-2 mb-4">
                  {["all", "applied", "reviewed", "shortlisted", "hired", "rejected"].map((s) => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`text-xs px-3.5 py-1.5 rounded-full border capitalize focus-ring transition-colors ${
                        statusFilter === s
                          ? "border-gold-400 bg-gold-400/20 text-gold-600 font-semibold"
                          : "border-mist-200 text-midnight-700 hover:border-gold-400"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {visibleApplications.length === 0 ? (
                  <p className="text-mist-400 text-sm py-8 text-center">No applications with this status.</p>
                ) : (
                  <div className="space-y-4">
                    {visibleApplications.map((app) => (
                      <ApplicationCard key={app._id} app={app} />
                    ))}
                  </div>
                )}
              </>
            )
          )}

          {tab === "saved" && (
            savedLoading ? (
              <p className="text-mist-400">Loading saved jobs…</p>
            ) : savedJobs.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-mist-200">
                <p className="text-4xl mb-3">🔖</p>
                <p className="text-midnight-950 font-display text-xl mb-2">No saved jobs yet</p>
                <p className="text-mist-400 mb-6 text-sm">Tap the star on any listing to keep it here for later.</p>
                <Link to="/jobs" className="px-6 py-2.5 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors">
                  Browse open roles
                </Link>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {savedJobs.map((job) => (
                  <JobCard key={job._id} job={job} isSaved={true} onSaveChange={handleUnsave} />
                ))}
              </div>
            )
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6">
          {(user?.skills || []).length > 0 && (
            <div className="bg-white rounded-2xl border border-mist-200 p-5">
              <h3 className="font-display text-lg text-midnight-950 mb-3">Your skills</h3>
              <div className="flex flex-wrap gap-2">
                {user.skills.map((s) => (
                  <span key={s} className="text-xs px-3 py-1 rounded-full bg-midnight-950 text-gold-400">{s}</span>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl bg-midnight-950 p-5">
            <p className="text-gold-400 text-lg mb-1">✦</p>
            <h3 className="font-display text-lg text-mist-100 mb-2">Quick tip</h3>
            <p className="text-sm text-mist-400 leading-relaxed">
              Tailor your note to each role. Applications with a short, specific cover note get reviewed more often.
            </p>
          </div>
        </aside>
      </div>

      {/* Edit profile pop-up */}
      {showEdit && (
        <div
          className="fixed inset-0 z-50 flex items-start md:items-center justify-center overflow-y-auto bg-midnight-950/70 backdrop-blur-sm p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeEdit();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-title"
            className="relative bg-white rounded-3xl w-full max-w-xl my-8 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 px-7 pt-7">
              <div>
                <h2 id="edit-profile-title" className="font-display text-2xl text-midnight-950">Edit profile</h2>
                <p className="text-sm text-mist-400 mt-1">A complete profile gets noticed faster.</p>
              </div>
              <button
                type="button"
                onClick={closeEdit}
                aria-label="Close"
                className="w-9 h-9 shrink-0 rounded-full text-mist-400 hover:bg-mist-100 hover:text-midnight-950 focus-ring transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleProfileSave} className="px-7 pb-7 pt-6 space-y-5">
              {/* Profile photo */}
              <div className="flex items-center gap-5">
                <div className="w-24 h-24 rounded-3xl overflow-hidden ring-2 ring-gold-400/50 shrink-0">
                  <Avatar user={user} className="w-24 h-24" textClass="text-3xl" />
                </div>
                <div>
                  <p className="text-sm font-medium text-midnight-950">Profile photo</p>
                  <p className="text-xs text-mist-400 mb-3">JPG, PNG or WebP, up to 2MB</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="cursor-pointer text-xs px-4 py-2 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors focus-within:ring-2 focus-within:ring-midnight-950">
                      {uploadingAvatar ? "Working…" : user?.avatarUrl ? "Change photo" : "Upload photo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAvatarChange}
                        disabled={uploadingAvatar}
                        className="sr-only"
                      />
                    </label>
                    {user?.avatarUrl && (
                      <button
                        type="button"
                        onClick={handleAvatarRemove}
                        disabled={uploadingAvatar}
                        className="text-xs px-4 py-2 rounded-full text-red-600 hover:bg-red-50 disabled:opacity-60 focus-ring transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {avatarError && <p className="text-xs text-red-600 mt-2">{avatarError}</p>}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-midnight-950">Headline</label>
                <input
                  value={profile.headline}
                  onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
                  placeholder="e.g. Frontend developer with 3 years experience"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-sm font-medium text-midnight-950">Skills (comma separated)</label>
                <input
                  value={profile.skills}
                  onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                  placeholder="React, Node.js, MongoDB"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-midnight-950">Years of experience</label>
                  <input
                    type="number" min="0" value={profile.experienceYears}
                    onChange={(e) => setProfile({ ...profile, experienceYears: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-midnight-950">Location</label>
                  <input
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-midnight-950">Resume (PDF, max 5MB)</label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleResumeUpload}
                  disabled={uploadingResume}
                  className="mt-1 w-full text-sm text-midnight-700 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gold-400 file:text-midnight-950 hover:file:bg-gold-500 disabled:opacity-60"
                />
                {uploadingResume && <p className="text-xs text-mist-400 mt-2">Uploading…</p>}
                {uploadError && <p className="text-xs text-red-600 mt-2">{uploadError}</p>}
                {user?.resumeUrl && !uploadingResume && (
                  <a
                    href={`${API_ORIGIN}${user.resumeUrl}`}
                    target="_blank" rel="noreferrer"
                    className="text-xs text-gold-600 underline mt-2 inline-block"
                  >
                    View current resume
                  </a>
                )}
              </div>

              {saveError && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2">{saveError}</p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeEdit}
                  className="px-6 py-2.5 rounded-full text-mist-400 hover:text-midnight-950 focus-ring transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-7 py-2.5 rounded-full bg-midnight-950 text-gold-400 font-semibold hover:bg-midnight-900 disabled:opacity-60 focus-ring transition-colors"
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Saved confirmation */}
      {toast && (
        <div
          role="status"
          className="fixed top-20 right-6 z-[60] bg-midnight-950 text-gold-400 text-sm font-semibold px-5 py-3 rounded-full shadow-lg"
        >
          ✓ {toast}
        </div>
      )}
    </div>
  );
};

export default JobSeekerDashboard;