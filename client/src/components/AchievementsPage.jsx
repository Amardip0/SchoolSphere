import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trophy, ArrowLeft, ArrowUpRight } from "lucide-react";
import { api } from "../api";

const CATEGORIES = ["All", "Academic", "Sports", "Cultural", "Olympiad", "Award", "Infrastructure"];
const YEARS = ["All", "2026-27", "2025-26", "2024-25"];

export default function AchievementsPage({ BrandLogo }) {
  const [items, setItems] = useState([]);
  const [category, setCategory] = useState("All");
  const [year, setYear] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get("/achievements/public", { params: { category, year } })
      .then(res => setItems(Array.isArray(res.data) ? res.data : []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [category, year]);

  return (
    <div className="school-site">
      <header className="site-nav">
        <Link to="/" className="brand-lockup brand-link">
          <BrandLogo size={38} />
          <span>SchoolSphere<span className="brand-dot">.</span></span>
        </Link>
        <nav className="site-links">
          <Link to="/">Home</Link>
          <Link to="/faculty">Faculty</Link>
          <Link to="/achievements" style={{ color: "#6958d9" }}>Achievements</Link>
          <Link to="/disclosure">Disclosure</Link>
          <Link to="/notices">Notices</Link>
        </nav>
        <div className="site-nav-actions">
          <Link to="/admission" className="outline-btn">Apply Now</Link>
          <Link to="/login" className="primary-btn">Portal Sign In <ArrowUpRight size={15} /></Link>
        </div>
      </header>

      <section className="notices-hero">
        <div className="site-container">
          <Link to="/" className="back-btn" style={{ color: "#c4b5fd", background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.16)", marginBottom: 18 }}>
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <div className="eyebrow" style={{ color: "#fde68a" }}>HALL OF FAME</div>
          <h1>Achievements & Honors</h1>
          <p>Celebrating our toppers, Olympiad medalists, sports champions, cultural winners, and institutional awards.</p>
        </div>
      </section>

      <main className="site-container notices-main">
        <div className="panel notices-filter-bar">
          <div className="notices-select-group">
            <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Filter by category">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={year} onChange={e => setYear(e.target.value)} aria-label="Filter by year">
              {YEARS.map(y => <option key={y} value={y}>{y === "All" ? "All Years" : y}</option>)}
            </select>
          </div>
          <small style={{ color: "#64748b", fontWeight: 700 }}>{items.length} achievement(s)</small>
        </div>

        {loading ? (
          <div className="loading-box"><div className="spinner" />Loading achievements…</div>
        ) : items.length ? (
          <div className="site-facilities-grid">
            {items.map(item => (
              <article key={item._id} className="site-facility-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <span className="nbc-cat">{item.category}</span>
                  <span className="nbc-aud">{item.year}</span>
                </div>
                <div className="site-card-icon" style={{ background: "#fef3c7", color: "#b45309", marginBottom: 12 }}>
                  <Trophy size={20} />
                </div>
                <h3>{item.title}</h3>
                <p style={{ fontWeight: 700, color: "#4338ca", marginBottom: 6 }}>
                  {item.position} · {item.studentOrTeamName}
                </p>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="panel empty-state"><b>No achievements found</b><p>Try choosing another category or academic year.</p></div>
        )}
      </main>
    </div>
  );
}
