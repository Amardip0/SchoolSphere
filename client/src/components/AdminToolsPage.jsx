import React, { useEffect, useState } from "react";
import { ArrowUpCircle, Download, Trash2, RotateCcw, Bell } from "lucide-react";
import { api, apiBaseUrl } from "../api";

const CLASSES = ["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

export default function AdminToolsPage() {
  const [tab, setTab] = useState("promotion");
  const [fromClass, setFromClass] = useState("10");
  const [sourceYear, setSourceYear] = useState("2026-27");
  const [targetYear, setTargetYear] = useState("2027-28");
  const [preview, setPreview] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [trash, setTrash] = useState({});
  const [logs, setLogs] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadTrash = () => api.get("/admin/trash").then(r => setTrash(r.data)).catch(() => {});
  const loadLogs = () => api.get("/admin/notification-logs").then(r => setLogs(Array.isArray(r.data) ? r.data : [])).catch(() => {});

  useEffect(() => {
    if (tab === "trash") loadTrash();
    if (tab === "logs") loadLogs();
  }, [tab]);

  const loadPromotion = async () => {
    setError("");
    setNotice("");
    try {
      const res = await api.get("/admin/promotion/preview", { params: { fromClass, sourceYear } });
      setPreview(res.data);
      setSelectedIds(res.data.students.map(s => s._id));
    } catch (err) {
      setError(err.response?.data?.message || "Could not load preview.");
    }
  };

  const runPromotion = async () => {
    if (!preview || !selectedIds.length) return;
    if (!window.confirm(`Promote ${selectedIds.length} student(s) from Class ${preview.fromClass} to ${preview.toClass}?`)) return;
    try {
      const res = await api.post("/admin/promotion/run", {
        sourceYear,
        targetYear,
        fromClass: preview.fromClass,
        promoteIds: selectedIds,
        totalCount: preview.students.length,
      });
      setNotice(res.data.message);
      setPreview(null);
    } catch (err) {
      setError(err.response?.data?.message || "Promotion failed.");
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
      <div className="page-heading">
        <div>
          <div className="eyebrow">ADMINISTRATION & GOVERNANCE</div>
          <h1>Admin Tools & System Utilities</h1>
          <p>Year-end student promotion, full JSON/CSV backups, soft-delete Trash bin, and alert delivery logs.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className={tab === "promotion" ? "primary-btn" : "outline-btn"} onClick={() => setTab("promotion")}><ArrowUpCircle size={14} /> Promotion</button>
          <button type="button" className={tab === "backup" ? "primary-btn" : "outline-btn"} onClick={() => setTab("backup")}><Download size={14} /> Backup</button>
          <button type="button" className={tab === "trash" ? "primary-btn" : "outline-btn"} onClick={() => setTab("trash")}><Trash2 size={14} /> Trash Bin</button>
          <button type="button" className={tab === "logs" ? "primary-btn" : "outline-btn"} onClick={() => setTab("logs")}><Bell size={14} /> Alert Logs</button>
        </div>
      </div>

      {notice && <div className="notice success">{notice}</div>}
      {error && <div className="notice error">{error}</div>}

      {tab === "promotion" && (
        <div className="panel" style={{ padding: 20 }}>
          <h3 style={{ margin: "0 0 12px" }}>Year-End Bulk Student Promotion</h3>
          <div className="bulk-controls">
            <div className="field"><label>Source Academic Year</label><input value={sourceYear} onChange={e => setSourceYear(e.target.value)} /></div>
            <div className="field"><label>From Class</label><select value={fromClass} onChange={e => setFromClass(e.target.value)}>{CLASSES.map(c => <option key={c} value={c}>Class {c}</option>)}</select></div>
            <div className="field"><label>Target Academic Year</label><input value={targetYear} onChange={e => setTargetYear(e.target.value)} /></div>
          </div>
          <button type="button" className="outline-btn" onClick={loadPromotion}>Load Students Preview</button>

          {preview && (
            <div style={{ marginTop: 18 }}>
              <div className="bulk-toolbar">
                <b>Promoting {preview.fromClass} → {preview.toClass} ({selectedIds.length}/{preview.students.length} selected)</b>
                <button type="button" className="primary-btn" onClick={runPromotion}>Run Bulk Promotion</button>
              </div>
              <div className="bulk-list">
                {preview.students.map(s => (
                  <label key={s._id} className="bulk-row" style={{ cursor: "pointer" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s._id)}
                        onChange={e =>
                          setSelectedIds(prev => (e.target.checked ? [...prev, s._id] : prev.filter(id => id !== s._id)))
                        }
                      />
                      <div><b>{s.name}</b><small>{s.email} · {s.academicYear || sourceYear}</small></div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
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
