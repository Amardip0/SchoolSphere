import React, { useEffect, useState } from "react";
import { Bus, Phone, MapPin, Plus, Trash2, CheckCircle2, RefreshCw } from "lucide-react";
import { api } from "../api";

export default function TransportPage({ user }) {
  const isAdmin = user.role === "admin";
  const isStudentOrParent = ["student", "parent"].includes(user.role);
  const [routes, setRoutes] = useState([]);
  const [myRoutes, setMyRoutes] = useState([]);
  const [students, setStudents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ routeNumber: "", busNumber: "", driverName: "", driverPhone: "", attendantName: "", monthlyFee: 1200, stopsText: "" });
  const [assign, setAssign] = useState({ studentId: "", busRouteId: "", busStop: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const r = await api.get("/transport/routes");
      setRoutes(Array.isArray(r.data) ? r.data : []);
      if (isStudentOrParent) {
        const mr = await api.get("/transport/my-route");
        setMyRoutes(Array.isArray(mr.data) ? mr.data : []);
      }
      if (isAdmin) {
        const st = await api.get("/users?role=student");
        setStudents(Array.isArray(st.data) ? st.data : []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load transport data.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createRoute = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    const stops = form.stopsText
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        const [stopName, pickupTime, dropTime] = line.split("|").map(s => (s || "").trim());
        return { stopName, pickupTime: pickupTime || "", dropTime: dropTime || "" };
      });
    try {
      await api.post("/transport/routes", { ...form, stops, monthlyFee: Number(form.monthlyFee || 0) });
      setNotice("Bus route added.");
      setShowForm(false);
      setForm({ routeNumber: "", busNumber: "", driverName: "", driverPhone: "", attendantName: "", monthlyFee: 1200, stopsText: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not create route.");
    }
  };

  const assignStudent = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/transport/assign", assign);
      setNotice("Student transport updated.");
      setAssign({ studentId: "", busRouteId: "", busStop: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not assign student.");
    }
  };

  const deleteRoute = async id => {
    if (!window.confirm("Move this bus route to Trash?")) return;
    await api.delete(`/transport/routes/${id}`);
    setNotice("Route moved to Trash.");
    load();
  };

  return (
    <div className="content-wrap">
      <div className="page-heading">
        <div>
          <div className="eyebrow">CAMPUS TRANSPORT</div>
          <h1>Bus Routes & Transport</h1>
          <p>{isStudentOrParent ? "View your assigned bus, stop timings, and driver contact." : "Manage school buses, stops, drivers, and student assignments."}</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="outline-btn" onClick={load}><RefreshCw size={15} /> Refresh</button>
          {isAdmin && (
            <button type="button" className="primary-btn" onClick={() => setShowForm(!showForm)}>
              <Plus size={16} /> Add Route
            </button>
          )}
        </div>
      </div>

      {notice && <div className="notice success">{notice}</div>}
      {error && <div className="notice error">{error}</div>}

      {isStudentOrParent && (
        <div className="panel" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ margin: "0 0 12px" }}>My Assigned Transport</h3>
          {myRoutes.length ? myRoutes.map(item => (
            <div key={item._id} className="transport-my-card">
              <div className="stat-icon blue"><Bus size={22} /></div>
              <div style={{ flex: 1 }}>
                <b>{item.busRouteId.routeNumber} · Bus {item.busRouteId.busNumber}</b>
                <p style={{ margin: "4px 0", fontSize: 12, color: "#64748b" }}>
                  <MapPin size={13} /> Stop: <strong>{item.busStop || "Assigned"}</strong> · Driver: <strong>{item.busRouteId.driverName}</strong>
                </p>
              </div>
              <a href={`tel:${item.busRouteId.driverPhone}`} className="primary-btn">
                <Phone size={14} /> {item.busRouteId.driverPhone}
              </a>
            </div>
          )) : (
            <p className="muted" style={{ margin: 0, fontSize: 12 }}>No bus route assigned yet. Contact the school office to opt into transport.</p>
          )}
        </div>
      )}

      {showForm && isAdmin && (
        <form className="panel form-panel" onSubmit={createRoute}>
          <div className="panel-heading"><h3>Add Bus Route</h3></div>
          <div className="form-grid">
            <div className="field"><label>Route Number</label><input value={form.routeNumber} onChange={e => setForm(p => ({ ...p, routeNumber: e.target.value }))} placeholder="Route 1" required /></div>
            <div className="field"><label>Bus Number</label><input value={form.busNumber} onChange={e => setForm(p => ({ ...p, busNumber: e.target.value }))} placeholder="GJ-01-AB-1234" required /></div>
            <div className="field"><label>Driver Name</label><input value={form.driverName} onChange={e => setForm(p => ({ ...p, driverName: e.target.value }))} required /></div>
            <div className="field"><label>Driver Phone</label><input value={form.driverPhone} onChange={e => setForm(p => ({ ...p, driverPhone: e.target.value }))} required /></div>
            <div className="field"><label>Attendant Name</label><input value={form.attendantName} onChange={e => setForm(p => ({ ...p, attendantName: e.target.value }))} /></div>
            <div className="field"><label>Monthly Fee (₹)</label><input type="number" min="0" value={form.monthlyFee} onChange={e => setForm(p => ({ ...p, monthlyFee: e.target.value }))} /></div>
            <div className="field field-wide">
              <label>Stops (one per line: Stop Name | Pickup | Drop)</label>
              <textarea rows="4" value={form.stopsText} onChange={e => setForm(p => ({ ...p, stopsText: e.target.value }))} placeholder={"Main Circle | 07:30 AM | 02:30 PM\nCity Square | 07:45 AM | 02:15 PM"} />
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="outline-btn" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="submit" className="primary-btn"><CheckCircle2 size={15} /> Save Route</button>
          </div>
        </form>
      )}

      {isAdmin && (
        <form className="panel form-panel" onSubmit={assignStudent}>
          <div className="panel-heading"><h3>Assign Student to Bus Route</h3></div>
          <div className="bulk-controls">
            <div className="field">
              <label>Student</label>
              <select value={assign.studentId} onChange={e => setAssign(p => ({ ...p, studentId: e.target.value }))} required>
                <option value="">Select student</option>
                {students.map(s => <option key={s.id || s._id} value={s.id || s._id}>{s.name} · Class {s.className || "—"}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Bus Route</label>
              <select value={assign.busRouteId} onChange={e => setAssign(p => ({ ...p, busRouteId: e.target.value }))} required>
                <option value="">Select route</option>
                {routes.map(r => <option key={r._id} value={r._id}>{r.routeNumber} ({r.busNumber})</option>)}
              </select>
            </div>
            <div className="field">
              <label>Stop Name</label>
              <input value={assign.busStop} onChange={e => setAssign(p => ({ ...p, busStop: e.target.value }))} placeholder="e.g. Main Circle" required />
            </div>
          </div>
          <div className="form-actions"><button type="submit" className="primary-btn">Assign Transport</button></div>
        </form>
      )}

      <div className="panel table-panel">
        <div className="table-toolbar"><div><b>Active Bus Routes</b><small>{routes.length} routes</small></div></div>
        {routes.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Route</th><th>Bus No.</th><th>Driver</th><th>Stops & Timings</th><th>Fee / mo</th>{isAdmin && <th>Actions</th>}</tr>
              </thead>
              <tbody>
                {routes.map(r => (
                  <tr key={r._id}>
                    <td><b>{r.routeNumber}</b></td>
                    <td>{r.busNumber}</td>
                    <td><b>{r.driverName}</b><p className="cell-sub"><a href={`tel:${r.driverPhone}`}>{r.driverPhone}</a></p></td>
                    <td style={{ whiteSpace: "normal", minWidth: 220 }}>
                      {(r.stops || []).length
                        ? r.stops.map((st, idx) => <div key={idx} style={{ fontSize: 10 }}>{st.stopName} ({st.pickupTime} / {st.dropTime})</div>)
                        : "—"}
                    </td>
                    <td>₹{Number(r.monthlyFee || 0).toLocaleString("en-IN")}</td>
                    {isAdmin && (
                      <td><button type="button" className="row-action danger" onClick={() => deleteRoute(r._id)}><Trash2 size={12} /> Delete</button></td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state"><div><Bus size={24} /></div><b>No bus routes yet</b><p>Add school bus routes and stops to manage student transport.</p></div>
        )}
      </div>
    </div>
  );
}
