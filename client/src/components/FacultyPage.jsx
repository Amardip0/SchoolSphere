import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, GraduationCap, BookOpen } from "lucide-react";
import { api } from "../api";
import { CLASS_LIST, naturalCompare } from "./TableFilterBar";

const WINGS = [
  ["Pre-Primary", "Pre-Primary (JKG – SKG)"],
  ["Primary", "Primary (Class 1 – 5)"],
  ["Middle School", "Middle School (Class 6 – 8)"],
  ["Secondary", "Secondary (Class 9 – 10)"],
  ["Senior Secondary", "Senior Secondary (Class 11 – 12)"],
];

export default function FacultyPage({ BrandLogo }) {
  const [teachers, setTeachers] = useState([]);
  const [wingFilter, setWingFilter] = useState("All");
  const [classFilter, setClassFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/faculty/public")
      .then(res => setTeachers(Array.isArray(res.data) ? res.data : []))
      .catch(() => setTeachers([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = teachers.filter(t => {
    if (wingFilter !== "All" && t.department !== wingFilter) return false;
    if (classFilter !== "All") {
      const hasClass = (t.assignedClasses || []).some(a => String(a.className) === String(classFilter));
      if (!hasClass) return false;
    }
    return true;
  });

  const grouped = WINGS.map(([wingKey, wingTitle]) => ({
    wingKey,
    wingTitle,
    members: filtered
      .filter(t => t.department === wingKey)
      .sort((a, b) => naturalCompare(a.name, b.name)),
  })).filter(g => g.members.length > 0);

  return (
    <div className="school-site">
      <header className="site-nav">
        <Link to="/" className="brand-lockup brand-link">
          <BrandLogo size={38} />
          <span>SchoolSphere<span className="brand-dot">.</span></span>
        </Link>
        <nav className="site-links">
          <Link to="/">Home</Link>
          <Link to="/faculty" style={{ color: "#6958d9" }}>Faculty</Link>
          <Link to="/notices">Notices</Link>
          <Link to="/admission">Admissions</Link>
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
          <div className="eyebrow" style={{ color: "#f7e7b4" }}>CHETWODE CREST ACADEMY · FACULTY DIRECTORY</div>
          <h1>Our Teaching Faculty</h1>
          <p>Organized wing-wise from Pre-Primary to Senior Secondary. Filter by wing or class to see assigned educators and class teachers.</p>
        </div>
      </section>

      <main className="site-container notices-main">
        <div className="panel notices-filter-bar">
          <div className="notices-select-group">
            <select value={wingFilter} onChange={e => setWingFilter(e.target.value)} aria-label="Filter by wing">
              <option value="All">All Wings / Departments</option>
              {WINGS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </select>
            <select value={classFilter} onChange={e => setClassFilter(e.target.value)} aria-label="Filter by class">
              <option value="All">All Classes</option>
              {CLASS_LIST.map(c => (
                <option key={c} value={c}>{c === "JKG" || c === "SKG" ? c : `Class ${c}`}</option>
              ))}
            </select>
          </div>
          <small style={{ color: "#64748b", fontWeight: 700 }}>{filtered.length} educator(s)</small>
        </div>

        {loading ? (
          <div className="loading-box"><div className="spinner" />Loading faculty directory…</div>
        ) : grouped.length ? (
          grouped.map(group => (
            <section key={group.wingKey} style={{ marginBottom: 34 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, borderBottom: "2px solid #eef0f5", paddingBottom: 8 }}>
                <GraduationCap size={20} style={{ color: "#6958d9" }} />
                <h2 style={{ margin: 0, fontSize: 18 }}>{group.wingTitle}</h2>
                <span className="nbc-aud">{group.members.length} faculty</span>
              </div>
              <div className="site-faculty-grid">
                {group.members.map(t => {
                  const classMatch = classFilter !== "All"
                    ? (t.assignedClasses || []).find(a => String(a.className) === String(classFilter))
                    : null;
                  return (
                    <article key={t._id} className="site-faculty-card">
                      <div className="site-faculty-avatar">{t.name.split(" ").slice(-1)[0][0]}</div>
                      <h3>{t.name}</h3>
                      <span className="site-faculty-role">{t.designation || t.department}</span>
                      <p style={{ fontSize: 11, color: "#475569", marginBottom: 8 }}>{t.qualification} · {t.experienceYears} yrs exp</p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 8 }}>
                        {(t.subjects || []).map(sub => <span key={sub} className="nbc-cat">{sub}</span>)}
                        {(classMatch?.isClassTeacher || (classFilter === "All" && t.classTeacherOf)) && (
                          <span className="nbc-pin">★ CT: Class {classMatch?.className || t.classTeacherOf}</span>
                        )}
                      </div>
                      <p style={{ fontSize: 11 }}>
                        <BookOpen size={11} style={{ verticalAlign: "middle", marginRight: 4 }} />
                        {(t.assignedClasses || []).map(a => `Class ${a.className}`).filter((v, i, arr) => arr.indexOf(v) === i).join(", ")}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          ))
        ) : (
          <div className="panel empty-state"><b>No teachers match this filter</b><p>Try choosing All Wings or All Classes.</p></div>
        )}
      </main>
    </div>
  );
}
