import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import JobCard from "../components/JobCard";

const Jobs = () => {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [filters, setFilters] = useState({
    search: searchParams.get("search") || "",
    location: "",
    jobType: "",
    experienceLevel: "",
    sort: "newest",
  });

  const fetchJobs = async (targetPage = 1) => {
    setLoading(true);
    try {
      const params = { ...filters, page: targetPage, limit: 9 };
      Object.keys(params).forEach((k) => !params[k] && delete params[k]);
      const { data } = await api.get("/jobs", { params });
      setJobs(data.jobs);
      setPages(data.pages);
      setPage(data.page);
    } catch (err) {
      // silently fail, empty state will show
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchJobs(1);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <h1 className="font-display text-3xl text-midnight-950 mb-2">Browse open roles</h1>
      <p className="text-mist-400 mb-8">Search by title, skill, location, or role type.</p>

      <form onSubmit={handleSearch} className="grid md:grid-cols-4 gap-3 mb-10 bg-white p-4 rounded-2xl border border-mist-200">
        <input
          placeholder="Title or skill…" value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          className="rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400 md:col-span-2"
        />
        <input
          placeholder="Location" value={filters.location}
          onChange={(e) => setFilters({ ...filters, location: e.target.value })}
          className="rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
        />
        <select
          value={filters.jobType} onChange={(e) => setFilters({ ...filters, jobType: e.target.value })}
          className="rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
        >
          <option value="">Any job type</option>
          <option>Full-time</option>
          <option>Part-time</option>
          <option>Contract</option>
          <option>Internship</option>
          <option>Remote</option>
        </select>
        {pages > 1 && (
            <div className="flex justify-center gap-2 mt-10">
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => fetchJobs(p)}
                  className={`w-9 h-9 rounded-full text-sm font-medium focus-ring ${
                    p === page ? "bg-midnight-950 text-gold-400" : "bg-white border border-mist-200 text-midnight-700"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        <select
          value={filters.sort} onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
          className="rounded-lg border border-mist-200 px-4 py-2.5 focus-ring focus:border-gold-400"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="salary_high">Salary: high to low</option>
          <option value="salary_low">Salary: low to high</option>
        </select>
        <button
          type="submit"
          className="rounded-lg bg-midnight-950 text-gold-400 font-semibold py-2.5 hover:bg-midnight-900 transition-colors focus-ring"
        >
          Search
        </button>
      </form>

      {loading ? (
        <p className="text-mist-400">Loading roles…</p>
      ) : jobs.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-midnight-950 font-display text-xl mb-2">No roles match yet</p>
          <p className="text-mist-400">Try widening your search or check back soon.</p>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-3 gap-6">
            {jobs.map((job) => (
              <JobCard key={job._id} job={job} />
            ))}
          </div>

          {pages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-10">
              <button
                onClick={() => fetchJobs(page - 1)}
                disabled={page === 1}
                className="px-4 h-9 rounded-full text-sm font-medium bg-white border border-mist-200 text-midnight-700 disabled:opacity-40 focus-ring"
              >
                Prev
              </button>
              {Array.from({ length: pages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 1)
                .map((p, idx, arr) => (
                  <span key={p} className="flex items-center gap-2">
                    {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-mist-400">…</span>}
                    <button
                      onClick={() => fetchJobs(p)}
                      className={`w-9 h-9 rounded-full text-sm font-medium focus-ring ${
                        p === page ? "bg-midnight-950 text-gold-400" : "bg-white border border-mist-200 text-midnight-700"
                      }`}
                    >
                      {p}
                    </button>
                  </span>
                ))}
              <button
                onClick={() => fetchJobs(page + 1)}
                disabled={page === pages}
                className="px-4 h-9 rounded-full text-sm font-medium bg-white border border-mist-200 text-midnight-700 disabled:opacity-40 focus-ring"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Jobs;
