import React, { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Clock, Download, Printer, BarChart3 } from "lucide-react";
import { api } from "../api";
import { CLASS_LIST } from "./TableFilterBar";

export default function QuizzesPage({ user }) {
  const isStaff = ["admin", "teacher"].includes(user.role);
  const isStudent = user.role === "student";
  const allowedClasses =
    user.role === "teacher" && (user.assignedClasses || []).length
      ? [...new Set(user.assignedClasses.map(a => String(a.className)))]
      : CLASS_LIST;
  const [quizzes, setQuizzes] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "",
    className: allowedClasses[0] || "6",
    subject: (user.subjects || [])[0] || "Mathematics",
    weekNumber: 1,
    durationMinutes: 15,
    deadline: "",
    isPublished: true,
    questions: [{ questionText: "", options: ["", "", "", ""], correctOptionIndex: 0, marks: 2 }],
  });
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [resultsView, setResultsView] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const res = await api.get("/quizzes");
      setQuizzes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load quizzes.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!activeQuiz || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(t);
          submitAttempt(activeQuiz, answers);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [activeQuiz, timeLeft]);

  const startQuiz = q => {
    setActiveQuiz(q);
    setAnswers(new Array((q.questions || []).length).fill(-1));
    setTimeLeft((q.durationMinutes || 15) * 60);
    setError("");
    setNotice("");
  };

  const submitAttempt = async (quiz, ans) => {
    try {
      const res = await api.post(`/quizzes/${quiz._id}/attempt`, { answers: ans });
      setNotice(`Submitted! Score: ${res.data.score}/${res.data.totalMarks} (${res.data.percentage}% · Grade ${res.data.grade})`);
      setActiveQuiz(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit quiz.");
    }
  };

  const createQuiz = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/quizzes", form);
      setNotice("Weekly quiz created!");
      setShowCreate(false);
      setForm(p => ({ ...p, title: "", questions: [{ questionText: "", options: ["", "", "", ""], correctOptionIndex: 0, marks: 2 }] }));
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create quiz.");
    }
  };

  const viewResults = async quizId => {
    try {
      const res = await api.get(`/quizzes/${quizId}/results`);
      setResultsView({ quizId, ...res.data });
    } catch (err) {
      setError(err.response?.data?.message || "Could not load results.");
    }
  };

  const exportCsv = async quizId => {
    const res = await api.get(`/quizzes/${quizId}/results/csv`, { responseType: "blob" });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quiz-results-${quizId}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const ss = String(timeLeft % 60).padStart(2, "0");

  return (
    <div className="content-wrap">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">WEEKLY ASSESSMENTS</div>
          <h1>Weekly Quizzes & Tests</h1>
          <p>{isStaff ? "Create MCQ quizzes for your assigned classes, track live scores, and export CSV/PDF reports." : "Attempt published quizzes with live countdown timers and view instant grades."}</p>
        </div>
        {isStaff && (
          <button type="button" className="primary-btn" onClick={() => setShowCreate(!showCreate)}>
            <Plus size={16} /> Create Quiz
          </button>
        )}
      </div>

      {notice && <div className="notice success no-print">{notice}</div>}
      {error && <div className="notice error no-print">{error}</div>}

      {activeQuiz && isStudent && (
        <div className="panel" style={{ padding: 22, marginBottom: 20 }}>
          <div className="panel-heading">
            <div><h3>{activeQuiz.title}</h3><p>Class {activeQuiz.className} · {activeQuiz.subject}</p></div>
            <div className="status-pill pending" style={{ fontSize: 13 }}><Clock size={14} style={{ marginRight: 5 }} /> {mm}:{ss}</div>
          </div>
          {(activeQuiz.questions || []).map((q, qi) => (
            <div key={qi} style={{ padding: "14px 0", borderTop: "1px solid #eef0f5" }}>
              <b>Q{qi + 1}. {q.questionText}</b> <small style={{ color: "#64748b" }}>({q.marks} marks)</small>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 8 }}>
                {q.options.map((opt, oi) => (
                  <label key={oi} style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 11px", border: answers[qi] === oi ? "2px solid #4f46e5" : "1px solid #e2e8f0", borderRadius: 8, cursor: "pointer", fontSize: 12 }}>
                    <input type="radio" name={`q-${qi}`} checked={answers[qi] === oi} onChange={() => setAnswers(prev => prev.map((v, idx) => (idx === qi ? oi : v)))} />
                    {opt}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="form-actions">
            <button type="button" className="outline-btn" onClick={() => setActiveQuiz(null)}>Cancel</button>
            <button type="button" className="primary-btn" onClick={() => submitAttempt(activeQuiz, answers)}>
              <CheckCircle2 size={15} /> Submit Quiz
            </button>
          </div>
        </div>
      )}

      {showCreate && isStaff && (
        <form className="panel form-panel no-print" onSubmit={createQuiz}>
          <div className="panel-heading"><h3>New Weekly MCQ Quiz</h3></div>
          <div className="form-grid">
            <div className="field"><label>Title</label><input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required /></div>
            <div className="field"><label>Class</label><select value={form.className} onChange={e => setForm(p => ({ ...p, className: e.target.value }))}>{allowedClasses.map(c => <option key={c} value={c}>Class {c}</option>)}</select></div>
            <div className="field"><label>Subject</label><input value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} required /></div>
            <div className="field">
              <label>Semester / Term</label>
              <select value={form.term || "Semester 1 / Term 1"} onChange={e => setForm(p => ({ ...p, term: e.target.value }))}>
                <option value="Semester 1 / Term 1">Semester 1 / Term 1</option>
                <option value="Semester 2 / Term 2">Semester 2 / Term 2</option>
              </select>
            </div>
            <div className="field"><label>Week #</label><input type="number" min="1" value={form.weekNumber} onChange={e => setForm(p => ({ ...p, weekNumber: e.target.value }))} /></div>
            <div className="field"><label>Duration (mins)</label><input type="number" min="1" value={form.durationMinutes} onChange={e => setForm(p => ({ ...p, durationMinutes: e.target.value }))} /></div>
            <div className="field"><label>Deadline</label><input type="date" value={form.deadline} onChange={e => setForm(p => ({ ...p, deadline: e.target.value }))} /></div>
          </div>
          {form.questions.map((q, qi) => (
            <div key={qi} style={{ marginTop: 14, padding: 12, background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <div className="field"><label>Question {qi + 1}</label><input value={q.questionText} onChange={e => setForm(p => ({ ...p, questions: p.questions.map((x, idx) => idx === qi ? { ...x, questionText: e.target.value } : x) }))} required /></div>
              <div className="form-grid" style={{ marginTop: 8 }}>
                {q.options.map((opt, oi) => (
                  <div key={oi} className="field"><label>Option {oi + 1}</label><input value={opt} onChange={e => setForm(p => ({ ...p, questions: p.questions.map((x, idx) => idx === qi ? { ...x, options: x.options.map((o, i2) => i2 === oi ? e.target.value : o) } : x) }))} required /></div>
                ))}
                <div className="field"><label>Correct Option</label><select value={q.correctOptionIndex} onChange={e => setForm(p => ({ ...p, questions: p.questions.map((x, idx) => idx === qi ? { ...x, correctOptionIndex: Number(e.target.value) } : x) }))}><option value={0}>Option 1</option><option value={1}>Option 2</option><option value={2}>Option 3</option><option value={3}>Option 4</option></select></div>
                <div className="field"><label>Marks</label><input type="number" min="1" value={q.marks} onChange={e => setForm(p => ({ ...p, questions: p.questions.map((x, idx) => idx === qi ? { ...x, marks: Number(e.target.value) } : x) }))} /></div>
              </div>
            </div>
          ))}
          <div className="form-actions">
            <button type="button" className="outline-btn" onClick={() => setForm(p => ({ ...p, questions: [...p.questions, { questionText: "", options: ["", "", "", ""], correctOptionIndex: 0, marks: 2 }] }))}>+ Add Question</button>
            <button type="submit" className="primary-btn">Save Quiz</button>
          </div>
        </form>
      )}

      {resultsView && (
        <div className="panel table-panel" style={{ marginBottom: 20 }}>
          <div className="table-toolbar">
            <div>
              <b>Results: {resultsView.quizTitle}</b>
              <small>Class Avg: {resultsView.averagePct}% · Topper: {resultsView.topper?.studentId?.name || "—"} ({resultsView.topper?.percentage ?? 0}%)</small>
            </div>
            <div className="heading-actions no-print">
              {isStaff && <button type="button" className="outline-btn" onClick={() => exportCsv(resultsView.quizId)}><Download size={14} /> Export CSV</button>}
              <button type="button" className="outline-btn" onClick={() => window.print()}><Printer size={14} /> Print PDF</button>
              <button type="button" className="row-action" onClick={() => setResultsView(null)}>Close</button>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Student</th><th>Roll No.</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Submitted</th></tr></thead>
              <tbody>
                {(resultsView.attempts || []).map(a => (
                  <tr key={a._id}>
                    <td><b>{a.studentId?.name || "—"}</b></td>
                    <td>{a.studentId?.rollNo || "—"}</td>
                    <td>{a.score} / {a.totalMarks}</td>
                    <td>{a.percentage}%</td>
                    <td><span className="status-pill paid">{a.grade}</span></td>
                    <td>{new Date(a.submittedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="panel table-panel no-print">
        <div className="table-toolbar"><div><b>Available Quizzes</b><small>{quizzes.length} quizzes</small></div></div>
        {quizzes.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Duration</th><th>Marks</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {quizzes.map(q => (
                  <tr key={q._id}>
                    <td><b>{q.title}</b><p className="cell-sub">Week {q.weekNumber} · {(q.questions || []).length} MCQs</p></td>
                    <td>Class {q.className}</td>
                    <td>{q.subject}</td>
                    <td>{q.durationMinutes} min</td>
                    <td>{q.totalMarks}</td>
                    <td>
                      {isStudent
                        ? (q.myAttempt ? <span className="status-pill paid">{q.myAttempt.score}/{q.myAttempt.totalMarks} ({q.myAttempt.grade})</span> : <span className="status-pill pending">Pending</span>)
                        : user.role === "parent"
                          ? ((q.childAttempts || []).length
                              ? (q.childAttempts || []).map(a => (
                                  <span key={a._id} className="status-pill paid" style={{ marginRight: 4 }}>
                                    {a.score}/{a.totalMarks} ({a.grade})
                                  </span>
                                ))
                              : <span className="status-pill pending">Not Attempted</span>)
                          : <span className={`status-pill ${q.isPublished ? "paid" : "pending"}`}>{q.isPublished ? "Published" : "Draft"}</span>}
                    </td>
                    <td>
                      <div className="row-actions">
                        {isStudent && !q.myAttempt && <button type="button" className="primary-btn" onClick={() => startQuiz(q)}>Start Quiz</button>}
                        <button type="button" className="row-action" onClick={() => viewResults(q._id)}><BarChart3 size={12} /> Results</button>
                        {isStaff && (
                          <>
                            <button type="button" className="row-action" onClick={async () => { await api.patch(`/quizzes/${q._id}`, { isPublished: !q.isPublished }); load(); }}>{q.isPublished ? "Unpublish" : "Publish"}</button>
                            <button type="button" className="row-action danger" onClick={async () => { if (!window.confirm("Delete this quiz?")) return; await api.delete(`/quizzes/${q._id}`); load(); }}><Trash2 size={12} /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty-state"><b>No quizzes available</b><p>{isStaff ? "Click Create Quiz to publish your first weekly MCQ test." : "Published quizzes for your class will appear here."}</p></div>}
      </div>
    </div>
  );
}
