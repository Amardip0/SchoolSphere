import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Printer, ShieldCheck, ArrowLeft, RefreshCw, IdCard } from "lucide-react";
import { api } from "../api";
import { SCHOOL_INFO, formatPrintDate } from "./LetterheadTemplate";
import { classRank, naturalCompare } from "./TableFilterBar";

const CLASSES = ["All", "JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

function IdCardVisual({ person }) {
  const verifyUrl = `${window.location.origin}/verify-id/${person.cardCode || "PENDING"}`;
  const isStaff = person.role !== "student";
  return (
    <article className="id-card">
      <div className="idc-head">
        <img src={SCHOOL_INFO.logo} alt={SCHOOL_INFO.name} />
        <div>
          <b>{SCHOOL_INFO.name}</b>
          <small>ID CARD · AY {person.academicYear || "2026-27"}</small>
        </div>
      </div>
      <div className="idc-body">
        <div className="idc-avatar">
          {person.photoUrl ? (
            <img src={person.photoUrl} alt={person.name} />
          ) : (
            <span>{(person.name || "U").slice(0, 1).toUpperCase()}</span>
          )}
        </div>
        <h3>{person.name}</h3>
        <span className={`role-pill ${person.role || "student"}`}>
          {isStaff ? person.designation || person.department || person.role : `Class ${person.className || "—"}${person.section ? ` - ${person.section}` : ""}`}
        </span>
        <div className="idc-meta">
          <div><span>Card / Adm ID</span><b>{person.cardCode || person.employeeId || person.admissionNo || "—"}</b></div>
          <div><span>{isStaff ? "Emp ID" : "Roll No."}</span><b>{isStaff ? (person.employeeId || "—") : (person.rollNo || "—")}</b></div>
          <div><span>DOB</span><b>{person.dob ? formatPrintDate(person.dob) : "—"}</b></div>
          <div><span>Blood Group</span><b>{person.bloodGroup || "—"}</b></div>
          <div><span>Phone</span><b>{person.phone || "—"}</b></div>
          <div><span>Emergency</span><b>{person.emergencyContact || person.phone || "—"}</b></div>
        </div>
      </div>
      <div className="idc-foot">
        <div className="idc-addr">{person.address || SCHOOL_INFO.address}</div>
        <div className="idc-qr">
          <QRCodeSVG value={verifyUrl} size={52} level="M" />
        </div>
      </div>
    </article>
  );
}

export function VerifyIdPage({ BrandLogo }) {
  const { cardCode } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/verify-id/${cardCode}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.response?.data?.message || "ID card could not be verified."))
      .finally(() => setLoading(false));
  }, [cardCode]);

  return (
    <div className="public-page" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="site-nav">
        <Link to="/" className="brand-lockup brand-link">
          <BrandLogo size={36} />
          <span>SchoolSphere<span className="brand-dot">.</span></span>
        </Link>
        <Link to="/" className="outline-btn"><ArrowLeft size={14} /> Home</Link>
      </header>
      <main style={{ flex: 1, display: "grid", placeItems: "center", padding: "40px 18px" }}>
        <div className="panel" style={{ maxWidth: 420, width: "100%", padding: 28, textAlign: "center" }}>
          <div className="verify-symbol" style={{ margin: "0 auto 14px" }}><ShieldCheck size={24} /></div>
          <div className="eyebrow">OFFICIAL ID VERIFICATION</div>
          <h2 style={{ margin: "8px 0 6px" }}>Chetwode Crest Academy</h2>
          {loading ? (
            <div className="loading-box"><div className="spinner" />Verifying card…</div>
          ) : error ? (
            <div className="notice error">{error}</div>
          ) : (
            <div className="verify-result">
              <div className={`status-pill ${data.status === "Active" ? "paid" : "pending"}`} style={{ fontSize: 12, padding: "6px 14px", margin: "10px 0 18px" }}>
                {data.status}
              </div>
              <div className="profile-info">
                <div><span>Card Code</span><b>{data.cardCode}</b></div>
                <div><span>Name</span><b>{data.name}</b></div>
                <div><span>Role</span><b style={{ textTransform: "capitalize" }}>{data.role}</b></div>
                {data.className && <div><span>Class</span><b>{data.className}</b></div>}
                <div><span>Academic Year</span><b>{data.academicYear}</b></div>
              </div>
              <p className="muted" style={{ fontSize: 11, marginTop: 16 }}>
                Read-only verification. Private contact details are protected and never displayed publicly.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function IdCardPage({ user }) {
  const isParent = user.role === "parent";
  const isAdminOrTeacher = ["admin", "teacher"].includes(user.role);
  const [roleFilter, setRoleFilter] = useState("student");
  const [classFilter, setClassFilter] = useState("All");
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    if (isParent) {
      setCards([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      if (!isAdminOrTeacher) {
        const res = await api.get("/id-cards/me");
        setCards(res.data && res.data.role !== "parent" ? [res.data] : []);
      } else {
        const params = { role: roleFilter };
        if (roleFilter === "student" && classFilter !== "All") params.className = classFilter;
        const res = await api.get("/id-cards", { params });
        const list = (Array.isArray(res.data) ? res.data : []).filter(p => p.role !== "parent");
        list.sort((a, b) => {
          const cr = classRank(a.className) - classRank(b.className);
          if (roleFilter === "student" && cr !== 0) return cr;
          const rr = naturalCompare(a.rollNo, b.rollNo);
          if (roleFilter === "student" && a.rollNo && b.rollNo && rr !== 0) return rr;
          return naturalCompare(a.name, b.name);
        });
        setCards(list);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load ID cards.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [roleFilter, classFilter]);

  return (
    <div className="content-wrap">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">DIGITAL IDENTITY</div>
          <h1>{isAdminOrTeacher ? "Digital ID Card Generator" : "My Digital ID Card"}</h1>
          <p>Scannable QR code linked to read-only verification. Ready for bulk A4 printing.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="outline-btn" onClick={load}><RefreshCw size={15} /> Refresh</button>
          <button type="button" className="primary-btn" onClick={() => window.print()} disabled={!cards.length}>
            <Printer size={16} /> Print A4 Sheet
          </button>
        </div>
      </div>

      {user.role === "admin" && (
        <div className="panel notices-filter-bar no-print">
          <div className="notices-select-group">
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
              <option value="student">Students</option>
              <option value="teacher">Teaching Staff</option>
              <option value="parent">Parents</option>
            </select>
            {roleFilter === "student" && (
              <select value={classFilter} onChange={e => setClassFilter(e.target.value)}>
                {CLASSES.map(c => <option key={c} value={c}>{c === "All" ? "All Classes" : `Class ${c}`}</option>)}
              </select>
            )}
          </div>
          <small style={{ color: "#64748b", fontWeight: 700 }}>{cards.length} ID cards ready</small>
        </div>
      )}

      {error && <div className="notice error no-print">{error}</div>}
      {loading ? (
        <div className="loading-box"><div className="spinner" />Generating ID cards…</div>
      ) : cards.length ? (
        <div className="id-card-grid">
          {cards.map(person => (
            <IdCardVisual key={person._id || person.id || person.cardCode} person={person} />
          ))}
        </div>
      ) : (
        <div className="panel empty-state no-print">
          <div><IdCard size={24} /></div>
          <b>No ID cards found</b>
          <p>Select a different role or class filter.</p>
        </div>
      )}
    </div>
  );
}
