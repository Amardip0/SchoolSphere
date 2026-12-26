import React, { useEffect, useState } from "react";
import { ArrowUpCircle, Download, Trash2, RotateCcw, Bell, Trophy, FileText, CheckCircle2, XCircle, Printer, AlertTriangle } from "lucide-react";
import { api, apiBaseUrl } from "../api";
import LetterheadTemplate from "./LetterheadTemplate";

const CLASSES = ["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

export default function AdminToolsPage() {
  const [tab, setTab] = useState("promotion");
  const [fromClass, setFromClass] = useState("10");
  const [sourceYear, setSourceYear] = useState("2026-27");
  const [targetYear, setTargetYear] = useState("2027-28");
  const [promoMode, setPromoMode] = useState("auto");
  const [passThreshold, setPassThreshold] = useState(33);
  const [preview, setPreview] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [tcRequests, setTcRequests] = useState([]);
  const [printTc, setPrintTc] = useState(null);
  const [trash, setTrash] = useState({});
  const [logs, setLogs] = useState([]);
  const [schoolInfo, setSchoolInfo] = useState({});
  const [achievements, setAchievements] = useState([]);
  const [achForm, setAchForm] = useState({ title: "", category: "Academic", studentOrTeamName: "", className: "School", year: "2026-27", position: "", description: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadTrash = () => api.get("/admin/trash").then(r => setTrash(r.data)).catch(() => {});
  const loadLogs = () => api.get("/admin/notification-logs").then(r => setLogs(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  const loadTcRequests = () => api.get("/tc-requests").then(r => setTcRequests(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  const loadSchool = () => {
    api.get("/school-info/public").then(r => setSchoolInfo(r.data?.info || {})).catch(() => {});
    api.get("/achievements/public").then(r => setAchievements(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  };

  useEffect(() => {
    if (tab === "trash") loadTrash();
    if (tab === "logs") loadLogs();
    if (tab === "school") loadSchool();
    if (tab === "tc") loadTcRequests();
  }, [tab]);

  const loadPromotion = async () => {
    setError("");
    setNotice("");
    try {
      const res = await api.get("/admin/promotion/preview", {
        params: { fromClass, sourceYear, passThreshold },
      });
      setPreview(res.data);
      if (promoMode === "auto") {
        setSelectedIds(res.data.students.filter(s => s.recommendedAction === "Promote").map(s => s._id));
      } else {
        setSelectedIds(res.data.students.map(s => s._id));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load preview.");
    }
  };

  const runPromotion = async () => {
    if (!preview) return;
    const detained = preview.students.length - selectedIds.length;
    if (!window.confirm(`Run ${promoMode === "auto" ? "Result-Based Auto-Promotion" : "Bulk Promotion"} for Class ${preview.fromClass} → ${preview.toClass}?\n\n• Promote: ${selectedIds.length}\n• Hold Back / Detain: ${detained}`)) return;
    setError("");
    setNotice("");
    try {
      const res = await api.post("/admin/promotion/run", {
        sourceYear,
        targetYear,
        fromClass: preview.fromClass,
        promoteIds: selectedIds,
        totalCount: preview.students.length,
        passThreshold: Number(passThreshold || 33),
        mode: promoMode,
      });
      setNotice(res.data.message);
      setPreview(null);
      setSelectedIds([]);
    } catch (err) {
      setError(err.response?.data?.message || "Promotion failed.");
    }
  };

  const updateTc = async (id, payload, openPrintAfter = false) => {
    setError("");
    setNotice("");
    try {
      const res = await api.patch(`/tc-requests/${id}`, payload);
      setNotice(`TC request updated: ${res.data.status}${res.data.tcRefNo ? ` (${res.data.tcRefNo})` : ""}`);
      loadTcRequests();
      if (openPrintAfter) setPrintTc(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update TC request.");
    }
  };

  const downloadWithAuth = async (url, filename) => {
    try {
      const res = await api.get(url, { responseType: "blob" });
      const blobUrl = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      setError("Export failed.");
    }
  };

  const restoreItem = async (collection, id) => {
    await api.post("/admin/trash/restore", { collection, id });
    setNotice("Record restored.");
    loadTrash();
  };

  const permDelete = async (collection, id) => {
    if (!window.confirm("Permanently delete this record? This cannot be undone.")) return;
    await api.delete("/admin/trash/permanent", { data: { collection, id } });
    setNotice("Record permanently deleted.");
    loadTrash();
  };

  const trashEntries = Object.entries(trash).flatMap(([collection, items]) =>
    (items || []).map(item => ({ collection, ...item })),
  );

  return (
    <div className="content-wrap">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">ADMINISTRATION & GOVERNANCE</div>
          <h1>Admin Tools & System Utilities</h1>
          <p>Auto-promotion by result, TC/withdrawal clearance, full JSON/CSV backups, Trash bin, and alert logs.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className={tab === "promotion" ? "primary-btn" : "outline-btn"} onClick={() => setTab("promotion")}><ArrowUpCircle size={14} /> Promotion</button>
          <button type="button" className={tab === "tc" ? "primary-btn" : "outline-btn"} onClick={() => setTab("tc")}><FileText size={14} /> TC Requests</button>
          <button type="button" className={tab === "backup" ? "primary-btn" : "outline-btn"} onClick={() => setTab("backup")}><Download size={14} /> Backup</button>
          <button type="button" className={tab === "trash" ? "primary-btn" : "outline-btn"} onClick={() => setTab("trash")}><Trash2 size={14} /> Trash Bin</button>
          <button type="button" className={tab === "logs" ? "primary-btn" : "outline-btn"} onClick={() => setTab("logs")}><Bell size={14} /> Alert Logs</button>
          <button type="button" className={tab === "school" ? "primary-btn" : "outline-btn"} onClick={() => setTab("school")}><Trophy size={14} /> School Info & Awards</button>
        </div>
      </div>

      {notice && <div className="notice success no-print">{notice}</div>}
      {error && <div className="notice error no-print">{error}</div>}

      {tab === "promotion" && (
        <div className="panel" style={{ padding: 20 }}>
          <div className="panel-heading" style={{ marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0 }}>Year-End Student Promotion &amp; Rollover</h3>
              <p>Automatically archives academic history, assigns new sequential roll numbers &amp; ID card codes, and maps students to their new class teachers.</p>
            </div>
            <div className="tfb-tabs">
              <button
                type="button"
                className={`tfb-tab ${promoMode === "auto" ? "active" : ""}`}
                onClick={() => {
                  setPromoMode("auto");
                  if (preview) setSelectedIds(preview.students.filter(s => s.recommendedAction === "Promote").map(s => s._id));
                }}
              >
                Check Result &amp; Auto-Promote
              </button>
              <button
                type="button"
                className={`tfb-tab ${promoMode === "manual" ? "active" : ""}`}
                onClick={() => {
                  setPromoMode("manual");
                  if (preview) setSelectedIds(preview.students.map(s => s._id));
                }}
              >
                Manual Bulk
              </button>
            </div>
          </div>
          <div className="bulk-controls" style={{ gridTemplateColumns: "1fr 1fr 1fr 140px" }}>
            <div className="field"><label>Source Academic Year</label><input value={sourceYear} onChange={e => setSourceYear(e.target.value)} /></div>
            <div className="field"><label>From Class</label><select value={fromClass} onChange={e => setFromClass(e.target.value)}>{CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}</select></div>
            <div className="field"><label>Target Academic Year</label><input value={targetYear} onChange={e => setTargetYear(e.target.value)} /></div>
            <div className="field"><label>Pass Threshold %</label><input type="number" min="0" max="100" value={passThreshold} onChange={e => setPassThreshold(e.target.value)} /></div>
          </div>
          <button type="button" className="outline-btn" onClick={loadPromotion}>
            {promoMode === "auto" ? "Check Results & Load Preview" : "Load Students Preview"}
          </button>

          {preview && (
            <div style={{ marginTop: 18 }}>
              <div className="bulk-toolbar" style={{ flexWrap: "wrap", gap: 10 }}>
                <div>
                  <b>Class {preview.fromClass} → {preview.toClass}</b>{" "}
                  <small style={{ color: "#64748b", marginLeft: 8 }}>
                    Pass: {preview.passCount} · Hold Back: {preview.detainCount} · Selected to Promote: {selectedIds.length}/{preview.students.length}
                  </small>
                </div>
                <button type="button" className="primary-btn" onClick={runPromotion}>
                  <ArrowUpCircle size={15} /> {promoMode === "auto" ? "Run Auto-Promotion" : "Run Bulk Promotion"}
                </button>
              </div>
              <div className="bulk-list">
                {preview.students.map(s => {
                  const willPromote = selectedIds.includes(s._id);
                  return (
                    <label key={s._id} className="bulk-row" style={{ cursor: "pointer" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <input
                          type="checkbox"
                          checked={willPromote}
                          onChange={e =>
                            setSelectedIds(prev => (e.target.checked ? [...prev, s._id] : prev.filter(id => id !== s._id)))
                          }
                        />
                        <div>
                          <b>{s.name}</b>
                          <small>
                            Section {s.section || "A"} · Roll {s.rollNo || "—"} · {s.email}
                          </small>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        {s.percentage !== null && s.percentage !== undefined ? (
                          <span className={`status-pill ${s.resultStatus === "Pass" ? "paid" : "overdue"}`}>
                            {s.percentage}% · {s.resultStatus}
                          </span>
                        ) : (
                          <span className="status-pill pending">No Marks</span>
                        )}
                        <span className={`role-pill ${willPromote ? "student" : "parent"}`}>
                          {willPromote ? "Promote" : "Detain / Repeat"}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "tc" && (
        <div>
          {printTc && (
            <div className="modal-backdrop" onMouseDown={() => setPrintTc(null)}>
              <div className="print-modal print-modal-lh panel" role="dialog" aria-modal="true" onMouseDown={e => e.stopPropagation()}>
                <div className="print-modal-head no-print">
                  <button type="button" className="outline-btn" onClick={() => setPrintTc(null)}>Close</button>
                  <button type="button" className="primary-btn" onClick={() => window.print()}><Printer size={15} /> Print Official TC</button>
                </div>
                <LetterheadTemplate
                  refNo={printTc.tcRefNo || "SA/TC/2026-27/DRAFT"}
                  date={printTc.issuedAt || new Date().toISOString().slice(0, 10)}
                  docType="Transfer Certificate (TC)"
                  recipient="To Whom It May Concern"
                  subject={`School Leaving / Transfer Certificate — ${printTc.student?.name || "Student"}`}
                >
                  <div className="print-meta lh-inline-meta">
                    <div><span>Student Name</span><b>{printTc.student?.name || "—"}</b></div>
                    <div><span>Class / Section</span><b>Class {printTc.student?.className || "—"} - {printTc.student?.section || "A"}</b></div>
                    <div><span>Admission No.</span><b>{printTc.student?.admissionNo || "—"}</b></div>
                    <div><span>Date of Birth</span><b>{printTc.student?.dob || "—"}</b></div>
                    <div><span>Reason for Leaving</span><b>{printTc.reason}</b></div>
                    <div><span>TC Reference No.</span><b>{printTc.tcRefNo || "Pending"}</b></div>
                  </div>
                  <p style={{ fontSize: 12, lineHeight: 1.8, color: "#1e293b", marginTop: 14 }}>
                    This is to certify that <b>{printTc.student?.name}</b> (Admission No. <b>{printTc.student?.admissionNo || "—"}</b>) was a bonafide student of Chetwode Crest Academy studying in <b>Class {printTc.student?.className || "—"} ({printTc.student?.academicYear || "2026-27"})</b>.
                    All school fees and library dues have been verified and cleared, and in-person guardian verification has been completed. We wish the student every success in future endeavours.
                  </p>
                </LetterheadTemplate>
              </div>
            </div>
          )}

          <div className="panel table-panel no-print">
            <div className="table-toolbar">
              <div><b>Transfer Certificate (TC) / Withdrawal Requests</b><small>{tcRequests.length} request(s)</small></div>
              <button type="button" className="outline-btn" onClick={loadTcRequests}>Refresh</button>
            </div>
            {tcRequests.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr><th>Student</th><th>Parent &amp; Reason</th><th>Clearance Status</th><th>In-Person Visit</th><th>TC Status</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {tcRequests.map(r => (
                      <tr key={r._id}>
                        <td>
                          <b>{r.student?.name || "Student"}</b>
                          <p className="cell-sub">Class {r.student?.className || "—"}-{r.student?.section || "A"} · {r.student?.admissionNo || "—"}</p>
                        </td>
                        <td>
                          <b>{r.requestedByName || r.requestedBy?.name || "Parent"}</b>
                          <p className="cell-sub">{r.reason}{r.preferredLastDate ? ` · Last Date: ${r.preferredLastDate}` : ""}</p>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <span className={`status-pill ${r.feeCleared ? "paid" : "overdue"}`}>
                              {r.feeCleared ? "Fees Cleared" : `₹${r.pendingFeeAmount} Due`}
                            </span>
                            <span className={`status-pill ${r.libraryCleared ? "paid" : "overdue"}`}>
                              {r.libraryCleared ? "Library Cleared" : `${r.unreturnedBooks} Book(s) / ₹${r.unpaidLibraryFines}`}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className={`status-pill ${r.inPersonVisitStatus === "Completed" ? "paid" : "pending"}`}>
                            {r.inPersonVisitStatus}
                          </span>
                        </td>
                        <td>
                          <span className={`status-pill ${r.status === "Approved & Issued" ? "paid" : r.status === "Rejected" ? "overdue" : "pending"}`}>
                            {r.status}
                          </span>
                          {r.tcRefNo && <p className="cell-sub">{r.tcRefNo}</p>}
                        </td>
                        <td>
                          <div className="row-actions" style={{ flexWrap: "wrap" }}>
                            {r.inPersonVisitStatus !== "Completed" && r.status !== "Approved & Issued" && (
                              <button type="button" className="row-action" onClick={() => updateTc(r._id, { inPersonVisitStatus: "Completed", status: "Pending Visit & Clearance" })}>
                                <CheckCircle2 size={12} /> Visit Completed
                              </button>
                            )}
                            {r.status !== "Approved & Issued" && r.status !== "Rejected" && (
                              <>
                                <button
                                  type="button"
                                  className="primary-btn pay-now-btn"
                                  onClick={() => {
                                    if (!window.confirm(`Approve & Issue official TC for ${r.student?.name}? This will mark the student as Left/Inactive.`)) return;
                                    updateTc(r._id, { status: "Approved & Issued", inPersonVisitStatus: "Completed" }, true);
                                  }}
                                >
                                  Approve &amp; Issue TC
                                </button>
                                <button type="button" className="row-action danger" onClick={() => updateTc(r._id, { status: "Rejected" })}>
                                  <XCircle size={12} /> Reject
                                </button>
                              </>
                            )}
                            {r.status === "Approved & Issued" && (
                              <button type="button" className="row-action" onClick={() => setPrintTc(r)}>
                                <Printer size={12} /> Print TC
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <div><AlertTriangle size={22} /></div>
                <b>No TC requests yet</b>
                <p>Parent withdrawal / Transfer Certificate requests will appear here with live fee &amp; library clearance checks.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "backup" && (
        <div className="panel" style={{ padding: 22 }}>
          <h3 style={{ margin: "0 0 8px" }}>Full Database Backup & CSV Exports</h3>
          <p className="muted" style={{ fontSize: 12, marginBottom: 18 }}>Download an instant snapshot from `{apiBaseUrl}` stored in the `schoolsphere` database.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button type="button" className="primary-btn" onClick={() => downloadWithAuth("/admin/backup/json", `schoolsphere-backup-${new Date().toISOString().slice(0, 10)}.json`)}>
              <Download size={15} /> Full JSON Backup
            </button>
            {["students", "fees", "attendance", "results", "notices"].map(mod => (
              <button key={mod} type="button" className="outline-btn" onClick={() => downloadWithAuth(`/admin/backup/csv/${mod}`, `schoolsphere-${mod}.csv`)}>
                <Download size={14} /> Export {mod[0].toUpperCase() + mod.slice(1)} CSV
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "trash" && (
        <div className="panel table-panel">
          <div className="table-toolbar"><div><b>Trash / Recycle Bin</b><small>{trashEntries.length} soft-deleted records</small></div></div>
          {trashEntries.length ? (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Collection</th><th>Record</th><th>Deleted At</th><th>Actions</th></tr></thead>
                <tbody>
                  {trashEntries.map(item => (
                    <tr key={`${item.collection}-${item._id}`}>
                      <td><span className="nbc-cat">{item.collection}</span></td>
                      <td><b>{item.name || item.title || item.routeNumber || item._id}</b><p className="cell-sub">{item.email || item.driverName || item.refNo || ""}</p></td>
                      <td>{item.deletedAt ? new Date(item.deletedAt).toLocaleString() : "—"}</td>
                      <td>
                        <div className="row-actions">
                          <button type="button" className="row-action" onClick={() => restoreItem(item.collection, item._id)}><RotateCcw size={12} /> Restore</button>
                          <button type="button" className="row-action danger" onClick={() => permDelete(item.collection, item._id)}><Trash2 size={12} /> Delete Forever</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><div><Trash2 size={22} /></div><b>Trash is empty</b><p>Soft-deleted users, fees, notices, bus routes, and books appear here.</p></div>}
        </div>
      )}

      {tab === "school" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <form
            className="panel form-panel"
            style={{ marginBottom: 0 }}
            onSubmit={async e => {
              e.preventDefault();
              try {
                await api.put("/school-info", schoolInfo);
                setNotice("School affiliation & disclosure info saved.");
                loadSchool();
              } catch (err) {
                setError(err.response?.data?.message || "Save failed.");
              }
            }}
          >
            <div className="panel-heading"><h3>Board, Affiliation & Disclosure Info</h3></div>
            <div className="form-grid">
              <div className="field"><label>Board</label><input value={schoolInfo.board || ""} onChange={e => setSchoolInfo(p => ({ ...p, board: e.target.value }))} /></div>
              <div className="field"><label>Affiliation No.</label><input value={schoolInfo.affiliationNo || ""} onChange={e => setSchoolInfo(p => ({ ...p, affiliationNo: e.target.value }))} /></div>
              <div className="field"><label>School Code</label><input value={schoolInfo.schoolCode || ""} onChange={e => setSchoolInfo(p => ({ ...p, schoolCode: e.target.value }))} /></div>
              <div className="field"><label>UDISE Code</label><input value={schoolInfo.udiseCode || ""} onChange={e => setSchoolInfo(p => ({ ...p, udiseCode: e.target.value }))} /></div>
              <div className="field"><label>Admissions Status</label><select value={String(schoolInfo.admissionsOpen !== false)} onChange={e => setSchoolInfo(p => ({ ...p, admissionsOpen: e.target.value === "true" }))}><option value="true">Open</option><option value="false">Closed</option></select></div>
              <div className="field"><label>Contact Email</label><input value={schoolInfo.contactEmail || ""} onChange={e => setSchoolInfo(p => ({ ...p, contactEmail: e.target.value }))} /></div>
              <div className="field field-wide"><label>Principal Welcome Message</label><textarea rows="3" value={schoolInfo.principalMessage || ""} onChange={e => setSchoolInfo(p => ({ ...p, principalMessage: e.target.value }))} /></div>
            </div>
            <div className="form-actions"><button type="submit" className="primary-btn">Save School Info</button></div>
          </form>

          <form
            className="panel form-panel"
            style={{ marginBottom: 0 }}
            onSubmit={async e => {
              e.preventDefault();
              try {
                await api.post("/achievements", achForm);
                setNotice("Achievement added.");
                setAchForm({ title: "", category: "Academic", studentOrTeamName: "", className: "School", year: "2026-27", position: "", description: "" });
                loadSchool();
              } catch (err) {
                setError(err.response?.data?.message || "Could not add achievement.");
              }
            }}
          >
            <div className="panel-heading"><h3>Add School Achievement / Award</h3></div>
            <div className="form-grid">
              <div className="field"><label>Title</label><input value={achForm.title} onChange={e => setAchForm(p => ({ ...p, title: e.target.value }))} required /></div>
              <div className="field"><label>Category</label><select value={achForm.category} onChange={e => setAchForm(p => ({ ...p, category: e.target.value }))}>{["Academic", "Sports", "Cultural", "Olympiad", "Award", "Infrastructure"].map(c => <option key={c}>{c}</option>)}</select></div>
              <div className="field"><label>Student / Team</label><input value={achForm.studentOrTeamName} onChange={e => setAchForm(p => ({ ...p, studentOrTeamName: e.target.value }))} /></div>
              <div className="field"><label>Position / Honor</label><input value={achForm.position} onChange={e => setAchForm(p => ({ ...p, position: e.target.value }))} placeholder="1st Place / Gold Medalist" /></div>
              <div className="field"><label>Year</label><input value={achForm.year} onChange={e => setAchForm(p => ({ ...p, year: e.target.value }))} /></div>
              <div className="field field-wide"><label>Description</label><textarea rows="2" value={achForm.description} onChange={e => setAchForm(p => ({ ...p, description: e.target.value }))} /></div>
            </div>
            <div className="form-actions"><button type="submit" className="primary-btn">Add Achievement</button></div>
          </form>

          <div className="panel table-panel">
            <div className="table-toolbar"><div><b>Achievements List</b><small>{achievements.length} items</small></div></div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Title</th><th>Category</th><th>Winner</th><th>Year</th><th>Action</th></tr></thead>
                <tbody>
                  {achievements.map(a => (
                    <tr key={a._id}>
                      <td><b>{a.title}</b></td>
                      <td><span className="nbc-cat">{a.category}</span></td>
                      <td>{a.studentOrTeamName}</td>
                      <td>{a.year}</td>
                      <td><button type="button" className="row-action danger" onClick={async () => { await api.delete(`/achievements/${a._id}`); loadSchool(); }}><Trash2 size={12} /> Delete</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "logs" && (
        <div className="panel table-panel">
          <div className="table-toolbar"><div><b>Alert Delivery Logs (In-App / Email / SMS / WhatsApp)</b><small>{logs.length} recent logs</small></div></div>
          {logs.length ? (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Channel</th><th>Recipient</th><th>Event</th><th>Message</th><th>Status</th><th>When</th></tr></thead>
                <tbody>
                  {logs.map(l => (
                    <tr key={l._id}>
                      <td><span className="nbc-cat">{l.channel}</span></td>
                      <td>{l.recipient}</td>
                      <td>{l.event}</td>
                      <td style={{ whiteSpace: "normal", maxWidth: 260 }}>{l.message}</td>
                      <td><span className={`status-pill ${l.status === "sent" ? "paid" : "pending"}`}>{l.status}</span></td>
                      <td>{new Date(l.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><div><Bell size={22} /></div><b>No alert logs yet</b><p>Alerts triggered for absent students, fees, and feedback updates are logged here.</p></div>}
        </div>
      )}
    </div>
  );
}
