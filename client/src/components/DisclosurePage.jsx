import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Printer, ShieldCheck, FileText } from "lucide-react";
import { api } from "../api";

export default function DisclosurePage({ BrandLogo }) {
  const [data, setData] = useState({ info: {}, liveCounts: {} });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/school-info/public")
      .then(res => setData(res.data || { info: {}, liveCounts: {} }))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const info = data.info || {};
  const counts = data.liveCounts || {};

  return (
    <div className="school-site">
      <header className="site-nav no-print">
        <Link to="/" className="brand-lockup brand-link">
          <BrandLogo size={38} />
          <span>SchoolSphere<span className="brand-dot">.</span></span>
        </Link>
        <nav className="site-links">
          <Link to="/">Home</Link>
          <Link to="/faculty">Faculty</Link>
          <Link to="/achievements">Achievements</Link>
          <Link to="/disclosure" style={{ color: "#6958d9" }}>Disclosure</Link>
          <Link to="/notices">Notices</Link>
        </nav>
        <div className="site-nav-actions">
          <button type="button" className="outline-btn" onClick={() => window.print()}><Printer size={14} /> Print</button>
          <Link to="/login" className="primary-btn">Portal Sign In <ArrowUpRight size={15} /></Link>
        </div>
      </header>

      <section className="notices-hero no-print">
        <div className="site-container">
          <Link to="/" className="back-btn" style={{ color: "#c4b5fd", background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.16)", marginBottom: 18 }}>
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <div className="eyebrow" style={{ color: "#a7f3d0" }}>BOARD, AFFILIATION & COMPLIANCE</div>
          <h1>Mandatory Public Disclosure</h1>
          <p>Transparent institutional, affiliation, safety certificate, infrastructure, and faculty summary for Chetwode Crest Academy.</p>
        </div>
      </section>

      <main className="site-container notices-main">
        {loading ? (
          <div className="loading-box"><div className="spinner" />Loading disclosure records…</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <section className="panel table-panel">
              <div className="table-toolbar"><div><b>A. General & Affiliation Information</b><small>Board compliance details</small></div><ShieldCheck size={18} style={{ color: "#059669" }} /></div>
              <table>
                <tbody>
                  {[
                    ["Name of the School", info.schoolName || "Chetwode Crest Academy"],
                    ["Board / Affiliation", info.board || "CBSE (Central Board of Secondary Education)"],
                    ["Affiliation Number", info.affiliationNo || "—"],
                    ["School Code", info.schoolCode || "—"],
                    ["UDISE Code", info.udiseCode || "—"],
                    ["Affiliation Status & Validity", `${info.affiliationStatus || "—"} (${info.validity || "—"})`],
                    ["Trust / Society Name", info.trustName || "—"],
                    ["Principal", info.principalName || "Dr. Meera Patel"],
                    ["Medium & Streams", `${info.medium || "English"} · ${(info.streams || ["Science", "Commerce", "Arts"]).join(", ")}`],
                    ["Official Contact", `${info.contactEmail || "school@amardip.me"} · ${info.contactPhone || "—"}`],
                    ["Campus Address", info.address || "—"],
                  ].map(([k, v]) => (
                    <tr key={k}><td style={{ width: "34%" }}><b>{k}</b></td><td>{v}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="panel table-panel">
              <div className="table-toolbar"><div><b>B. School Infrastructure & Staff Summary</b><small>Live campus capacity</small></div></div>
              <table>
                <tbody>
                  {[
                    ["Total Campus Area", info.campusArea || "4.5 Acres"],
                    ["Total Classrooms", `${info.classrooms || 42} (incl. ${info.smartClasses || 28} Smart Classes)`],
                    ["Laboratories", (info.labs || []).join(", ") || "Physics, Chemistry, Biology, Computer, Robotics"],
                    ["Library Books", `${Number(info.libraryBooksCount || 15000).toLocaleString("en-IN")}+ Volumes`],
                    ["Sports Ground", info.sportsGround || "Multi-Sport Complex"],
                    ["Active Faculty (Live DB)", `${counts.teacherCount ?? "—"} Qualified Educators`],
                    ["Enrolled Students (Live DB)", `${counts.studentCount ?? "—"} Students (JKG – Class 12)`],
                  ].map(([k, v]) => (
                    <tr key={k}><td style={{ width: "34%" }}><b>{k}</b></td><td>{v}</td></tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="panel table-panel">
              <div className="table-toolbar"><div><b>C. Mandatory Documents & Safety Certificates</b><small>Public compliance documents</small></div></div>
              <div className="table-scroll">
                <table>
                  <thead><tr><th>Document / Certificate</th><th>Category</th><th>Ref. No.</th><th>Valid Till</th><th>Link</th></tr></thead>
                  <tbody>
                    {(info.documents || []).map((doc, idx) => (
                      <tr key={idx}>
                        <td><b>{doc.title}</b></td>
                        <td><span className="nbc-cat">{doc.category}</span></td>
                        <td>{doc.refNo || "—"}</td>
                        <td>{doc.validTill || "—"}</td>
                        <td><Link to={doc.fileUrl || "/notices"} className="row-action"><FileText size={12} /> View</Link></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
