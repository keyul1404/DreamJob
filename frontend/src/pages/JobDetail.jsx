import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const JobDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  const [message, setMessage] = useState(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportMessage, setReportMessage] = useState(null);

  useEffect(() => {
    api.get(`/jobs/${id}`).then(({ data }) => setJob(data)).finally(() => setLoading(false));
  }, [id]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!user) return navigate("/login");
    setApplying(true);
    setMessage(null);
    try {
      await api.post(`/applications/${id}`, { coverLetter });
      setMessage({ type: "success", text: "Application sent! Track its status from your dashboard." });
      setCoverLetter("");
    } catch (err) {
      setMessage({ type: "error", text: err.response?.data?.message || "Could not submit application." });
    } finally {
      setApplying(false);
    }
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!reportReason) return;
    setReportSubmitting(true);
    setReportMessage(null);
    try {
      await api.post(`/reports/${id}`, { reason: reportReason, details: reportDetails });
      setReportMessage({ type: "success", text: "Report submitted. Thanks for helping keep Dream Job trustworthy." });
      setReportReason("");
      setReportDetails("");
    } catch (err) {
      setReportMessage({ type: "error", text: err.response?.data?.message || "Could not submit report." });
    } finally {
      setReportSubmitting(false);
    }
  };

  if (loading) return <p className="text-mist-400 max-w-3xl mx-auto px-6 py-16">Loading role…</p>;
  if (!job) return <p className="text-mist-400 max-w-3xl mx-auto px-6 py-16">This role could not be found.</p>;

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <Link to="/jobs" className="text-sm text-mist-400 hover:text-midnight-950">← Back to all roles</Link>

      <div className="mt-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-midnight-950">{job.title}</h1>
          <p className="text-midnight-700 mt-1">
            <Link to={`/company/${job.employer?._id}`} className="hover:text-gold-600 hover:underline">
              {job.companyName}
            </Link>
            {job.employer?.isEmployerVerified && (
              <span className="text-gold-600 ml-1" title="Verified employer">✓</span>
            )}
            {" "}· {job.location}
          </p>
        </div>
        <span className="shrink-0 text-xs font-semibold px-3 py-1 rounded-full bg-midnight-950 text-gold-400">
          {job.jobType}
        </span>
      </div>

      <div className="flex flex-wrap gap-4 mt-4 text-sm text-mist-400">
        <span>{job.experienceLevel} level</span>
        {(job.salaryMin || job.salaryMax) && (
          <span>₹{job.salaryMin?.toLocaleString()} – ₹{job.salaryMax?.toLocaleString()}/yr</span>
        )}
        <span className={job.status === "open" ? "text-green-700" : "text-red-600"}>
          {job.status === "open" ? "Accepting applications" : "Closed"}
        </span>
        {job.expiresAt && job.status === "open" && (
          <span>Deadline: {new Date(job.expiresAt).toLocaleDateString()}</span>
        )}
      </div>

      <section className="mt-8">
        <h2 className="font-display text-xl text-midnight-950 mb-2">About this role</h2>
        <p className="text-midnight-700 leading-relaxed whitespace-pre-line">{job.description}</p>
      </section>

      {job.requirements?.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl text-midnight-950 mb-2">What you'll need</h2>
          <ul className="list-disc list-inside text-midnight-700 space-y-1">
            {job.requirements.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
        </section>
      )}

      {job.skills?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-6">
          {job.skills.map((s) => (
            <span key={s} className="text-xs px-2.5 py-1 rounded-full bg-mist-100 text-midnight-700">{s}</span>
          ))}
        </div>
      )}

      <section className="mt-12 p-6 bg-mist-100 rounded-2xl border border-mist-200">
        <h2 className="font-display text-xl text-midnight-950 mb-4">Apply for this role</h2>

        {message && (
          <div className={`mb-4 text-sm rounded-lg px-4 py-2 border ${
            message.type === "success" ? "text-green-800 bg-green-50 border-green-200" : "text-red-700 bg-red-50 border-red-200"
          }`}>
            {message.text}
          </div>
        )}

        {user?.role === "employer" || user?.role === "admin" ? (
          <p className="text-mist-400 text-sm">Only job seeker accounts can apply to roles.</p>
        ) : job.status !== "open" ? (
          <p className="text-mist-400 text-sm">This role is no longer accepting applications.</p>
        ) : (
          <form onSubmit={handleApply} className="space-y-4">
            <textarea
              placeholder="Optional: a short note on why you're a fit…"
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              rows={4}
              className="w-full rounded-lg border border-mist-200 px-4 py-3 focus-ring focus:border-gold-400 bg-white"
            />
            <button
              type="submit" disabled={applying}
              className="px-6 py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors disabled:opacity-60 focus-ring"
            >
              {applying ? "Submitting…" : user ? "Submit application" : "Log in to apply"}
            </button>
          </form>
        )}
      </section>

      {user?.role === "jobseeker" && (
        <section className="mt-6">
          {!showReportForm ? (
            <button
              onClick={() => setShowReportForm(true)}
              className="text-sm text-mist-400 hover:text-red-600 focus-ring"
            >
              🚩 Report this job listing
            </button>
          ) : (
            <div className="p-6 bg-white rounded-2xl border border-mist-200">
              <h3 className="font-display text-lg text-midnight-950 mb-3">Report this listing</h3>

              {reportMessage && (
                <div className={`mb-4 text-sm rounded-lg px-4 py-2 border ${
                  reportMessage.type === "success" ? "text-green-800 bg-green-50 border-green-200" : "text-red-700 bg-red-50 border-red-200"
                }`}>
                  {reportMessage.text}
                </div>
              )}

              {reportMessage?.type !== "success" && (
                <form onSubmit={handleReport} className="space-y-3">
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    required
                    className="w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
                  >
                    <option value="">Select a reason…</option>
                    <option>Spam or fake listing</option>
                    <option>Misleading information</option>
                    <option>Scam or fraud</option>
                    <option>Already filled/expired</option>
                    <option>Other</option>
                  </select>
                  <textarea
                    placeholder="Optional: add any details…"
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit" disabled={reportSubmitting}
                      className="px-5 py-2 rounded-full bg-red-100 text-red-700 font-semibold hover:bg-red-200 disabled:opacity-60 focus-ring text-sm"
                    >
                      {reportSubmitting ? "Submitting…" : "Submit report"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReportForm(false)}
                      className="px-5 py-2 rounded-full text-mist-400 hover:text-midnight-950 focus-ring text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default JobDetail;