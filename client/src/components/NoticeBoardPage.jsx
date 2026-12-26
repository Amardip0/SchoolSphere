import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Search, Printer, Download, Pin, ArrowLeft, ArrowUpRight,
  CalendarDays, Megaphone, X, Filter,
} from "lucide-react";
import { api, fileUrl } from "../api";
import LetterheadTemplate, { formatPrintDate } from "./LetterheadTemplate";

const CATEGORIES = ["All", "General", "Academic", "Exam", "Holiday", "Fee Notice", "Event", "Admission"];
const CLASSES = ["All Classes", "JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const YEARS = ["All", "2026-27", "2025-26", "2024-25"];

function isNewNotice(dateValue) {
  if (!dateValue) return false;
  const diff = Date.now() - new Date(dateValue).getTime();
  return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
}

export default function NoticeBoardPage({ BrandLogo }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [className, setClassName] = useState("All Classes");
  const [academicYear, setAcademicYear] = useState("All");
  const [activeNotice, setActiveNotice] = useState(null);

  const loadNotices = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (search.trim()) params.q = search.trim();
      if (category !== "All") params.category = category;
      if (className !== "All Classes") params.className = className;
      if (academicYear !== "All") params.academicYear = academicYear;
      const res = await api.get("/notices/public", { params });
      setNotices(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError("Could not load notices right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotices();
  }, [category, className, academicYear]);

  useEffect(() => {
    if (!id) {
      setActiveNotice(null);
      return;
    }
    api
      .get(`/notices/public/${id}`)
      .then(res => setActiveNotice(res.data))
      .catch(() => setError("Notice not found or no longer public."));
  }, [id]);

  const handleSearchSubmit = e => {
    e.preventDefault();
    loadNotices();
  };

  const openNotice = item => {
    setActiveNotice(item);
    navigate(`/notices/${item._id}`);
  };

  const closeNotice = () => {
    setActiveNotice(null);
    navigate("/notices");
  };

  return (
    <div className="school-site notices-page">
      <header className="site-nav no-print">
        <Link to="/" className="brand-lockup brand-link">
          <BrandLogo size={38} />
          <span>SchoolSphere<span className="brand-dot">.</span></span>
        </Link>
        <nav className="site-links">
          <Link to="/">Home</Link>
          <Link to="/notices" style={{ color: "#6958d9" }}>Notices</Link>
          <Link to="/admission">Admissions</Link>
        </nav>
        <div className="site-nav-actions">
          <Link to="/admission" className="outline-btn">Apply Now</Link>
          <Link to="/login" className="primary-btn">Portal Sign In <ArrowUpRight size={15} /></Link>
        </div>
      </header>

      <section className="notices-hero no-print">
        <div className="site-container">
          <Link to="/" className="back-btn" style={{ color: "#c4b5fd", background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.16)", marginBottom: 18 }}>
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <div className="eyebrow" style={{ color: "#a7f3d0" }}>CHETWODE CREST ACADEMY · OFFICIAL BULLETIN</div>
          <h1>General Notice Board</h1>
          <p>Browse official school circulars, exam schedules, holiday announcements, fee notices, and campus updates — view or print any notice on the official letterhead.</p>
        </div>
      </section>

      <main className="site-container notices-main">
        {!activeNotice && (
          <>
            <form className="panel notices-filter-bar no-print" onSubmit={handleSearchSubmit}>
              <div className="notices-search-wrap">
                <Search size={16} />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search notices by title, keyword or Ref. No.…"
                />
              </div>
              <div className="notices-select-group">
                <select value={category} onChange={e => setCategory(e.target.value)} aria-label="Filter by category">
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={className} onChange={e => setClassName(e.target.value)} aria-label="Filter by class">
                  {CLASSES.map(c => <option key={c} value={c}>{c === "All Classes" ? "All Classes" : `Class ${c}`}</option>)}
                </select>
                <select value={academicYear} onChange={e => setAcademicYear(e.target.value)} aria-label="Filter by academic year">
                  {YEARS.map(y => <option key={y} value={y}>{y === "All" ? "All Years" : y}</option>)}
                </select>
                <button type="submit" className="primary-btn">
                  <Filter size={14} /> Filter
                </button>
              </div>
            </form>

            {error && <div className="notice error no-print">{error}</div>}

            {loading ? (
              <div className="loading-box"><div className="spinner" />Loading official notices…</div>
            ) : notices.length ? (
              <div className="notices-grid no-print">
                {notices.map(item => (
                  <article key={item._id} className={`notice-board-card ${item.pinned ? "pinned" : ""}`}>
                    <div className="nbc-top">
                      <div className="nbc-badges">
                        <span className="nbc-cat">{item.category || "General"}</span>
                        <span className="nbc-aud">{item.className && item.className !== "All Classes" ? `Class ${item.className}` : item.audience === "all" ? "All" : item.audience}</span>
                        {item.pinned && <span className="nbc-pin"><Pin size={11} /> Pinned</span>}
                        {isNewNotice(item.publishedAt || item.createdAt) && <span className="nbc-new">NEW</span>}
                      </div>
                      <span className="nbc-ref">{item.refNo || "SA/NOTICE"}</span>
                    </div>

                    <h3>{item.title}</h3>
                    <p>{item.summary || String(item.message || "").slice(0, 150)}</p>

                    <div className="nbc-meta">
                      <span><CalendarDays size={13} /> {formatPrintDate(item.publishedAt || item.createdAt)}</span>
                      <span>AY {item.academicYear || "2026-27"}</span>
                    </div>

                    <div className="nbc-actions">
                      <button type="button" className="primary-btn" onClick={() => openNotice(item)}>
                        <Printer size={14} /> View / Print on Letterhead
                      </button>
                      {item.attachmentUrl && (
                        <a
                          href={fileUrl(item.attachmentUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="outline-btn"
                        >
                          <Download size={14} /> Attachment
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="panel empty-state no-print" style={{ marginTop: 20 }}>
                <div><Megaphone size={24} /></div>
                <b>No public notices found</b>
                <p>Try adjusting your search or filter options. New official notices will appear here as soon as they are published.</p>
              </div>
            )}
          </>
        )}

        {activeNotice && (
          <div className="notice-letterhead-view">
            <div className="nlv-toolbar no-print">
              <button type="button" className="outline-btn" onClick={closeNotice}>
                <ArrowLeft size={15} /> Back to All Notices
              </button>
              <div className="heading-actions">
                {activeNotice.attachmentUrl && (
                  <a href={fileUrl(activeNotice.attachmentUrl)} target="_blank" rel="noreferrer" className="outline-btn">
                    <Download size={15} /> Download Attachment
                  </a>
                )}
                <button type="button" className="primary-btn" onClick={() => window.print()}>
                  <Printer size={15} /> Print / Save PDF
                </button>
                <button type="button" className="icon-button" onClick={closeNotice} title="Close">
                  <X size={17} />
                </button>
              </div>
            </div>

            <LetterheadTemplate
              refNo={activeNotice.refNo || `SA/${activeNotice.academicYear || "2026-27"}/NOTICE`}
              date={activeNotice.publishedAt || activeNotice.createdAt}
              docType={activeNotice.category || "General Notice"}
              recipient={activeNotice.className && activeNotice.className !== "All Classes" ? `Students & Parents — Class ${activeNotice.className}` : "All Students, Parents & Staff"}
              subject={activeNotice.title}
              body={activeNotice.message}
              signatoryName="Dr. Meera Patel"
              signatoryTitle="Principal, Chetwode Crest Academy"
            />
          </div>
        )}
      </main>

      <footer className="site-footer-bottom no-print" style={{ padding: "28px 16px", borderTop: "1px solid #e7eaf2", marginTop: 48 }}>
        © {new Date().getFullYear()} Chetwode Crest Academy · SchoolSphere ERP · Official Public Notice Board
      </footer>
    </div>
  );
}
