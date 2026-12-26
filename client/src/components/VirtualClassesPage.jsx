import React, { useEffect, useState } from "react";
import { Calendar, Clock, ExternalLink, Plus, Trash2, Video } from "lucide-react";
import { api } from "../api";

const PLATFORMS = ["Google Meet", "Zoom", "Jitsi Meet", "Other"];
const STATUSES = ["Scheduled", "Live Now", "Completed", "Cancelled"];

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
    <div className="page-stack">
      <div className="page-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
            <Video size={22} /> Virtual Classes
          </h2>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {user?.role === "admin"
              ? "All scheduled live online sessions across classes."
              : user?.role === "teacher"
                ? "Schedule and launch live classes strictly for your assigned classes."
                : "Join your upcoming and live online classes securely."}
          </p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowForm(v => !v)}>
            <Plus size={15} /> {showForm ? "Close Form" : "Schedule Live Class"}
          </button>
        )}
      </div>

      {msg && <div className="alert success">{msg}</div>}
      {error && <div className="alert error">{error}</div>}

      {showForm && canManage && (
        <form className="card" style={{ padding: 18 }} onSubmit={handleCreate}>
          <h3 style={{ marginTop: 0 }}>New Virtual Class Session</h3>
          <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
            <label>Session Title
              <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Algebra Doubt Clearing" />
            </label>
            <label>Class
              {user?.role === "teacher" && teacherClasses.length > 0 ? (
                <select value={form.className} onChange={e => setForm({ ...form, className: e.target.value })}>
                  {Array.from(new Set(teacherClasses)).map(c => <option key={c} value={c}>Class {c}</option>)}
                </select>
              ) : (
                <select value={form.className} onChange={e => setForm({ ...form, className: e.target.value })}>
                  {["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"].map(c => <option key={c} value={c}>Class {c}</option>)}
                </select>
              )}
            </label>
            <label>Section
              <input value={form.section} onChange={e => setForm({ ...form, section: e.target.value })} placeholder="A / B / blank for all" />
            </label>
            <label>Subject
              <input required value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} />
            </label>
            <label>Date
              <input type="date" required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
            </label>
            <label>Start Time
              <input type="time" required value={form.startTime} onChange={e => setForm({ ...form, startTime: e.target.value })} />
            </label>
            <label>End Time
              <input type="time" required value={form.endTime} onChange={e => setForm({ ...form, endTime: e.target.value })} />
            </label>
            <label>Platform
              <select value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>
                {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>
            <label style={{ gridColumn: "1 / -1" }}>Meeting Link
              <input type="url" required value={form.meetingUrl} onChange={e => setForm({ ...form, meetingUrl: e.target.value })} placeholder="https://meet.google.com/..." />
            </label>
          </div>
          <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Scheduling..." : "Schedule Class"}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="card" style={{ padding: 28, textAlign: "center" }}>Loading virtual classes...</div>
      ) : sessions.length === 0 ? (
        <div className="card" style={{ padding: 36, textAlign: "center" }}>
          <Video size={34} style={{ opacity: 0.4, marginBottom: 8 }} />
          <p className="muted">No virtual classes scheduled yet.</p>
        </div>
      ) : (
        <div className="vc-grid">
          {sessions.map(s => {
            const isOwner = user?.role === "admin" || String(s.teacherId?._id || s.teacherId) === String(user?.id);
            const live = s.status === "Live Now";
            return (
              <article key={s._id} className={`card vc-card ${live ? "vc-live" : ""}`}>
                <div className="vc-card-head">
                  <span className={`pill ${live ? "pill-live" : ""}`}>{s.status}</span>
                  <span className="pill">{s.platform}</span>
                </div>
                <h3>{s.title}</h3>
                <p className="muted" style={{ margin: "2px 0 10px", fontSize: 13 }}>
                  Class {s.className}{s.section ? `-${s.section}` : ""} · <strong>{s.subject}</strong> · {s.teacherName || s.teacherId?.name || "Faculty"}
                </p>
                <div className="vc-meta">
                  <span><Calendar size={14} /> {s.date}</span>
                  <span><Clock size={14} /> {s.startTime} – {s.endTime}</span>
                </div>
                <div className="vc-actions">
                  {s.status !== "Cancelled" && (
                    <a href={s.meetingUrl} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">
                      <ExternalLink size={14} /> {live ? "Join Live Class" : "Open Meeting Link"}
                    </a>
                  )}
                  {canManage && isOwner && (
                    <>
                      <select
                        value={s.status}
                        aria-label="Update class status"
                        onChange={e => handleStatusChange(s._id, e.target.value)}
                        className="vc-status-select"
                      >
                        {STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                      <button type="button" className="btn btn-sm btn-ghost" title="Delete" onClick={() => handleDelete(s._id)}>
                        <Trash2 size={14} />
                      </button>
                    </>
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
