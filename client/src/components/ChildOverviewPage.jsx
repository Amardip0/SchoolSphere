import React, { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Bus,
  ClipboardCheck,
  GraduationCap,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  UserRoundCheck,
  Wallet,
} from "lucide-react";
import { api, fileUrl } from "../api";

function Avatar({ photoUrl, name, size = 56, className = "" }) {
  const initial = (name || "?").trim().slice(0, 1).toUpperCase();
  if (photoUrl) {
    return (
      <img
        src={fileUrl(photoUrl)}
        alt={name || "Photo"}
        width={size}
        height={size}
        className={`co-avatar-img ${className}`.trim()}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={`co-avatar-fallback ${className}`.trim()}
      style={{ width: size, height: size, fontSize: Math.max(14, Math.round(size * 0.36)) }}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

export default function ChildOverviewPage({ goToKey }) {
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async studentId => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/parent/child-overview", {
        params: studentId ? { studentId } : undefined,
      });
      setData(res.data);
      if (!studentId && res.data?.activeChild?._id) {
        setSelectedId(String(res.data.activeChild._id));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load child performance overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(selectedId || undefined);
  }, [load, selectedId]);

  const child = data?.activeChild;
  const children = data?.children || [];
  const summary = data?.summary || {};
  const attendance = data?.attendanceBreakdown || { present: 0, absent: 0, late: 0, leave: 0, total: 0, pct: 0 };
  const subjectMarks = data?.subjectMarks || [];
  const quizzes = data?.quizzes || [];
  const classTeacher = data?.classTeacher || null;
  const subjectTeachers = data?.subjectTeachers || [];

  const feeTone = summary.feeStatus === "Paid" || summary.feeStatus === "No Fees"
    ? "paid"
    : summary.feeStatus === "Overdue"
      ? "overdue"
      : "pending";

  return (
    <div className="content-wrap">
      <div className="page-heading no-print">
        <div>
          <button type="button" className="back-btn" onClick={() => goToKey("dashboard")}>
            <ArrowLeft size={15} /><span>Back to Dashboard</span>
          </button>
          <div className="eyebrow">PARENT CONNECT · CHILD OVERVIEW</div>
          <h1>Child Performance & Teachers</h1>
          <p>Academic progress, attendance breakdown, weekly quizzes, fee status, bus route, and direct teacher contacts.</p>
        </div>
        <div className="heading-actions">
          {children.length > 1 && (
            <select
              className="inline-select"
              aria-label="Select child"
              value={selectedId}
              onChange={e => setSelectedId(e.target.value)}
            >
              {children.map(c => (
                <option key={c._id} value={c._id}>
                  {c.name} · Class {c.className || "—"}{c.section ? `-${c.section}` : ""}
                </option>
              ))}
            </select>
          )}
          <button type="button" className="outline-btn" onClick={() => load(selectedId)} disabled={loading}>
            <RefreshCw size={15} className={loading ? "spin-icon" : ""} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="notice error" role="alert">{error}</div>}

      {loading && !data ? (
        <div className="loading-box"><div className="spinner" />Loading child overview…</div>
      ) : !child ? (
        <div className="panel empty-state">
          <img src="/images/empty-generic.svg" alt="" className="empty-illustration" aria-hidden="true" />
          <b>No linked student found</b>
          <p>Please contact the school administration to link your child&apos;s account to this parent login.</p>
        </div>
      ) : (
        <>
          {/* 1. Child Summary Card */}
          <section className="panel co-hero-card">
            <div className="co-hero-main">
              <Avatar photoUrl={child.photoUrl} name={child.name} size={76} className="co-hero-avatar" />
              <div className="co-hero-info">
                <div className="co-hero-badges">
                  <span className="role-pill student">Class {child.className || "—"}{child.section ? ` - ${child.section}` : ""}</span>
                  <span className="role-pill teacher">AY {child.academicYear || "2026-27"}</span>
                  {child.bloodGroup && <span className="role-pill parent">Blood: {child.bloodGroup}</span>}
                </div>
                <h2>{child.name}</h2>
                <div className="co-meta-row">
                  <span><b>Roll No:</b> {child.rollNo || "—"}</span>
                  <span><b>Admission No:</b> {child.admissionNo || "—"}</span>
                  {child.dob && <span><b>DOB:</b> {child.dob}</span>}
                  {child.email && <span><b>Email:</b> {child.email}</span>}
                </div>
              </div>
            </div>

            <div className="co-kpi-grid">
              <button type="button" className="co-kpi-box" onClick={() => goToKey("attendance")}>
                <div className="co-kpi-icon violet"><ClipboardCheck size={18} /></div>
                <div>
                  <span>Attendance</span>
                  <strong>{summary.attendancePct ?? 0}%</strong>
                  <small>{attendance.present}P · {attendance.absent}A · {attendance.late}L</small>
                </div>
                <ArrowUpRight size={14} className="co-kpi-arrow" />
              </button>

              <button type="button" className="co-kpi-box" onClick={() => goToKey("marks")}>
                <div className="co-kpi-icon blue"><TrendingUp size={18} /></div>
                <div>
                  <span>Avg Marks</span>
                  <strong>{summary.avgMarksPct ?? 0}%</strong>
                  <small>{subjectMarks.length} subject(s)</small>
                </div>
                <ArrowUpRight size={14} className="co-kpi-arrow" />
              </button>

              <button type="button" className="co-kpi-box" onClick={() => goToKey("fees")}>
                <div className="co-kpi-icon amber"><Wallet size={18} /></div>
                <div>
                  <span>Fee Status</span>
                  <strong><span className={`status-pill ${feeTone}`}>{summary.feeStatus}</span></strong>
                  <small>{summary.pendingAmount > 0 ? `₹${summary.pendingAmount.toLocaleString("en-IN")} due` : "All clear"}</small>
                </div>
                <ArrowUpRight size={14} className="co-kpi-arrow" />
              </button>

              <button type="button" className="co-kpi-box" onClick={() => goToKey("transport")}>
                <div className="co-kpi-icon mint"><Bus size={18} /></div>
                <div>
                  <span>Bus Route</span>
                  <strong>{child.busRoute ? child.busRoute.routeNumber : "Not Assigned"}</strong>
                  <small>{child.busRoute ? `${child.busRoute.busStop || child.busRoute.busNumber}` : "No transport"}</small>
                </div>
                <ArrowUpRight size={14} className="co-kpi-arrow" />
              </button>
            </div>
          </section>

          {/* 2. Performance Snapshot */}
          <div className="co-two-col">
            {/* Subject-wise Marks */}
            <section className="panel co-section-card">
              <div className="panel-heading">
                <div>
                  <h3>Subject-wise Marks Summary</h3>
                  <p>Latest exam score &amp; overall subject average</p>
                </div>
                <button type="button" className="text-btn" onClick={() => goToKey("marks")}>
                  All results <ArrowUpRight size={13} />
                </button>
              </div>
              {subjectMarks.length ? (
                <div className="co-subject-list">
                  {subjectMarks.map(row => (
                    <div className="co-subject-row" key={row.subject}>
                      <div className="co-subject-top">
                        <div>
                          <b>{row.subject}</b>
                          <small>Latest: {row.latestExam} · {row.latestScore}/{row.latestMax} ({row.latestPct}%)</small>
                        </div>
                        <span className={`status-pill ${row.averagePct >= 60 ? "paid" : "pending"}`}>Avg {row.averagePct}%</span>
                      </div>
                      <div className="stat-line"><span style={{ width: `${Math.max(4, Math.min(100, row.averagePct))}%` }} /></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state" style={{ padding: "28px 12px" }}>
                  <img src="/images/empty-marks.svg" alt="" className="empty-illustration" aria-hidden="true" />
                  <b>No published marks yet</b>
                  <p>Subject-wise scores will appear once teachers publish exam results.</p>
                </div>
              )}
            </section>

            {/* Attendance Breakdown + Bus Info */}
            <div className="co-stack">
              <section className="panel co-section-card">
                <div className="panel-heading">
                  <div>
                    <h3>Attendance Breakdown</h3>
                    <p>{attendance.total} recorded day(s)</p>
                  </div>
                  <button type="button" className="text-btn" onClick={() => goToKey("attendance")}>
                    Full register <ArrowUpRight size={13} />
                  </button>
                </div>
                <div className="co-att-grid">
                  <div className="co-att-pill present"><span>Present</span><strong>{attendance.present}</strong></div>
                  <div className="co-att-pill absent"><span>Absent</span><strong>{attendance.absent}</strong></div>
                  <div className="co-att-pill late"><span>Late</span><strong>{attendance.late}</strong></div>
                  <div className="co-att-pill leave"><span>Leave</span><strong>{attendance.leave}</strong></div>
                </div>
              </section>

              <section className="panel co-section-card">
                <div className="panel-heading">
                  <div>
                    <h3>Recent Weekly Quizzes</h3>
                    <p>{summary.quizCompletedCount ?? 0} of {summary.quizTotalCount ?? 0} completed</p>
                  </div>
                  <button type="button" className="text-btn" onClick={() => goToKey("quizzes")}>
                    Open quizzes <ArrowUpRight size={13} />
                  </button>
                </div>
                {quizzes.length ? (
                  <div className="co-quiz-list">
                    {quizzes.slice(0, 6).map(q => (
                      <div className="co-quiz-row" key={q._id}>
                        <div>
                          <b>{q.title}</b>
                          <small>Week {q.weekNumber} · {q.subject}{q.deadline ? ` · Due ${q.deadline}` : ""}</small>
                        </div>
                        {q.attempted ? (
                          <span className="status-pill paid">{q.score}/{q.totalMarks} ({q.grade})</span>
                        ) : (
                          <span className="status-pill pending">Pending</span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state" style={{ padding: "20px 10px" }}>
                    <b>No quizzes published yet</b>
                    <p>Published weekly quizzes for Class {child.className || "—"} will show here.</p>
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* 3. Child's Teachers & Contact Directory */}
          <section className="panel co-section-card" style={{ marginTop: 18 }}>
            <div className="panel-heading">
              <div>
                <h3>Child&apos;s Teachers &amp; Contact Directory</h3>
                <p>Class teacher and subject teachers assigned to Class {child.className || "—"}</p>
              </div>
              <span className="role-pill teacher"><GraduationCap size={13} style={{ marginRight: 4 }} /> { (classTeacher ? 1 : 0) + subjectTeachers.length } Teachers</span>
            </div>

            {classTeacher && (
              <div className="co-class-teacher">
                <div className="co-ct-badge"><UserRoundCheck size={13} /> CLASS TEACHER</div>
                <div className="co-ct-inner">
                  <Avatar photoUrl={classTeacher.photoUrl} name={classTeacher.name} size={64} />
                  <div className="co-ct-info">
                    <h4>{classTeacher.name}</h4>
                    <p>{classTeacher.designation || "Class Teacher"}{classTeacher.qualification ? ` · ${classTeacher.qualification}` : ""}{classTeacher.experienceYears ? ` · ${classTeacher.experienceYears} yrs exp` : ""}</p>
                    <div className="co-subject-tags">
                      {(classTeacher.subjects || []).map(sub => <span key={sub} className="role-pill student">{sub}</span>)}
                    </div>
                  </div>
                  <div className="co-contact-actions">
                    {classTeacher.phone && (
                      <a href={`tel:${classTeacher.phone}`} className="outline-btn">
                        <Phone size={14} /> {classTeacher.phone}
                      </a>
                    )}
                    {classTeacher.email && (
                      <a href={`mailto:${classTeacher.email}`} className="primary-btn">
                        <Mail size={14} /> Email
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}

            {subjectTeachers.length ? (
              <div className="co-teachers-grid">
                {subjectTeachers.map(t => (
                  <div className="co-teacher-card" key={t._id}>
                    <div className="co-teacher-head">
                      <Avatar photoUrl={t.photoUrl} name={t.name} size={46} />
                      <div>
                        <b>{t.name}</b>
                        <small>{t.classSubject || (t.subjects || [])[0] || "Subject Teacher"}</small>
                        {t.qualification && <small className="co-qual">{t.qualification}</small>}
                      </div>
                    </div>
                    <div className="co-teacher-links">
                      {t.phone ? (
                        <a href={`tel:${t.phone}`} className="co-link-pill"><Phone size={12} /> {t.phone}</a>
                      ) : (
                        <span className="co-link-muted"><Phone size={12} /> No phone</span>
                      )}
                      {t.email ? (
                        <a href={`mailto:${t.email}`} className="co-link-pill"><Mail size={12} /> {t.email}</a>
                      ) : (
                        <span className="co-link-muted"><Mail size={12} /> No email</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : !classTeacher ? (
              <div className="empty-state" style={{ padding: "24px 12px" }}>
                <img src="/images/empty-generic.svg" alt="" className="empty-illustration" aria-hidden="true" />
                <b>No teachers assigned yet</b>
                <p>Teachers assigned to Class {child.className || "—"} will appear here.</p>
              </div>
            ) : null}

            {child.busRoute && (
              <div className="co-bus-strip">
                <Bus size={18} />
                <div>
                  <b>School Transport — Route {child.busRoute.routeNumber} ({child.busRoute.busNumber})</b>
                  <small>
                    Stop: {child.busRoute.busStop || "—"} · Driver: {child.busRoute.driverName}
                  </small>
                </div>
                {child.busRoute.driverPhone && (
                  <a href={`tel:${child.busRoute.driverPhone}`} className="outline-btn">
                    <Phone size={13} /> Call Driver
                  </a>
                )}
              </div>
            )}
          </section>

          <div className="bottom-note">
            <div className="note-icon"><ShieldCheck size={18} /></div>
            <div>
              <b>Private family view</b>
              <p>All marks, attendance, fees, bus route, and teacher contacts shown here are strictly isolated to {child.name} (Class {child.className || "—"}).</p>
            </div>
            <span className="secure-pill"><BookOpen size={11} style={{ marginRight: 4, verticalAlign: "middle" }} /> PARENT CONNECT</span>
          </div>
        </>
      )}
    </div>
  );
}
