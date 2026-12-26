import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Eye, Plus, Printer, Search, Trash2, X } from "lucide-react";
import { api } from "../api";
import SchoolLogo from "./SchoolLogo";
import LetterheadTemplate from "./LetterheadTemplate";

const ALL_CLASSES = ["All", "JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const WINGS = ["All", "Pre-Primary", "Primary", "Middle", "Secondary", "Senior Secondary"];
const BOARDS = ["All", "CBSE", "ICSE", "Cambridge / IGCSE", "Combined Best Topics"];
const TYPES = ["All", "Full Syllabus", "Top Revision PDF", "Formula Sheet", "Sample Paper"];

export default function SyllabusPage({ BrandLogo, user }) {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [wing, setWing] = useState("All");
  const [className, setClassName] = useState("All");
  const [subject, setSubject] = useState("All");
  const [boardReference, setBoardReference] = useState("All");
  const [type, setType] = useState("All");
  const [q, setQ] = useState("");
  const [preview, setPreview] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    className: "10",
    subject: "Mathematics",
    boardReference: "Combined Best Topics",
    type: "Top Revision PDF",
    description: "",
    topicsCovered: "",
    fileUrl: "",
  });

  const canUpload = user?.role === "admin" || user?.role === "teacher";

  const loadSyllabus = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/syllabus/public", {
        params: { wing, className, subject, boardReference, type, q },
      });
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load syllabus resources.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSyllabus();
  }, [wing, className, subject, boardReference, type]);

  useEffect(() => {
    if (!preview) return;
    const onKeyDown = e => {
      if (e.key === "Escape") setPreview(null);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("syllabus-modal-open");
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.classList.remove("syllabus-modal-open");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [preview]);

  const subjects = useMemo(() => {
    const uniq = Array.from(new Set(items.map(i => i.subject).filter(Boolean))).sort();
    return ["All", ...uniq];
  }, [items]);

  const handleSearch = e => {
    e.preventDefault();
    loadSyllabus();
  };

  const handleAdd = async e => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMsg("");
    try {
      await api.post("/syllabus", form);
      setMsg("Syllabus resource published successfully.");
      setShowAdd(false);
      setForm({
        title: "",
        className: "10",
        subject: "Mathematics",
        boardReference: "Combined Best Topics",
        type: "Top Revision PDF",
        description: "",
        topicsCovered: "",
        fileUrl: "",
      });
      await loadSyllabus();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add resource.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async id => {
    if (!window.confirm("Remove this syllabus resource?")) return;
    try {
      await api.delete(`/syllabus/${id}`);
      setMsg("Resource removed.");
      await loadSyllabus();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete resource.");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const LogoComp = BrandLogo || (() => <SchoolLogo size={42} />);

  return (
    <div className="public-shell">
      <header className="public-header no-print">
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
            <Link to="/toppers" className="btn btn-sm btn-ghost">Toppers</Link>
            <Link to="/admission" className="btn btn-sm btn-ghost">Admissions</Link>
            <Link to="/login" className="btn btn-sm btn-primary">Portal Login</Link>
          </nav>
        </div>
      </header>

      <main className="public-main" style={{ maxWidth: 1160, margin: "0 auto", padding: "28px 18px 60px" }}>
        <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}>
            <ArrowLeft size={16} /> Back
          </button>
          {canUpload && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAdd(v => !v)}>
              <Plus size={15} /> {showAdd ? "Close Form" : "Add Syllabus / PDF"}
            </button>
          )}
        </div>

        <section className="card syllabus-hero no-print">
          <div className="toppers-hero-badge">
            <BookOpen size={15} /> Multi-Board Benchmark Library
          </div>
          <h1>Combined Syllabus &amp; Top Revision PDFs</h1>
          <p>
            Curated CBSE, ICSE, and Cambridge / IGCSE benchmark syllabi, formula sheets, sample papers,
            and quick revision guides for Classes 1–12.
          </p>

          <div className="syllabus-wing-chips" role="tablist" aria-label="Academic Wing filter">
            {WINGS.map(w => (
              <button
                key={w}
                type="button"
                className={`syllabus-wing-chip ${wing === w ? "active" : ""}`}
                onClick={() => { setWing(w); setClassName("All"); }}
              >
                {w === "All" ? "All Wings" : w}
              </button>
            ))}
          </div>

          <form className="syllabus-filters" onSubmit={handleSearch}>
            <div className="search-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search title, topic, chapter..."
                value={q}
                onChange={e => setQ(e.target.value)}
              />
            </div>
            <select value={className} onChange={e => setClassName(e.target.value)} aria-label="Class filter">
              {ALL_CLASSES.map(c => (
                <option key={c} value={c}>{c === "All" ? "All Classes" : `Class ${c}`}</option>
              ))}
            </select>
            <select value={subject} onChange={e => setSubject(e.target.value)} aria-label="Subject filter">
              {subjects.map(s => (
                <option key={s} value={s}>{s === "All" ? "All Subjects" : s}</option>
              ))}
            </select>
            <select value={boardReference} onChange={e => setBoardReference(e.target.value)} aria-label="Board filter">
              {BOARDS.map(b => (
                <option key={b} value={b}>{b === "All" ? "All Boards" : b}</option>
              ))}
            </select>
            <select value={type} onChange={e => setType(e.target.value)} aria-label="Type filter">
              {TYPES.map(t => (
                <option key={t} value={t}>{t === "All" ? "All Types" : t}</option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary btn-sm">Apply</button>
          </form>
        </section>

        {msg && <div className="alert success no-print" style={{ marginTop: 14 }}>{msg}</div>}
        {error && <div className="alert error no-print" style={{ marginTop: 14 }}>{error}</div>}

        {showAdd && canUpload && (
          <form className="card no-print" style={{ marginTop: 18, padding: 20 }} onSubmit={handleAdd}>
            <h3 style={{ marginTop: 0 }}>Publish New Syllabus / Revision Resource</h3>
            <div className="grid-2" style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <label>Title
                <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Class 10 Physics Formula Sheet" />
              </label>
              <label>Class
                <select value={form.className} onChange={e => setForm({ ...form, className: e.target.value })}>
                  {ALL_CLASSES.filter(c => c !== "All").map(c => <option key={c} value={c}>Class {c}</option>)}
                </select>
              </label>
              <label>Subject
                <input required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
              </label>
              <label>Board Reference
                <select value={form.boardReference} onChange={e => setForm({ ...form, boardReference: e.target.value })}>
                  {BOARDS.filter(b => b !== "All").map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label>Resource Type
                <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  {TYPES.filter(t => t !== "All").map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </label>
              <label>Optional External PDF URL
                <input value={form.fileUrl} onChange={e => setForm({ ...form, fileUrl: e.target.value })} placeholder="https://..." />
              </label>
            </div>
            <label style={{ display: "block", marginTop: 12 }}>Description
              <textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </label>
            <label style={{ display: "block", marginTop: 12 }}>Topics Covered (comma-separated)
              <input value={form.topicsCovered} onChange={e => setForm({ ...form, topicsCovered: e.target.value })} placeholder="Kinematics, Laws of Motion, Work & Energy" />
            </label>
            <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Publishing..." : "Publish Resource"}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setShowAdd(false)}>Cancel</button>
            </div>
          </form>
        )}

        <div className="syllabus-grid no-print">
          {loading ? (
            <div className="card" style={{ padding: 32, gridColumn: "1 / -1", textAlign: "center" }}>Loading syllabus library...</div>
          ) : items.length === 0 ? (
            <div className="card" style={{ padding: 32, gridColumn: "1 / -1", textAlign: "center" }}>
              <BookOpen size={34} style={{ opacity: 0.45, marginBottom: 8 }} />
              <p>No syllabus resources match your filters.</p>
            </div>
          ) : (
            items.map(item => (
              <article key={item._id} className="card syllabus-card">
                <div className="syllabus-card-top">
                  <span className="pill">{item.className === "JKG" || item.className === "SKG" ? item.className : `Class ${item.className}`}</span>
                  {item.courseCode && <span className="pill pill-accent">{item.courseCode}</span>}
                  {item.wing && <span className="pill">{item.wing}</span>}
                </div>
                <h3>{item.title}</h3>
                <p className="syllabus-desc">{item.description}</p>
                <div className="syllabus-meta">
                  <span><strong>Subject:</strong> {item.subject}</span>
                  <span><strong>Topics:</strong> {(item.topicsCovered || []).length}</span>
                </div>
                <div className="syllabus-actions">
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => setPreview(item)}>
                    <Eye size={14} /> Preview Topics
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setPreview(item); setTimeout(() => window.print(), 180); }}>
                    <Printer size={14} /> Print PDF
                  </button>
                  {canUpload && (user?.role === "admin" || String(item.uploadedBy) === String(user?.id)) && (
                    <button type="button" className="btn btn-sm btn-ghost" title="Delete" onClick={() => handleDelete(item._id)}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        {preview && createPortal(
          <div className="modal-backdrop syllabus-portal-backdrop" role="dialog" aria-modal="true" aria-label={preview.title} onClick={() => setPreview(null)}>
            <div className="modal-card syllabus-preview-modal" onClick={e => e.stopPropagation()}>
              <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
                <span className="pill">{preview.courseCode || preview.boardReference} · {preview.type}</span>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button type="button" className="btn btn-sm btn-primary" onClick={handlePrint}>
                    <Printer size={14} /> Download / Print PDF
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setPreview(null)} aria-label="Close syllabus preview">
                    <X size={16} /> Close
                  </button>
                </div>
              </div>
              <LetterheadTemplate
                docType="Academic Syllabus"
                subject={preview.title}
                refNo={preview.courseCode ? `${preview.courseCode} / AY ${preview.academicYear || "2026-27"}` : `CCA/SYL/${preview.className}/${String(preview._id || "").slice(-4).toUpperCase()}`}
                signatoryName="Dr. Meera Patel"
                signatoryTitle="Principal, Chetwode Crest Academy · Dehradun"
              >
                <div className="syllabus-structured">
                  <div className="syllabus-meta-grid">
                    <div><span>Course Code</span><b>{preview.courseCode || "CCA-GEN"}</b></div>
                    <div><span>Class &amp; Wing</span><b>{preview.className === "JKG" || preview.className === "SKG" ? preview.className : `Class ${preview.className}`}{preview.wing ? ` · ${preview.wing}` : ""}</b></div>
                    <div><span>Academic Year</span><b>{preview.academicYear || "2026-27"}</b></div>
                    <div><span>Board Benchmark</span><b>{preview.boardReference}</b></div>
                    {preview.weeklyPeriods && (
                      <div><span>Weekly Periods (L-T-P)</span><b>[{preview.weeklyPeriods.lecture ?? 4}, {preview.weeklyPeriods.tutorial ?? 1}, {preview.weeklyPeriods.practical ?? 1}]</b></div>
                    )}
                    <div><span>Subject</span><b>{preview.subject}</b></div>
                  </div>
                  {preview.prerequisites && (
                    <p><strong>Prerequisites:</strong> {preview.prerequisites}</p>
                  )}
                  {preview.description && <p>{preview.description}</p>}

                  {Array.isArray(preview.objectives) && preview.objectives.length > 0 && (
                    <>
                      <h4 style={{ margin: "14px 0 6px" }}>Course Objectives</h4>
                      <p style={{ margin: "0 0 8px", textAlign: "justify" }}>
                        {preview.objectives.join(" ")}
                      </p>
                    </>
                  )}

                  {Array.isArray(preview.outcomes) && preview.outcomes.length > 0 && (
                    <>
                      <h4 style={{ margin: "14px 0 6px" }}>Course Outcomes (CO)</h4>
                      <ul style={{ paddingLeft: 20, margin: 0 }}>
                        {preview.outcomes.map((o, i) => (
                          <li key={i}><strong>{o.code}:</strong> {o.statement}</li>
                        ))}
                      </ul>
                    </>
                  )}

                  {Array.isArray(preview.units) && preview.units.length > 0 ? (
                    <>
                      <h4 style={{ margin: "16px 0 6px" }}>Unit-Wise Curriculum Breakdown (Total 100%)</h4>
                      <table className="syllabus-struct-table">
                        <thead>
                          <tr>
                            <th style={{ width: 62 }}>Unit</th>
                            <th>Unit Title &amp; Detailed Sub-topics</th>
                            <th style={{ width: 82 }}>Term</th>
                            <th style={{ width: 92 }}>Weightage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {preview.units.map((u, idx) => (
                            <tr key={idx}>
                              <td><b>Unit {u.unitNo}</b></td>
                              <td>
                                <b>{u.title}</b>
                                <div style={{ marginTop: 4, color: "#334155", fontSize: 11.5 }}>
                                  {(u.subtopics || []).join(" · ")}
                                </div>
                              </td>
                              <td>{u.term}</td>
                              <td><b>{u.weightage}%</b></td>
                            </tr>
                          ))}
                          <tr>
                            <td colSpan={3} style={{ textAlign: "right" }}><b>Total Weightage</b></td>
                            <td><b>{preview.units.reduce((s, u) => s + Number(u.weightage || 0), 0)}%</b></td>
                          </tr>
                        </tbody>
                      </table>
                    </>
                  ) : (
                    <>
                      <h4 style={{ marginTop: 18, marginBottom: 8 }}>Topics &amp; Chapters Covered</h4>
                      <ol style={{ paddingLeft: 20, lineHeight: 1.75 }}>
                        {(preview.topicsCovered || []).map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ol>
                    </>
                  )}

                  {Array.isArray(preview.coMapping) && preview.coMapping.length > 0 && (
                    <>
                      <h4 style={{ margin: "14px 0 6px" }}>Unit-to-CO Mapping Matrix</h4>
                      <table className="syllabus-struct-table">
                        <thead>
                          <tr>
                            <th>Unit</th>
                            <th>CO1</th>
                            <th>CO2</th>
                            <th>CO3</th>
                            <th>CO4</th>
                          </tr>
                        </thead>
                        <tbody>
                          {preview.coMapping.map((row, idx) => (
                            <tr key={idx}>
                              <td><b>{row.unit}</b></td>
                              <td>{row.CO1 ? "✓" : "—"}</td>
                              <td>{row.CO2 ? "✓" : "—"}</td>
                              <td>{row.CO3 ? "✓" : "—"}</td>
                              <td>{row.CO4 ? "✓" : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </>
                  )}

                  {preview.labEnvironment && (
                    <p><strong>Practical / Lab / Activity Environment:</strong> {preview.labEnvironment}</p>
                  )}

                  {(preview.textbooks?.length > 0 || preview.references?.length > 0) && (
                    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", marginTop: 12 }}>
                      {preview.textbooks?.length > 0 && (
                        <div>
                          <h4 style={{ margin: "0 0 6px" }}>Prescribed Textbooks</h4>
                          <ul style={{ paddingLeft: 18, margin: 0 }}>
                            {preview.textbooks.map((b, i) => <li key={i}>{b}</li>)}
                          </ul>
                        </div>
                      )}
                      {preview.references?.length > 0 && (
                        <div>
                          <h4 style={{ margin: "0 0 6px" }}>Reference Books</h4>
                          <ul style={{ paddingLeft: 18, margin: 0 }}>
                            {preview.references.map((b, i) => <li key={i}>{b}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {preview.fileUrl && (
                    <p className="no-print" style={{ marginTop: 16 }}>
                      <a href={preview.fileUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                        Open Attached PDF
                      </a>
                    </p>
                  )}
                </div>
              </LetterheadTemplate>
            </div>
          </div>,
          document.body,
        )}
      </main>
    </div>
  );
}
