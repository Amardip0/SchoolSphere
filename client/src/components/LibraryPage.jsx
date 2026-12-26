import React, { useEffect, useState } from "react";
import { BookOpen, Plus, Trash2, RotateCcw, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { api } from "../api";
import { TableFilterBar, CLASS_LIST, classRank, naturalCompare } from "./TableFilterBar";

export default function LibraryPage({ user }) {
  const isLibrarian = user.role === "librarian";
  const isAdminOverview = user.role === "admin";
  const [tab, setTab] = useState(isLibrarian || isAdminOverview ? "overview" : "catalog");
  const [summary, setSummary] = useState(null);
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [borrowers, setBorrowers] = useState([]);
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", category: "Academic", totalCopies: 3 });
  const [issueForm, setIssueForm] = useState({ bookId: "", studentId: "", dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10) });
  const [returnModal, setReturnModal] = useState(null);
  const [returnForm, setReturnForm] = useState({ condition: "Good", extraCharges: 0, notes: "" });
  const [borrowerType, setBorrowerType] = useState("student");
  const [borrowerClass, setBorrowerClass] = useState("6");
  const [roleTab, setRoleTab] = useState("all");
  const [classFilter, setClassFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [tcRequests, setTcRequests] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [bRes, iRes] = await Promise.all([api.get("/library/books"), api.get("/library/issues")]);
      setBooks(Array.isArray(bRes.data) ? bRes.data : []);
      setIssues(Array.isArray(iRes.data) ? iRes.data : []);
      if (isLibrarian) {
        const [sumRes, brRes] = await Promise.all([api.get("/library/summary"), api.get("/library/borrowers")]);
        setSummary(sumRes.data);
        setBorrowers(Array.isArray(brRes.data) ? brRes.data : []);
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
    setError(""); setNotice("");
    try {
      await api.post("/library/books", bookForm);
      setNotice("Book added to catalog.");
      setBookForm({ title: "", author: "", isbn: "", category: "Academic", totalCopies: 3 });
      load();
    } catch (err) { setError(err.response?.data?.message || "Could not add book."); }
  };

  const issueBook = async e => {
    e.preventDefault();
    setError(""); setNotice("");
    try {
      await api.post("/library/issue", issueForm);
      setNotice("Book issued (14-day default due date).");
      setIssueForm({ bookId: "", studentId: "", dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10) });
      load();
    } catch (err) { setError(err.response?.data?.message || "Could not issue book."); }
  };

  const renewBook = async id => {
    setError(""); setNotice("");
    try {
      const res = await api.patch(`/library/issues/${id}/renew`, { days: 14 });
      setNotice(`Book renewed until ${res.data.dueDate} (${res.data.renewCount}/2 renewals).`);
      load();
    } catch (err) { setError(err.response?.data?.message || "Renewal failed."); }
  };

  const submitReturn = async e => {
    e.preventDefault();
    if (!returnModal) return;
    setError(""); setNotice("");
    try {
      const res = await api.patch(`/library/issues/${returnModal._id}/return`, returnForm);
      setNotice(`Returned (${res.data.condition}). Total Due: ₹${res.data.totalDue || 0}.`);
      setReturnModal(null);
      load();
    } catch (err) { setError(err.response?.data?.message || "Return failed."); }
  };

  const payFine = async id => {
    try {
      await api.patch(`/library/issues/${id}/pay-fine`);
      setNotice("Fine marked as Paid.");
      load();
    } catch (err) { setError(err.response?.data?.message || "Could not clear fine."); }
  };

  const filterAndSortIssues = list => {
    const q = search.trim().toLowerCase();
    return list
      .filter(i => {
        const bRole = i.studentId?.role || "student";
        if (roleTab === "student" && bRole !== "student") return false;
        if (roleTab === "teacher" && bRole !== "teacher") return false;
        if (classFilter !== "All" && bRole === "student" && String(i.studentId?.className) !== String(classFilter)) return false;
        if (classFilter !== "All" && bRole !== "student") return false;
        if (q) {
          const hay = `${i.studentId?.name || ""} ${i.studentId?.rollNo || ""} ${i.bookId?.title || ""} ${i.bookId?.isbn || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ra = a.studentId?.role === "student" ? classRank(a.studentId?.className) : 998;
        const rb = b.studentId?.role === "student" ? classRank(b.studentId?.className) : 998;
        if (ra !== rb) return ra - rb;
        const rr = naturalCompare(a.studentId?.rollNo, b.studentId?.rollNo);
        if (rr !== 0) return rr;
        return naturalCompare(a.studentId?.name, b.studentId?.name);
      });
  };
  const borrowerBadge = st => {
    if (!st) return "—";
    if (st.role === "teacher") return <span className="role-pill teacher">Teacher</span>;
    return (
      <span className="role-pill student">
        Class {st.className || "—"}{st.section ? `-${st.section}` : ""}{st.rollNo ? ` · ${st.rollNo}` : ""}
      </span>
    );
  };
  const filteredBorrowers = borrowers
    .filter(u => u.role === borrowerType && (borrowerType !== "student" || String(u.className) === String(borrowerClass)))
    .sort((a, b) => {
      if (borrowerType === "student") {
        const rr = naturalCompare(a.rollNo, b.rollNo);
        if (rr !== 0) return rr;
      } else {
        const dr = naturalCompare(a.department, b.department);
        if (dr !== 0) return dr;
      }
      return naturalCompare(a.name, b.name);
    });
  const pendingOrOverdue = filterAndSortIssues(issues.filter(i => ["overdue", "due_soon"].includes(i.status) || i.fineStatus === "Unpaid"));
  const activeIssues = filterAndSortIssues(issues.filter(i => ["issued", "due_soon", "overdue", "renewed"].includes(i.status)));
  const historyIssues = filterAndSortIssues(issues.filter(i => ["returned", "damaged", "lost"].includes(i.status)));

  return (
    <div className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">{isLibrarian ? "LIBRARIAN DESK" : "SCHOOL LIBRARY"}</div>
          <h1>{isLibrarian ? "Library Management Workspace" : "Library Catalog & My Books"}</h1>
          <p>{isLibrarian ? "Manage inventory, issue/renew/return books, damage charges, and overdue fines." : "Browse available books and track your own borrowed books, due dates & fines."}</p>
        </div>
        <div className="heading-actions">
          {isLibrarian ? (
            <>
              <button type="button" className={tab === "overview" ? "primary-btn" : "outline-btn"} onClick={() => setTab("overview")}>Overview</button>
              <button type="button" className={tab === "catalog" ? "primary-btn" : "outline-btn"} onClick={() => setTab("catalog")}>Catalog</button>
              <button type="button" className={tab === "issue" ? "primary-btn" : "outline-btn"} onClick={() => setTab("issue")}>Issue / Return</button>
              <button type="button" className={tab === "fines" ? "primary-btn" : "outline-btn"} onClick={() => setTab("fines")}>Pending & Fines</button>
              <button type="button" className={tab === "history" ? "primary-btn" : "outline-btn"} onClick={() => setTab("history")}>History</button>
              <button type="button" className={tab === "tc" ? "primary-btn" : "outline-btn"} onClick={() => { setTab("tc"); api.get("/tc-requests").then(r => setTcRequests(Array.isArray(r.data) ? r.data : [])).catch(() => {}); }}>TC Clearance</button>
            </>
          ) : (
            <>
              <button type="button" className={tab === "catalog" ? "primary-btn" : "outline-btn"} onClick={() => setTab("catalog")}>Catalog</button>
              <button type="button" className={tab === "mybooks" ? "primary-btn" : "outline-btn"} onClick={() => setTab("mybooks")}>My Borrowed Books</button>
            </>
          )}
        </div>
      </div>

      {notice && <div className="notice success">{notice}</div>}
      {error && <div className="notice error">{error}</div>}

      {isLibrarian && tab === "tc" && (
        <div className="panel table-panel">
          <div className="table-toolbar">
            <div><b>TC Library Clearance (No-Dues)</b><small>{tcRequests.length} request(s)</small></div>
            <button type="button" className="outline-btn" onClick={() => api.get("/tc-requests").then(r => setTcRequests(Array.isArray(r.data) ? r.data : [])).catch(() => {})}>Refresh</button>
          </div>
          {tcRequests.length ? (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Student</th><th>Unreturned Books</th><th>Unpaid Fines</th><th>Library Status</th><th>Action</th></tr></thead>
                <tbody>
                  {tcRequests.map(r => (
                    <tr key={r._id}>
                      <td><b>{r.student?.name || "Student"}</b><p className="cell-sub">Class {r.student?.className || "—"}-{r.student?.section || "A"}</p></td>
                      <td>{r.unreturnedBooks}</td>
                      <td>₹{Number(r.unpaidLibraryFines || 0).toLocaleString("en-IN")}</td>
                      <td><span className={`status-pill ${r.libraryCleared ? "paid" : "overdue"}`}>{r.libraryCleared ? "Cleared" : "Pending"}</span></td>
                      <td>
                        {!r.libraryCleared ? (
                          <button
                            type="button"
                            className="primary-btn pay-now-btn"
                            onClick={async () => {
                              setError("");
                              setNotice("");
                              try {
                                await api.patch(`/tc-requests/${r._id}/library-clearance`);
                                setNotice("Library clearance marked complete.");
                                const res = await api.get("/tc-requests");
                                setTcRequests(Array.isArray(res.data) ? res.data : []);
                              } catch (err) {
                                setError(err.response?.data?.message || "Cannot clear library dues while books/fines remain.");
                              }
                            }}
                          >
                            Mark Cleared
                          </button>
                        ) : <small style={{ color: "#059669", fontWeight: 700 }}>Cleared</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state"><b>No TC requests awaiting library clearance</b><p>Submitted parent TC requests will appear here automatically.</p></div>
          )}
        </div>
      )}

      {isLibrarian && tab === "overview" && summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>Total Titles / Copies</span></div><strong>{summary.totalTitles}</strong><small>{summary.totalCopies} total copies</small></div>
            <div className="stat-card"><div className="stat-top"><span>Available / Issued</span></div><strong>{summary.availableCopies}</strong><small>{summary.issuedCount} currently issued</small></div>
            <div className="stat-card"><div className="stat-top"><span>Due Soon / Overdue</span></div><strong style={{ color: "#b45309" }}>{summary.overdueCount}</strong><small>{summary.dueSoonCount} due within 3 days</small></div>
            <div className="stat-card"><div className="stat-top"><span>Unpaid Fines & Charges</span></div><strong style={{ color: "#b44742" }}>₹{summary.totalUnpaidFines}</strong><small>Overdue, damaged & lost</small></div>
          </div>
          <div className="heading-actions" style={{ marginTop: 12 }}>
            <button type="button" className="primary-btn" onClick={() => setTab("issue")}><BookOpen size={15} /> Issue / Return Book</button>
            <button type="button" className="outline-btn" onClick={() => setTab("catalog")}><Plus size={15} /> Add New Book</button>
            <button type="button" className="outline-btn" onClick={() => setTab("fines")}><AlertTriangle size={15} /> Collect Fines</button>
          </div>
        </>
      )}

      {returnModal && isLibrarian && (
        <div className="modal-backdrop" onMouseDown={() => setReturnModal(null)}>
          <form className="panel" style={{ maxWidth: 460, width: "100%", padding: 24 }} onSubmit={submitReturn} onMouseDown={e => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 12px" }}>Return Book: {returnModal.bookId?.title}</h3>
            <div className="field"><label>Condition</label><select value={returnForm.condition} onChange={e => setReturnForm(p => ({ ...p, condition: e.target.value, extraCharges: e.target.value === "Damaged" ? 100 : e.target.value === "Lost" ? 400 : 0 }))}><option value="Good">Good</option><option value="Damaged">Damaged</option><option value="Lost">Lost</option></select></div>
            <div className="field" style={{ marginTop: 10 }}><label>Damage / Replacement Charge (₹)</label><input type="number" min="0" value={returnForm.extraCharges} onChange={e => setReturnForm(p => ({ ...p, extraCharges: Number(e.target.value) }))} /></div>
            <div className="field" style={{ marginTop: 10 }}><label>Notes</label><textarea rows="2" value={returnForm.notes} onChange={e => setReturnForm(p => ({ ...p, notes: e.target.value }))} /></div>
            <div className="form-actions"><button type="button" className="outline-btn" onClick={() => setReturnModal(null)}>Cancel</button><button type="submit" className="primary-btn">Confirm Return</button></div>
          </form>
        </div>
      )}

      {isLibrarian && ["issue", "fines", "history"].includes(tab) && (
        <TableFilterBar
          search={search}
          onSearch={setSearch}
          searchPlaceholder="Search by borrower name, roll no, book title or ISBN…"
          classFilter={classFilter}
          onClassChange={setClassFilter}
          tabs={[["all", "All"], ["student", "Students"], ["teacher", "Teachers / Staff"]]}
          activeTab={roleTab}
          onTabChange={setRoleTab}
        />
      )}

      {isLibrarian && tab === "issue" && (
        <>
          <form className="panel form-panel" onSubmit={issueBook}>
            <div className="panel-heading"><h3>Issue Book (Max 3 Active / Borrower)</h3></div>
            <div className="form-grid">
              <div className="field"><label>Book</label><select value={issueForm.bookId} onChange={e => setIssueForm(p => ({ ...p, bookId: e.target.value }))} required><option value="">Select book</option>{books.filter(b => b.availableCopies > 0).map(b => <option key={b._id} value={b._id}>{b.title} ({b.availableCopies} avail.)</option>)}</select></div>
              <div className="field"><label>Borrower Type</label><select value={borrowerType} onChange={e => { setBorrowerType(e.target.value); setIssueForm(p => ({ ...p, studentId: "" })); }}><option value="student">Student</option><option value="teacher">Teacher / Staff</option></select></div>
              {borrowerType === "student" && (
                <div className="field"><label>Student Class</label><select value={borrowerClass} onChange={e => { setBorrowerClass(e.target.value); setIssueForm(p => ({ ...p, studentId: "" })); }}>{CLASS_LIST.map(c => <option key={c} value={c}>{c === "JKG" || c === "SKG" ? c : `Class ${c}`}</option>)}</select></div>
              )}
              <div className="field"><label>{borrowerType === "student" ? "Select Student (sorted by Roll No)" : "Select Teacher / Staff"}</label><select value={issueForm.studentId} onChange={e => setIssueForm(p => ({ ...p, studentId: e.target.value }))} required><option value="">Choose borrower</option>{filteredBorrowers.map(u => <option key={u._id} value={u._id}>{borrowerType === "student" ? `${u.rollNo || "—"} · ${u.name}` : `${u.department ? `[${u.department}] ` : ""}${u.name}`}</option>)}</select></div>
              <div className="field"><label>Due Date</label><input type="date" value={issueForm.dueDate} onChange={e => setIssueForm(p => ({ ...p, dueDate: e.target.value }))} required /></div>
            </div>
            <div className="form-actions"><button type="submit" className="primary-btn"><BookOpen size={15} /> Issue Book</button></div>
          </form>

          <div className="panel table-panel">
            <div className="table-toolbar"><div><b>Active Issued Books</b><small>{activeIssues.length} active</small></div></div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Book</th><th>Borrower</th><th>Role / Class</th><th>Due Date</th><th>Renewals</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {activeIssues.map(i => (
                    <tr key={i._id}>
                      <td><b>{i.bookId?.title}</b></td>
                      <td>{i.studentId?.name}</td>
                      <td>{borrowerBadge(i.studentId)}</td>
                      <td>{i.dueDate}</td>
                      <td>{i.renewCount || 0} / 2</td>
                      <td><span className={`status-pill ${i.status === "overdue" ? "pending" : "paid"}`}>{i.status}</span></td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="row-action" onClick={() => renewBook(i._id)} disabled={(i.renewCount || 0) >= 2}><RefreshCw size={12} /> Renew</button>
                          <button type="button" className="row-action" onClick={() => { setReturnModal(i); setReturnForm({ condition: "Good", extraCharges: 0, notes: "" }); }}><RotateCcw size={12} /> Return</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {isLibrarian && tab === "fines" && (
        <div className="panel table-panel">
          <div className="table-toolbar"><div><b>Pending, Overdue & Unpaid Fines</b><small>{pendingOrOverdue.length} records</small></div></div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Book</th><th>Borrower</th><th>Status / Condition</th><th>Fine + Charges</th><th>Fine Status</th><th>Action</th></tr></thead>
              <tbody>
                {pendingOrOverdue.map(i => (
                  <tr key={i._id}>
                    <td><b>{i.bookId?.title}</b></td>
                    <td>{i.studentId?.name}</td>
                    <td>{i.status} ({i.condition || "Good"})</td>
                    <td><b>₹{i.totalDue || (i.fineAmount || 0) + (i.extraCharges || 0) || i.lateFine || 0}</b></td>
                    <td><span className={`status-pill ${i.fineStatus === "Paid" ? "paid" : "pending"}`}>{i.fineStatus}</span></td>
                    <td>{i.fineStatus === "Unpaid" ? <button type="button" className="primary-btn" onClick={() => payFine(i._id)}><CheckCircle2 size={13} /> Mark Fine Paid</button> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isLibrarian && tab === "history" && (
        <div className="panel table-panel">
          <div className="table-toolbar"><div><b>Book Return History</b><small>{historyIssues.length} closed</small></div></div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Book</th><th>Borrower</th><th>Returned On</th><th>Condition</th><th>Total Due</th><th>Fine Status</th></tr></thead>
              <tbody>
                {historyIssues.map(i => (
                  <tr key={i._id}>
                    <td><b>{i.bookId?.title}</b></td>
                    <td>{i.studentId?.name}</td>
                    <td>{i.returnDate || "—"}</td>
                    <td>{i.condition || "Good"}</td>
                    <td>₹{i.totalDue || 0}</td>
                    <td><span className={`status-pill ${i.fineStatus === "Unpaid" ? "pending" : "paid"}`}>{i.fineStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!isLibrarian && tab === "mybooks" && (
        <div className="panel table-panel">
          <div className="table-toolbar"><div><b>My Borrowed Books</b><small>{issues.length} records (private to you)</small></div></div>
          {issues.length ? (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Book</th><th>Issued</th><th>Due Date</th><th>Renewals</th><th>Status</th><th>Fine Due</th></tr></thead>
                <tbody>
                  {issues.map(i => (
                    <tr key={i._id}>
                      <td><b>{i.bookId?.title}</b></td>
                      <td>{i.issueDate}</td>
                      <td>{i.dueDate}</td>
                      <td>{i.renewCount || 0} / 2</td>
                      <td><span className={`status-pill ${i.status === "overdue" ? "pending" : "paid"}`}>{i.status}</span></td>
                      <td>₹{i.totalDue || i.lateFine || 0} ({i.fineStatus || "None"})</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><div><BookOpen size={22} /></div><b>No borrowed books</b><p>Books issued to your account will appear here.</p></div>}
        </div>
      )}

      {tab === "catalog" && (
        <>
          {isLibrarian && (
            <form className="panel form-panel" onSubmit={addBook}>
              <div className="panel-heading"><h3>Add Book to Catalog</h3></div>
              <div className="form-grid">
                <div className="field"><label>Title</label><input value={bookForm.title} onChange={e => setBookForm(p => ({ ...p, title: e.target.value }))} required /></div>
                <div className="field"><label>Author</label><input value={bookForm.author} onChange={e => setBookForm(p => ({ ...p, author: e.target.value }))} required /></div>
                <div className="field"><label>ISBN</label><input value={bookForm.isbn} onChange={e => setBookForm(p => ({ ...p, isbn: e.target.value }))} /></div>
                <div className="field"><label>Total Copies</label><input type="number" min="1" value={bookForm.totalCopies} onChange={e => setBookForm(p => ({ ...p, totalCopies: e.target.value }))} required /></div>
              </div>
              <div className="form-actions"><button type="submit" className="primary-btn"><Plus size={15} /> Add Book</button></div>
            </form>
          )}
          <div className="panel table-panel">
            <div className="table-toolbar"><div><b>Library Catalog</b><small>{books.length} titles</small></div></div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Title</th><th>Author</th><th>ISBN</th><th>Available / Total</th>{isLibrarian && <th>Actions</th>}</tr></thead>
                <tbody>
                  {books.map(b => (
                    <tr key={b._id}>
                      <td><b>{b.title}</b></td>
                      <td>{b.author}</td>
                      <td>{b.isbn || "—"}</td>
                      <td>{b.availableCopies} / {b.totalCopies}</td>
                      {isLibrarian && <td><button type="button" className="row-action danger" onClick={async () => { if (!window.confirm("Move book to Trash?")) return; await api.delete(`/library/books/${b._id}`); load(); }}><Trash2 size={12} /> Delete</button></td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
