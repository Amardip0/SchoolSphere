import React, { useEffect, useState } from "react";
import { Printer, Plus, Trash2, ShieldAlert, CheckCircle2, FileText } from "lucide-react";
import { api } from "../api";
import LetterheadTemplate from "./LetterheadTemplate";

const CLASSES = ["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

export default function ExamsPage({ user }) {
  const isStaff = ["admin", "teacher"].includes(user.role);
  const isAdmin = user.role === "admin";
  const isParent = user.role === "parent";
  const [tab, setTab] = useState(isParent ? "schedule" : isStaff ? "schedule" : "admit");
  const [schedules, setSchedules] = useState([]);
  const [students, setStudents] = useState([]);
  const [children, setChildren] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(isStaff ? "" : "me");
  const [admitData, setAdmitData] = useState(null);
  const [seatingClass, setSeatingClass] = useState("10");
  const [seatingRoom, setSeatingRoom] = useState("Hall A");
  const [seating, setSeating] = useState(null);
  const [form, setForm] = useState({ examName: "Mid Term 2026", className: "10", subject: "", date: "", startTime: "09:30", endTime: "12:30", room: "Hall A" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const sRes = await api.get("/exams/schedules");
      setSchedules(Array.isArray(sRes.data) ? sRes.data : []);
      if (isStaff) {
        const uRes = await api.get("/users?role=student");
        setStudents(Array.isArray(uRes.data) ? uRes.data : []);
      } else if (isParent) {
        const cRes = await api.get("/parent/child-overview");
        const list = Array.isArray(cRes.data?.children) ? cRes.data.children : [];
        setChildren(list);
        if (list.length) {
          const firstId = String(list[0]._id);
          setSelectedStudent(firstId);
          loadAdmit(firstId);
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load exam data.");
    }
  };

  useEffect(() => {
    load();
    if (!isStaff && !isParent) loadAdmit("me");
  }, []);

  const loadAdmit = async sid => {
    if (!sid) return;
    setError("");
    try {
      const res = await api.get(`/exams/admit-card/${sid}`);
      setAdmitData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load admit card.");
    }
  };

  const toggleOverride = async (sid, nextVal) => {
    try {
      await api.patch(`/exams/admit-override/${sid}`, { admitCardOverride: nextVal });
      setNotice(`Admit card override ${nextVal ? "enabled" : "disabled"}.`);
      loadAdmit(sid);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update override.");
    }
  };

  const loadSeating = async () => {
    setError("");
    try {
      const res = await api.get("/exams/seating-plan", { params: { className: seatingClass, room: seatingRoom } });
      setSeating(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load seating plan.");
    }
  };

  const addSchedule = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/exams/schedules", form);
      setNotice("Exam schedule added.");
      setForm(p => ({ ...p, subject: "", date: "" }));
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add schedule.");
    }
  };

  return (
    <div className="content-wrap">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">EXAMINATIONS</div>
          <h1>Hall Tickets, Schedules & Seating Plan</h1>
          <p>Fee-gated admit cards on official letterhead and printable invigilator seating plans.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className={tab === "schedule" ? "primary-btn" : "outline-btn"} onClick={() => setTab("schedule")}>Schedule</button>
          <button type="button" className={tab === "admit" ? "primary-btn" : "outline-btn"} onClick={() => setTab("admit")}>Admit Card</button>
          {isStaff && <button type="button" className={tab === "seating" ? "primary-btn" : "outline-btn"} onClick={() => setTab("seating")}>Seating Plan</button>}
        </div>
      </div>

      {notice && <div className="notice success no-print">{notice}</div>}
      {error && <div className="notice error no-print">{error}</div>}

      {tab === "schedule" && (
        <>
          {isAdmin && (
            <form className="panel form-panel no-print" onSubmit={addSchedule}>
              <div className="panel-heading"><h3>Add Exam Timetable Entry</h3></div>
              <div className="form-grid">
                <div className="field"><label>Exam Name</label><input value={form.examName} onChange={e => setForm(p => ({ ...p, examName: e.target.value }))} required /></div>
                <div className="field"><label>Class</label><select value={form.className} onChange={e => setForm(p => ({ ...p, className: e.target.value }))}>{CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}</select></div>
                <div className="field"><label>Subject</label><input value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} required /></div>
                <div className="field"><label>Date</label><input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} required /></div>
                <div className="field"><label>Start Time</label><input type="time" value={form.startTime} onChange={e => setForm(p => ({ ...p, startTime: e.target.value }))} required /></div>
                <div className="field"><label>End Time</label><input type="time" value={form.endTime} onChange={e => setForm(p => ({ ...p, endTime: e.target.value }))} required /></div>
                <div className="field"><label>Room</label><input value={form.room} onChange={e => setForm(p => ({ ...p, room: e.target.value }))} /></div>
              </div>
              <div className="form-actions"><button type="submit" className="primary-btn"><Plus size={15} /> Add Exam Entry</button></div>
            </form>
          )}
          <div className="panel table-panel no-print">
            <div className="table-toolbar">
              <div>
                <b>Exam Timetable</b>
                <small>{schedules.length} entries{isParent && admitData?.student?.className ? ` · Class ${admitData.student.className} only` : ""}</small>
              </div>
              {isParent && admitData?.student?.className && (
                <span className="role-pill student">Class {admitData.student.className} Only</span>
              )}
            </div>
            {schedules.length ? (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Exam</th><th>Class</th><th>Subject</th><th>Date</th><th>Time</th><th>Room</th>{isAdmin && <th>Actions</th>}</tr></thead>
                  <tbody>
                    {schedules.map(s => (
                      <tr key={s._id}>
                        <td><b>{s.examName}</b></td>
                        <td>Class {s.className}</td>
                        <td>{s.subject}</td>
                        <td>{s.date}</td>
                        <td>{s.startTime}–{s.endTime}</td>
                        <td>{s.room}</td>
                        {isAdmin && <td><button type="button" className="row-action danger" onClick={async () => { await api.delete(`/exams/schedules/${s._id}`); load(); }}><Trash2 size={12} /> Delete</button></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <div className="empty-state"><div><FileText size={22} /></div><b>No exam schedule yet</b><p>{isParent ? "No exam schedule has been published for your child's class yet." : "Add exam subjects and dates to populate admit cards."}</p></div>}
          </div>
        </>
      )}

      {tab === "admit" && (
        <div>
          {isParent && children.length > 1 && (
            <div className="panel notices-filter-bar no-print">
              <div className="notices-select-group">
                <select value={selectedStudent} onChange={e => { setSelectedStudent(e.target.value); loadAdmit(e.target.value); }} aria-label="Select child">
                  {children.map(c => (
                    <option key={c._id} value={c._id}>{c.name} · Class {c.className || "—"}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {isStaff && (
            <div className="panel notices-filter-bar no-print">
              <div className="notices-select-group">
                <select value={selectedStudent} onChange={e => { setSelectedStudent(e.target.value); loadAdmit(e.target.value); }}>
                  <option value="">Select student for Admit Card</option>
                  {students.map(s => <option key={s.id || s._id} value={s.id || s._id}>{s.name} · Class {s.className || "—"}</option>)}
                </select>
                {admitData && isAdmin && (
                  <button
                    type="button"
                    className="outline-btn"
                    onClick={() => toggleOverride(admitData.student._id, !admitData.student.admitCardOverride)}
                  >
                    <CheckCircle2 size={14} /> {admitData.student.admitCardOverride ? "Disable Fee Override" : "Allow Fee Override"}
                  </button>
                )}
              </div>
              {admitData?.cleared && (
                <button type="button" className="primary-btn" onClick={() => window.print()}>
                  <Printer size={15} /> Print Admit Card
                </button>
              )}
            </div>
          )}

          {!isStaff && admitData?.cleared && (
            <div style={{ marginBottom: 14 }} className="no-print">
              <button type="button" className="primary-btn" onClick={() => window.print()}>
                <Printer size={15} /> Print / Download Admit Card
              </button>
            </div>
          )}

          {admitData && !admitData.cleared && (
            <div className="panel notice error no-print" style={{ padding: 20, display: "flex", alignItems: "center", gap: 12 }}>
              <ShieldAlert size={22} />
              <div>
                <b>Admit Card Locked — Pending Fee Clearance</b>
                <div>{admitData.pendingFees} pending/overdue fee record(s) found. Please clear dues at the accounts office or request an Admin override.</div>
              </div>
            </div>
          )}

          {admitData?.cleared && (
            <LetterheadTemplate
              refNo={`SA/ADMIT/${admitData.student.rollNo || String(admitData.student._id).slice(-5).toUpperCase()}`}
              date={new Date().toISOString().slice(0, 10)}
              docType="Exam Hall Ticket / Admit Card"
              subject={`Admit Card — ${admitData.student.name} (Class ${admitData.student.className || "—"})`}
            >
              <div className="print-meta lh-inline-meta">
                <div><span>Student Name</span><b>{admitData.student.name}</b></div>
                <div><span>Class / Section</span><b>{admitData.student.className || "—"} {admitData.student.section || ""}</b></div>
                <div><span>Roll / Adm No.</span><b>{admitData.student.rollNo || admitData.student.admissionNo || "—"}</b></div>
                <div><span>Academic Year</span><b>{admitData.student.academicYear || "2026-27"}</b></div>
              </div>
              <table className="lh-table">
                <thead><tr><th>Date</th><th>Subject</th><th>Time</th><th>Room</th><th>Invigilator Sign</th></tr></thead>
                <tbody>
                  {admitData.schedule.length ? admitData.schedule.map(row => (
                    <tr key={row._id}><td>{row.date}</td><td>{row.subject}</td><td>{row.startTime}–{row.endTime}</td><td>{row.room}</td><td></td></tr>
                  )) : <tr><td colSpan="5">No exam schedule added for this class yet.</td></tr>}
                </tbody>
              </table>
              <div style={{ fontSize: 11, color: "#475569", marginTop: 12 }}>
                <b>Instructions:</b> Report 20 minutes prior to the exam. Carry your School ID Card and Admit Card. Electronic gadgets are strictly prohibited inside the examination hall.
              </div>
            </LetterheadTemplate>
          )}
        </div>
      )}

      {tab === "seating" && isStaff && (
        <div>
          <div className="panel notices-filter-bar no-print">
            <div className="notices-select-group">
              <select value={seatingClass} onChange={e => setSeatingClass(e.target.value)}>
                {CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}
              </select>
              <input value={seatingRoom} onChange={e => setSeatingRoom(e.target.value)} placeholder="Hall / Room" style={{ border: "1px solid #e2e8f0", borderRadius: 9, padding: "8px 10px", fontSize: 11 }} />
              <button type="button" className="primary-btn" onClick={loadSeating}>Generate Plan</button>
            </div>
            {seating && <button type="button" className="outline-btn" onClick={() => window.print()}><Printer size={14} /> Print Seating Plan</button>}
          </div>
          {seating && (
            <LetterheadTemplate
              refNo={`SA/SEAT/${seating.className}`}
              date={new Date().toISOString().slice(0, 10)}
              docType="Exam Seating Plan"
              subject={`Class ${seating.className} — ${seating.room}`}
            >
              <table className="lh-table">
                <thead><tr><th>Seat No.</th><th>Student Name</th><th>Roll / Adm No.</th><th>Section</th><th>Signature</th></tr></thead>
                <tbody>
                  {seating.seats.map(s => (
                    <tr key={s._id}><td><b>{s.seatNo}</b></td><td>{s.name}</td><td>{s.rollNo || s.admissionNo || "—"}</td><td>{s.section || "—"}</td><td></td></tr>
                  ))}
                </tbody>
              </table>
            </LetterheadTemplate>
          )}
        </div>
      )}
    </div>
  );
}
