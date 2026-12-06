import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../api/axios";

const Home = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get("/jobs?limit=1")
      .then(({ data }) => setStats({ jobs: data.total }))
      .catch(() => {});
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-midnight-950 bg-star-field">
        <div className="max-w-6xl mx-auto px-6 pt-24 pb-28 relative">
          {/* constellation dots */}
          <svg className="absolute right-0 top-10 w-72 h-72 opacity-70 hidden lg:block" viewBox="0 0 300 300">
            <g stroke="#F4C95D" strokeOpacity="0.35">
              <line x1="30" y1="40" x2="110" y2="90" />
              <line x1="110" y1="90" x2="90" y2="180" />
              <line x1="110" y1="90" x2="200" y2="70" />
              <line x1="200" y1="70" x2="250" y2="150" />
              <line x1="90" y1="180" x2="180" y2="220" />
            </g>
            <g fill="#F4C95D">
              <circle cx="30" cy="40" r="3" />
              <circle cx="110" cy="90" r="4" />
              <circle cx="90" cy="180" r="3" />
              <circle cx="200" cy="70" r="3" />
              <circle cx="250" cy="150" r="4" />
              <circle cx="180" cy="220" r="3" />
            </g>
          </svg>

          <p className="text-gold-400 text-sm font-semibold tracking-[0.2em] uppercase mb-4">
            A career portal, plotted like a map of stars
          </p>
          <h1 className="font-display text-5xl md:text-6xl text-mist-100 leading-[1.05] max-w-3xl">
            Find work worth <span className="italic text-gold-400">waking up for.</span>
          </h1>
          <p className="text-mist-400 text-lg mt-6 max-w-xl">
            Dream Job connects job seekers with employers who are actually hiring —
            no noise, no dead listings, just a clear line from where you are to where you want to be.
          </p>

          <div className="flex flex-wrap gap-4 mt-10">
            <Link
              to="/jobs"
              className="px-6 py-3 rounded-full bg-gold-400 text-midnight-950 font-semibold hover:bg-gold-500 transition-colors focus-ring"
            >
              Browse open roles
            </Link>
            <Link
              to="/register"
              className="px-6 py-3 rounded-full border border-midnight-700 text-mist-100 hover:border-gold-400 hover:text-gold-400 transition-colors focus-ring"
            >
              Post a job as employer
            </Link>
          </div>

          {stats?.jobs !== undefined && (
            <p className="text-mist-400 text-sm mt-8">
              <span className="text-gold-400 font-semibold">{stats.jobs}</span> open roles live on Dream Job right now
            </p>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="font-display text-3xl text-midnight-950 mb-2">Three roles, one clear path</h2>
        <p className="text-mist-400 mb-12">Everyone on Dream Job has a single, well-lit job to do.</p>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="p-8 rounded-2xl bg-mist-100 border border-mist-200">
            <span className="text-gold-600 text-2xl">✦</span>
            <h3 className="font-display text-xl mt-4 mb-2">Job seekers</h3>
            <p className="text-midnight-700 text-sm leading-relaxed">
              Build a profile, search roles by skill and location, and apply in a click.
              Track every application's status in one place.
            </p>
          </div>
          <div className="p-8 rounded-2xl bg-mist-100 border border-mist-200">
            <span className="text-gold-600 text-2xl">✦</span>
            <h3 className="font-display text-xl mt-4 mb-2">Employers</h3>
            <p className="text-midnight-700 text-sm leading-relaxed">
              Post roles, review applicants side by side, and move candidates through
              your pipeline from applied to hired.
            </p>
          </div>
          <div className="p-8 rounded-2xl bg-mist-100 border border-mist-200">
            <span className="text-gold-600 text-2xl">✦</span>
            <h3 className="font-display text-xl mt-4 mb-2">Admins</h3>
            <p className="text-midnight-700 text-sm leading-relaxed">
              Keep the portal healthy: moderate listings, manage accounts, and watch
              platform activity from a single dashboard.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
