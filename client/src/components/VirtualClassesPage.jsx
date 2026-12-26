import React, { useEffect, useState } from "react";
import { Calendar, Clock, ExternalLink, Plus, Radio, Trash2, Video, X } from "lucide-react";
import { api } from "../api";

const PLATFORMS = ["Google Meet", "Zoom", "Jitsi Meet", "Other"];
const STATUSES = ["Scheduled", "Live Now", "Completed", "Cancelled"];

const statusClass = status => {
  if (status === "Live Now") return "vc-status-live";
  if (status === "Completed") return "vc-status-completed";
  if (status === "Cancelled") return "vc-status-cancelled";
  return "vc-status-scheduled";
};

export default function VirtualClassesPage({ user }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const canManage = user?.role === "admin" || user?.role === "teacher";
  const teacherClasses = (user?.assignedClasses || []).map(c => c.className).filter(Boolean);
  const defaultClass = user?.role === "teacher" && teacherClasses.length ? teacherClasses[0] : "10";

  const [form, setForm] = useState({
    title: "",
    className: defaultClass,
    section: "A",
    subject: user?.subjects?.[0] || "Mathematics",
    date: new Date().toISOString().slice(0, 10),
    startTime: "16:00",
    endTime: "16:45",
    platform: "Google Meet",
    meetingUrl: "",
    status: "Scheduled",
  });

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/virtual-classes");
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load virtual classes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async e => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMsg("");
    try {
      await api.post("/virtual-classes", form);
      setMsg("Virtual class scheduled successfully.");
      setShowForm(false);
      setForm(f => ({ ...f, title: "", meetingUrl: "" }));
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not schedule class.");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await api.patch(`/virtual-classes/${id}`, { status });
      setMsg(`Status updated to ${status}.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update status.");
    }
  };

  const handleDelete = async id => {
    if (!window.confirm("Delete this virtual class session?")) return;
    try {
      await api.delete(`/virtual-classes/${id}`);
      setMsg("Virtual class removed.");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete class.");
    }
  };

  return (
    <div className="vc-page">
      <div className="page-heading vc-heading">
        <div>
          <div className="eyebrow">ONLINE LEARNING</div>
          <h1 style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Video size={24} style={{ color: "#0f2140", flexShrink: 0 }} /> Virtual Classes
          </h1>
          <p>
            {user?.role === "admin"
              ? "All scheduled live online sessions across classes."
              : user?.role === "teacher"
                ? "Schedule and launch live classes strictly for your assigned classes."
                : "Join your upcoming and live online classes securely."}
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            className={showForm ? "outline-btn" : "primary-btn"}
            onClick={() => setShowForm(v => !v)}
          >
            {showForm ? <><X size={15} /> Close Form</> : <><Plus size={15} /> Schedule Live Class</>}
          </button>
        )}
      </div>

      {msg && <div className="notice success" role="status">{msg}</div>}
      {error && <div className="notice error" role="alert">{error}</div>}

      {showForm && canManage && (
        <form className="panel vc-form-panel" onSubmit={handleCreate}>
          <div className="vc-form-head">
            <h3>New Virtual Class Session</h3>
            <button type="button" className="icon-button" onClick={() => setShowForm(false)} aria-label="Close form">
              <X size={16} />
            </button>
          </div>

          <div className="vc-form-grid">
            <div className="field">
              <label htmlFor="vc-title">Session Title</label>
              <input
                id="vc-title"
                required
                value={form.title}
                onChange={e => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Algebra Doubt Clearing"
              />
            </div>

            <div className="field">
              <label htmlFor="vc-class">Class</label>
              {user?.role === "teacher" && teacherClasses.length > 0 ? (
                <select id="vc-class" value={form.className} onChange={e => setForm({ ...form, className: e.target.value })}>
                  {Array.from(new Set(teacherClasses)).map(c => <option key={c} value={c}>Class {c}</option>)}
                </select>
              ) : (
                <select id="vc-class" value={form.className} onChange={e => setForm({ ...form, className: e.target.value })}>
                  {["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"].map(c => <option key={c} value={c}>Class {c}</option>)}
                </select>
              )}
            </div>

            <div className="field">
              <label htmlFor="vc-section">Section</label>
              <input
                id="vc-section"
                value={form.section}
                onChange={e => setForm({ ...form, section: e.target.value })}
                placeholder="A / B (blank for all)"
              />
            </div>

            <div className="field">
              <label htmlFor="vc-subject">Subject</label>
              <input
                id="vc-subject"
                required
                value={form.subject}
                onChange={e => setForm({ ...form, subject: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="vc-date">Date</label>
              <input
                id="vc-date"
                type="date"
                required
                value={form.date}
                onChange={e => setForm({ ...form, date: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="vc-start">Start Time</label>
              <input
                id="vc-start"
                type="time"
                required
                value={form.startTime}
                onChange={e => setForm({ ...form, startTime: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="vc-end">End Time</label>
              <input
                id="vc-end"
                type="time"
                required
                value={form.endTime}
                onChange={e => setForm({ ...form, endTime: e.target.value })}
              />
            </div>

            <div className="field">
              <label htmlFor="vc-platform">Platform</label>
              <select
                id="vc-platform"
                value={form.platform}
                onChange={e => setForm({ ...form, platform: e.target.value })}
              >
                {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div className="field vc-field-wide">
              <label htmlFor="vc-url">Meeting Link</label>
              <input
                id="vc-url"
                type="url"
                required
                value={form.meetingUrl}
                onChange={e => setForm({ ...form, meetingUrl: e.target.value })}
                placeholder="https://meet.google.com/..."
              />
            </div>
          </div>

          <div className="vc-form-actions">
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? "Scheduling…" : "Schedule Class"}
            </button>
            <button type="button" className="outline-btn" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="panel vc-empty">Loading virtual classes…</div>
      ) : sessions.length === 0 ? (
        <div className="panel vc-empty">
          <Video size={36} style={{ opacity: 0.4, marginBottom: 8 }} />
          <b>No virtual classes scheduled yet</b>
          <p>Upcoming live sessions for your classes will appear here.</p>
        </div>
      ) : (
        <div className="vc-grid">
          {sessions.map(s => {
            const isOwner = user?.role === "admin" || String(s.teacherId?._id || s.teacherId) === String(user?.id);
            const live = s.status === "Live Now";
            const cancelled = s.status === "Cancelled";
            return (
              <article key={s._id} className={`panel vc-card ${live ? "vc-live" : ""} ${cancelled ? "vc-cancelled" : ""}`}>
                <div className="vc-card-head">
                  <span className={`vc-badge ${statusClass(s.status)}`}>
                    {live && <Radio size={12} className="vc-pulse-dot" />}
                    {s.status}
                  </span>
                  <span className="vc-chip vc-chip-platform">{s.platform}</span>
                </div>

                <h3 className="vc-title">{s.title}</h3>

                <div className="vc-chips">
                  <span className="vc-chip vc-chip-class">Class {s.className}{s.section ? `-${s.section}` : ""}</span>
                  <span className="vc-chip vc-chip-subject">{s.subject}</span>
                </div>

                <div className="vc-teacher">
                  By <b>{s.teacherName || s.teacherId?.name || "Faculty"}</b>
                </div>

                <div className="vc-meta">
                  <span><Calendar size={14} /> {s.date}</span>
                  <span><Clock size={14} /> {s.startTime} – {s.endTime}</span>
                </div>

                <div className="vc-actions">
                  {!cancelled ? (
                    <a
                      href={s.meetingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={`vc-join-btn ${live ? "is-live" : ""}`}
                    >
                      <ExternalLink size={14} /> {live ? "Join Live Class" : "Open Meeting Link"}
                    </a>
                  ) : (
                    <span className="vc-cancelled-note">Session cancelled</span>
                  )}

                  {canManage && isOwner && (
                    <div className="vc-owner-controls">
                      <select
                        value={s.status}
                        aria-label="Update class status"
                        onChange={e => handleStatusChange(s._id, e.target.value)}
                        className="vc-status-select"
                      >
                        {STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                      <button
                        type="button"
                        className="vc-delete-btn"
                        title="Delete session"
                        aria-label="Delete session"
                        onClick={() => handleDelete(s._id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
