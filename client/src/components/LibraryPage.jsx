import React, { useEffect, useState } from "react";
import { BookOpen, Plus, Trash2, RotateCcw } from "lucide-react";
import { api } from "../api";

export default function LibraryPage({ user }) {
  const isStaff = ["admin", "teacher"].includes(user.role);
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [students, setStudents] = useState([]);
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", category: "Academic", totalCopies: 3 });
  const [issueForm, setIssueForm] = useState({ bookId: "", studentId: "", dueDate: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [bRes, iRes] = await Promise.all([api.get("/library/books"), api.get("/library/issues")]);
      setBooks(Array.isArray(bRes.data) ? bRes.data : []);
      setIssues(Array.isArray(iRes.data) ? iRes.data : []);
      if (isStaff) {
        const stRes = await api.get("/users?role=student");
        setStudents(Array.isArray(stRes.data) ? stRes.data : []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load library.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addBook = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/library/books", bookForm);
      setNotice("Book added to catalog.");
      setBookForm({ title: "", author: "", isbn: "", category: "Academic", totalCopies: 3 });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add book.");
    }
  };

  const issueBook = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/library/issue", issueForm);
      setNotice("Book issued.");
      setIssueForm({ bookId: "", studentId: "", dueDate: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not issue book.");
    }
  };

  const returnBook = async id => {
    try {
      const res = await api.post(`/library/return/${id}`);
      setNotice(`Book returned. Late fine: ₹${res.data.lateFine || 0}.`);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not return book.");
    }
  };

  return (
    <div className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SCHOOL LIBRARY</div>
          <h1>Library Books & Issue / Return</h1>
          <p>Manage catalog inventory, issue/return dates, and automatic ₹5/day overdue fines.</p>
        </div>
      </div>

      {notice && <div className="notice success">{notice}</div>}
      {error && <div className="notice error">{error}</div>}

      {isStaff && (
        <div className="lh-builder-grid" style={{ marginBottom: 20 }}>
          <form className="panel form-panel" style={{ marginBottom: 0 }} onSubmit={addBook}>
            <div className="panel-heading"><h3>Add Book to Catalog</h3></div>
            <div className="form-grid">
              <div className="field"><label>Title</label><input value={bookForm.title} onChange={e => setBookForm(p => ({ ...p, title: e.target.value }))} required /></div>
              <div className="field"><label>Author</label><input value={bookForm.author} onChange={e => setBookForm(p => ({ ...p, author: e.target.value }))} required /></div>
              <div className="field"><label>ISBN</label><input value={bookForm.isbn} onChange={e => setBookForm(p => ({ ...p, isbn: e.target.value }))} /></div>
              <div className="field"><label>Total Copies</label><input type="number" min="1" value={bookForm.totalCopies} onChange={e => setBookForm(p => ({ ...p, totalCopies: e.target.value }))} required /></div>
            </div>
            <div className="form-actions"><button type="submit" className="primary-btn"><Plus size={15} /> Add Book</button></div>
          </form>

          <form className="panel form-panel" style={{ marginBottom: 0 }} onSubmit={issueBook}>
            <div className="panel-heading"><h3>Issue Book to Student</h3></div>
            <div className="form-grid">
              <div className="field field-wide">
                <label>Book</label>
                <select value={issueForm.bookId} onChange={e => setIssueForm(p => ({ ...p, bookId: e.target.value }))} required>
                  <option value="">Select book</option>
                  {books.filter(b => b.availableCopies > 0).map(b => <option key={b._id} value={b._id}>{b.title} ({b.availableCopies} available)</option>)}
                </select>
              </div>
              <div className="field">
                <label>Student</label>
                <select value={issueForm.studentId} onChange={e => setIssueForm(p => ({ ...p, studentId: e.target.value }))} required>
                  <option value="">Select student</option>
                  {students.map(s => <option key={s.id || s._id} value={s.id || s._id}>{s.name} · Class {s.className || "—"}</option>)}
                </select>
              </div>
              <div className="field"><label>Due Date</label><input type="date" value={issueForm.dueDate} onChange={e => setIssueForm(p => ({ ...p, dueDate: e.target.value }))} required /></div>
            </div>
            <div className="form-actions"><button type="submit" className="primary-btn"><BookOpen size={15} /> Issue Book</button></div>
          </form>
        </div>
      )}

      <div className="panel table-panel" style={{ marginBottom: 20 }}>
        <div className="table-toolbar"><div><b>{isStaff ? "Issued Books Register" : "My Issued Books"}</b><small>{issues.length} records</small></div></div>
        {issues.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Book</th><th>Student</th><th>Issued</th><th>Due Date</th><th>Status</th><th>Fine</th>{isStaff && <th>Action</th>}</tr></thead>
              <tbody>
                {issues.map(i => (
                  <tr key={i._id}>
                    <td><b>{i.bookId?.title || "—"}</b></td>
                    <td>{i.studentId?.name || "—"}</td>
                    <td>{i.issueDate}</td>
                    <td>{i.dueDate}</td>
                    <td><span className={`status-pill ${i.status === "returned" ? "paid" : "pending"}`}>{i.status}</span></td>
                    <td>₹{i.lateFine || 0}</td>
                    {isStaff && (
                      <td>
                        {i.status !== "returned" ? (
                          <button type="button" className="row-action" onClick={() => returnBook(i._id)}><RotateCcw size={12} /> Return</button>
                        ) : "—"}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty-state"><div><BookOpen size={22} /></div><b>No issued books yet</b><p>Issued library books and due dates will appear here.</p></div>}
      </div>

      <div className="panel table-panel">
        <div className="table-toolbar"><div><b>Library Catalog</b><small>{books.length} books</small></div></div>
        {books.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Title</th><th>Author</th><th>ISBN</th><th>Available / Total</th>{isStaff && <th>Actions</th>}</tr></thead>
              <tbody>
                {books.map(b => (
                  <tr key={b._id}>
                    <td><b>{b.title}</b></td>
                    <td>{b.author}</td>
                    <td>{b.isbn || "—"}</td>
                    <td>{b.availableCopies} / {b.totalCopies}</td>
                    {isStaff && <td><button type="button" className="row-action danger" onClick={async () => { if (!window.confirm("Move book to Trash?")) return; await api.delete(`/library/books/${b._id}`); load(); }}><Trash2 size={12} /> Delete</button></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <div className="empty-state"><div><BookOpen size={22} /></div><b>Catalog is empty</b><p>Add books to start issuing them to students.</p></div>}
      </div>
    </div>
  );
}
