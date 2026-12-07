import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savedJobIds, setSavedJobIds] = useState([]);

  const loadUser = async () => {
    const token = sessionStorage.getItem("dreamjob_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch (err) {
      sessionStorage.removeItem("dreamjob_token");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser();
  }, []);

  // Whenever a job seeker is logged in, load the ids of the jobs they have saved.
  // Every JobCard / JobDetail reads from this one list, so the star is always correct.
  useEffect(() => {
    if (user?.role !== "jobseeker") {
      setSavedJobIds([]);
      return;
    }
    api
      .get("/jobs/saved/mine")
      .then(({ data }) => setSavedJobIds(data.map((j) => j._id)))
      .catch(() => setSavedJobIds([]));
  }, [user?._id, user?.role]);

  // After login/verify, fetch the full profile (headline, skills, verified flag, ...)
  // so dashboards are correct immediately, without needing a page refresh.
  const completeLogin = async (data) => {
    sessionStorage.setItem("dreamjob_token", data.token);
    try {
      const { data: me } = await api.get("/auth/me");
      setUser(me);
    } catch (err) {
      setUser(data);
    }
    return data;
  };

  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    return completeLogin(data);
  };

  // Registration creates an unverified account and sends an OTP; it does NOT log the user in.
  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    return data;
  };

  const verifyOtp = async (email, otp) => {
    const { data } = await api.post("/auth/verify-otp", { email, otp });
    return completeLogin(data);
  };

  const resendOtp = async (email) => {
    const { data } = await api.post("/auth/resend-otp", { email });
    return data;
  };

  const forgotPassword = async (email) => {
    const { data } = await api.post("/auth/forgot-password", { email });
    return data;
  };

  const resetPassword = async (email, otp, newPassword) => {
    const { data } = await api.post("/auth/reset-password", { email, otp, newPassword });
    return data;
  };

  const logout = () => {
    sessionStorage.removeItem("dreamjob_token");
    setUser(null);
    setSavedJobIds([]);
  };

  const refreshUser = async () => {
    const { data } = await api.get("/auth/me");
    setUser(data);
  };

  // Save / unsave a job. Updates the star instantly, then syncs with the server.
  // Returns the new saved state (true = saved).
  const toggleSaved = async (jobId, knownSaved) => {
    const wasSaved = knownSaved !== undefined ? knownSaved : savedJobIds.includes(jobId);

    setSavedJobIds((prev) =>
      wasSaved ? prev.filter((id) => id !== jobId) : prev.includes(jobId) ? prev : [...prev, jobId]
    );

    try {
      if (wasSaved) await api.delete(`/jobs/${jobId}/save`);
      else await api.post(`/jobs/${jobId}/save`);
      return !wasSaved;
    } catch (err) {
      // "Job already saved" from the server just means it IS saved, so keep the star filled
      if (!wasSaved && err.response?.status === 400) return true;
      // Anything else: undo the instant update
      setSavedJobIds((prev) =>
        wasSaved ? (prev.includes(jobId) ? prev : [...prev, jobId]) : prev.filter((id) => id !== jobId)
      );
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user, loading, login, register, logout, refreshUser,
        verifyOtp, resendOtp, forgotPassword, resetPassword,
        savedJobIds, toggleSaved,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);