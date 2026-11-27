import { useCallback, useEffect, useState } from "react";
import { api } from "./api.js";
import CoursePage from "./CoursePage.jsx";
import Dashboard from "./Dashboard.jsx";

export default function App() {
  const [semesters, setSemesters] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [selectedSemesterId, setSelectedSemesterId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async (preferredSemesterId) => {
    const [nextSemesters, nextDashboard] = await Promise.all([
      api("/semesters"),
      api("/dashboard"),
    ]);
    setSemesters(nextSemesters);
    setDashboard(nextDashboard);
    setSelectedSemesterId((current) => {
      const preferred = nextSemesters.find(({ id }) => id === preferredSemesterId);
      const currentSemester = nextSemesters.find(({ id }) => id === current);
      return preferred?.id
        ?? currentSemester?.id
        ?? nextDashboard.activeSemester?.id
        ?? nextSemesters[0]?.id
        ?? "";
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api("/semesters"), api("/dashboard")])
      .then(([nextSemesters, nextDashboard]) => {
        if (cancelled) return;
        setSemesters(nextSemesters);
        setDashboard(nextDashboard);
        setSelectedSemesterId(
          nextDashboard.activeSemester?.id ?? nextSemesters[0]?.id ?? "",
        );
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeSemesterId = dashboard?.activeSemester?.id ?? "";

  return (
    <main className="shell">
      <header className="topbar">
        <button className="brand" type="button" onClick={() => setCourseId("")}>
          <span className="brand-mark">A</span>
          <span>Academic Tracker</span>
        </button>
        <span className="eyebrow">YOUR STUDY SPACE</span>
      </header>
      <div className="public-notice">
        This app has no sign-in. Anyone who discovers its public URL may be able to view or change its data.
      </div>

      {error && (
        <div className="notice notice-error app-error" role="alert">
          {error}
          <button className="text-button" type="button" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
      {loading ? (
        <div className="loading-state">Preparing your study space…</div>
      ) : courseId ? (
        <CoursePage
          key={courseId}
          courseId={courseId}
          onBack={() => {
            setCourseId("");
            refresh().catch((requestError) => setError(requestError.message));
          }}
        />
      ) : (
        <Dashboard
          semesters={semesters}
          activeSemesterId={activeSemesterId}
          selectedSemesterId={selectedSemesterId}
          onSelectSemester={setSelectedSemesterId}
          onRefresh={refresh}
          onOpenCourse={setCourseId}
        />
      )}

      <footer>Built for your own pace.</footer>
    </main>
  );
}
