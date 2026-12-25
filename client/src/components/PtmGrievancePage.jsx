import React, { useEffect, useState } from "react";
import { CalendarDays, MessageSquare, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { api } from "../api";

const CLASSES = ["All Classes", "JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

export default function PtmGrievancePage({ user }) {
  const isStaff = ["admin", "teacher"].includes(user.role);
  const [tab, setTab] = useState("ptm");
  const [ptms, setPtms] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [ptmForm, setPtmForm] = useState({ title: "Parent–Teacher Meeting", className: "10", date: new Date().toISOString().slice(0, 10), startTime: "10:00", endTime: "13:00", roomOrLink: "Room 101", agenda: "" });
  const [gForm, setGForm] = useState({ category: "Academic", subject: "", description: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [pRes, gRes] = await Promise.all([api.get("/ptms"), api.get("/grievances")]);
      setPtms(Array.isArray(pRes.data) ? pRes.data : []);
      setGrievances(Array.isArray(gRes.data) ? gRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load records.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createPtm = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/ptms", ptmForm);
      setNotice("PTM scheduled.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not schedule PTM.");
    }
  };

  const createGrievance = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/grievances", gForm);
      setNotice("Feedback submitted. We will update you shortly.");
      setGForm({ category: "Academic", subject: "", description: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit feedback.");
    }
  };

  const updateGrievance = async (id, status, remarks = "") => {
    try {
      await api.patch(`/grievances/${id}`, { status, remarks });
      setNotice("Status updated.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update status.");
    }
  };

  return (
    <div className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">PARENT–SCHOOL CONNECT</div>
          <h1>PTM Scheduler & Feedback Box</h1>
          <p>Coordinate parent–teacher meetings and track complaints, suggestions, or doubts.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className={tab === "ptm" ? "primary-btn" : "outline-btn"} onClick={() => setTab("ptm")}>
            <CalendarDays size={15} /> PTM Schedule
          </button>
          <button type="button" className={tab === "grievance" ? "primary-btn" : "outline-btn"} onClick={() => setTab("grievance")}>
            <MessageSquare size={15} /> Grievance / Feedback
          </button>
        </div>
      </div>

      {notice && <div className="notice success">{notice}</div>}
      {error && <div className="notice error">{error}</div>}

      {tab === "ptm" && (
        <>
          {isStaff && (
            <form className="panel form-panel" onSubmit={createPtm}>
              <div className="panel-heading"><h3>Schedule a PTM</h3></div>
              <div className="form-grid">
                <div className="field"><label>Title</label><input value={ptmForm.title} onChange={e => setPtmForm(p => ({ ...p, title: e.target.value }))} required /></div>
                <div className="field">
                  <label>Class</label>
                  <select value={ptmForm.className} onChange={e => setPtmForm(p => ({ ...p, className: e.target.value }))}>
                    {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field"><label>Date</label><input type="date" value={ptmForm.date} onChange={e => setPtmForm(p => ({ ...p, date: e.target.value }))} required /></div>
                <div className="field"><label>Room / Meeting Link</label><input value={ptmForm.roomOrLink} onChange={e => setPtmForm(p => ({ ...p, roomOrLink: e.target.value }))} /></div>
                <div className="field"><label>Start Time</label><input type="time" value={ptmForm.startTime} onChange={e => setPtmForm(p => ({ ...p, startTime: e.target.value }))} required /></div>
                <div className="field"><label>End Time</label><input type="time" value={ptmForm.endTime} onChange={e => setPtmForm(p => ({ ...p, endTime: e.target.value }))} required /></div>
                <div className="field field-wide"><label>Agenda</label><textarea rows="2" value={ptmForm.agenda} onChange={e => setPtmForm(p => ({ ...p, agenda: e.target.value }))} placeholder="Discuss mid-term progress, attendance, etc." /></div>
              </div>
              <div className="form-actions"><button type="submit" className="primary-btn"><Plus size={15} /> Schedule PTM</button></div>
            </form>
          )}
          <div className="panel table-panel">
            <div className="table-toolbar"><div><b>Upcoming PTMs</b><small>{ptms.length} scheduled</small></div></div>
            {ptms.length ? (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Title</th><th>Class</th><th>Date & Time</th><th>Room / Link</th><th>Agenda</th>{isStaff && <th>Actions</th>}</tr></thead>
                  <tbody>
                    {ptms.map(p => (
                      <tr key={p._id}>
                        <td><b>{p.title}</b></td>
                        <td>{p.className}</td>
                        <td>{p.date} · {p.startTime}–{p.endTime}</td>
                        <td>{p.roomOrLink}</td>
                        <td style={{ whiteSpace: "normal", maxWidth: 220 }}>{p.agenda || "—"}</td>
                        {isStaff && <td><button type="button" className="row-action danger" onClick={async () => { await api.delete(`/ptms/${p._id}`); load(); }}><Trash2 size={12} /> Delete</button></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="empty-state"><div><CalendarDays size={22} /></div><b>No PTMs scheduled</b><p>Upcoming parent–teacher meetings will appear here.</p></div>}
          </div>
        </>
      )}

      {tab === "grievance" && (
        <>
          {!isStaff && (
            <form className="panel form-panel" onSubmit={createGrievance}>
              <div className="panel-heading"><h3>Submit Feedback / Grievance</h3></div>
              <div className="form-grid">
                <div className="field">
                  <label>Category</label>
                  <select value={gForm.category} onChange={e => setGForm(p => ({ ...p, category: e.target.value }))}>
                    {["Academic", "Fee", "Transport", "Facility", "Teacher", "Other"].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field"><label>Subject</label><input value={gForm.subject} onChange={e => setGForm(p => ({ ...p, subject: e.target.value }))} required /></div>
                <div className="field field-wide"><label>Description</label><textarea rows="3" value={gForm.description} onChange={e => setGForm(p => ({ ...p, description: e.target.value }))} required /></div>
              </div>
              <div className="form-actions"><button type="submit" className="primary-btn"><CheckCircle2 size={15} /> Submit</button></div>
            </form>
          )}
          <div className="panel table-panel">
            <div className="table-toolbar"><div><b>Feedback & Grievances</b><small>{grievances.length} records</small></div></div>
            {grievances.length ? (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Subject</th><th>Category</th><th>From</th><th>Status</th><th>Remarks</th>{isStaff && <th>Update</th>}</tr></thead>
                  <tbody>
                    {grievances.map(g => (
                      <tr key={g._id}>
                        <td><b>{g.subject}</b><p className="cell-sub">{g.description}</p></td>
                        <td><span className="nbc-cat">{g.category}</span></td>
                        <td>{g.submitterName} ({g.submitterRole})</td>
                        <td><span className={`status-pill ${g.status === "Resolved" ? "paid" : "pending"}`}>{g.status}</span></td>
                        <td style={{ whiteSpace: "normal", maxWidth: 200 }}>{g.remarks || "—"}</td>
                        {isStaff && (
                          <td>
                            <select
                              className="inline-select"
                              value={g.status}
                              onChange={e => {
                                const remarks = window.prompt("Optional remark for submitter:", g.remarks || "") ?? g.remarks;
                                updateGrievance(g._id, e.target.value, remarks);
                              }}
                            >
                              {["Open", "In Progress", "Resolved"].map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="empty-state"><div><MessageSquare size={22} /></div><b>No feedback submitted yet</b><p>Complaints, suggestions, and doubts will be tracked here.</p></div>}
          </div>
        </>
      )}
    </div>
  );
}
