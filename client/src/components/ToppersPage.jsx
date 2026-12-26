import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Award, Medal, RefreshCw, Sparkles, Trophy } from "lucide-react";
import { api } from "../api";
import SchoolLogo from "./SchoolLogo";

const FILTER_TABS = [
  { key: "All", label: "All Achievers" },
  { key: "Boards", label: "Class 10/12 Boards" },
  { key: "Competitive", label: "IIT-JEE & NEET" },
  { key: "School", label: "School Toppers" },
  { key: "Scholarship", label: "Olympiad & Scholars" },
];

export default function ToppersPage({ BrandLogo, user }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("All");
  const [year, setYear] = useState("All");
  const [syncing, setSyncing] = useState(false);
  const [msg, setMsg] = useState("");

  const loadToppers = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/toppers/public");
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load toppers list.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadToppers();
  }, []);

  const years = useMemo(() => {
    const uniq = Array.from(new Set(items.map(i => i.year).filter(Boolean)));
    return ["All", ...uniq.sort((a, b) => String(b).localeCompare(String(a)))];
  }, [items]);

  const filtered = useMemo(() => {
    return items.filter(item => {
      if (year !== "All" && item.year !== year) return false;
      if (tab === "Boards") return item.category === "Board Topper Class 10" || item.category === "Board Topper Class 12";
      if (tab === "Competitive") return item.category === "IIT-JEE" || item.category === "NEET";
      if (tab === "School") return item.category === "School Academic Topper";
      if (tab === "Scholarship") return item.category === "Olympiad" || item.category === "Scholarship Achiever";
      return true;
    });
  }, [items, tab, year]);

  const podium = filtered.slice(0, 3);
  const rest = filtered.slice(3);

  const handleSync = async () => {
    setSyncing(true);
    setMsg("");
    setError("");
    try {
      const { data } = await api.post("/toppers/sync-from-results");
      setMsg(data.message || "Toppers synced from published results.");
      await loadToppers();
    } catch (err) {
      setError(err.response?.data?.message || "Sync failed.");
    } finally {
      setSyncing(false);
    }
  };

  const LogoComp = BrandLogo || (() => <SchoolLogo size={42} />);

  return (
    <div className="public-shell">
      <header className="public-header">
        <div className="public-header-inner">
          <Link to="/" className="public-brand" style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: 10 }}>
            <img src="/logo-horizontal.png" alt="Chetwode Crest Academy" className="nav-h-logo" />
            <div>
              <strong style={{ display: "block", fontSize: 15, lineHeight: 1.15, color: "#0f2140" }}>Chetwode Crest Academy</strong>
              <small style={{ color: "#7f1d1d", fontWeight: 700, fontSize: 10 }}>Vidya · Anushasan · Seva</small>
            </div>
          </Link>
          <nav className="public-nav" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <Link to="/" className="btn btn-sm btn-ghost">Home</Link>
            <Link to="/syllabus" className="btn btn-sm btn-ghost">Syllabus</Link>
            <Link to="/admission" className="btn btn-sm btn-ghost">Admissions</Link>
            <Link to="/login" className="btn btn-sm btn-primary">Portal Login</Link>
          </nav>
        </div>
      </header>

      <main className="public-main" style={{ maxWidth: 1160, margin: "0 auto", padding: "28px 18px 60px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}>
            <ArrowLeft size={16} /> Back
          </button>
          {user?.role === "admin" && (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSync} disabled={syncing}>
              <RefreshCw size={15} className={syncing ? "spin" : ""} /> {syncing ? "Syncing..." : "Sync from Results"}
            </button>
          )}
        </div>

        <section className="toppers-hero card">
          <div className="toppers-hero-badge">
            <Trophy size={15} /> Hall of Fame · Academic Excellence
          </div>
          <h1>Our Toppers &amp; Achievers</h1>
          <p>
            Celebrating Chetwode Crest Academy Dehradun&apos;s Board Toppers, IIT-JEE &amp; NEET rankers,
            Olympiad medalists, and Merit Scholarship recipients.
          </p>
          <div className="toppers-filters">
            <div className="toppers-tabs">
              {FILTER_TABS.map(t => (
                <button
                  key={t.key}
                  type="button"
                  className={`btn btn-sm ${tab === t.key ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => setTab(t.key)}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <select value={year} onChange={e => setYear(e.target.value)} aria-label="Filter by academic year" className="toppers-year-select">
              {years.map(y => (
                <option key={y} value={y}>{y === "All" ? "All Years" : `AY ${y}`}</option>
              ))}
            </select>
          </div>
        </section>

        {msg && <div className="alert success" style={{ marginTop: 14 }}>{msg}</div>}
        {error && <div className="alert error" style={{ marginTop: 14 }}>{error}</div>}

        {loading ? (
          <div className="card" style={{ padding: 36, textAlign: "center", marginTop: 20 }}>Loading Hall of Fame...</div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ padding: 36, textAlign: "center", marginTop: 20 }}>
            <Award size={36} style={{ opacity: 0.45, marginBottom: 8 }} />
            <p>No toppers found for this filter yet.</p>
          </div>
        ) : (
          <>
            {podium.length > 0 && (
              <section className="toppers-podium" aria-label="Top three achievers">
                {podium.map((t, idx) => (
                  <article key={t._id} className={`podium-card podium-rank-${idx + 1}`}>
                    <div className="podium-medal">
                      {idx === 0 ? <Trophy size={22} /> : idx === 1 ? <Medal size={20} /> : <Sparkles size={20} />}
                      <span>{idx === 0 ? "#1" : idx === 1 ? "#2" : "#3"}</span>
                    </div>
                    <div className="podium-avatar">
                      {t.photoUrl ? (
                        <img src={t.photoUrl} alt={t.name} />
                      ) : (
                        <span>{(t.name || "S").slice(0, 1).toUpperCase()}</span>
                      )}
                    </div>
                    <h3>{t.name}</h3>
                    <div className="podium-meta">
                      <span className="pill">{t.category}</span>
                      <span className="pill">Class {t.className} · {t.year}</span>
                    </div>
                    <div className="podium-score">{t.percentage}%</div>
                    {t.rank && <div className="podium-rank-label">{t.rank}</div>}
                    <p className="podium-note">{t.achievementNote}</p>
                  </article>
                ))}
              </section>
            )}

            {rest.length > 0 && (
              <section className="card" style={{ marginTop: 22, padding: 20 }}>
                <h2 style={{ marginTop: 0, marginBottom: 14, fontSize: 18 }}>More Distinguished Achievers</h2>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Student</th>
                        <th>Category</th>
                        <th>Class</th>
                        <th>Year</th>
                        <th>Score</th>
                        <th>Rank / Highlight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rest.map((t, idx) => (
                        <tr key={t._id}>
                          <td>{idx + 4}</td>
                          <td>
                            <strong>{t.name}</strong>
                            {t.achievementNote && <div style={{ fontSize: 12, opacity: 0.72 }}>{t.achievementNote}</div>}
                          </td>
                          <td><span className="pill">{t.category}</span></td>
                          <td>Class {t.className}</td>
                          <td>{t.year}</td>
                          <td><strong>{t.percentage}%</strong></td>
                          <td>{t.rank || "Distinction"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
