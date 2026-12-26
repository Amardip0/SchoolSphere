import React from "react";
import OfficialSignAndStamp from "./OfficialSignAndStamp";

export const SCHOOL_INFO = {
  name: "Chetwode Crest Academy",
  motto: "Vidya · Anushasan · Seva",
  tagline: "Vidya · Anushasan · Seva — Excellence in Knowledge, Discipline & Service",
  affiliation: "Affiliation No.: CBSE/CCA/2026-0412 · Reg. No.: EDU-2001-8841",
  address: "Chetwode Crest Academy, Sahastradhara Road, Near Kulhan, Dehradun, Uttarakhand – 248001, India",
  phone: "+91 135 278 4500",
  email: "school@amardip.me",
  website: "https://school.amardip.me",
  logo: "/logo-crest.png",
};

export function formatPrintDate(value) {
  if (!value) return new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function LetterheadTemplate({
  refNo = "CCA/2026-27/001",
  date,
  docType = "Official Document",
  recipient,
  subject,
  body,
  children,
  signatoryName = "Dr. Meera Patel",
  signatoryTitle = "Principal, Chetwode Crest Academy",
  className = "",
}) {
  return (
    <article className={`letterhead-sheet ${className}`}>
      <img src={SCHOOL_INFO.logo} alt="" className="lh-watermark" aria-hidden="true" style={{ objectFit: "contain" }} />

      <header className="lh-header">
        <div className="lh-brand-row">
          <img src={SCHOOL_INFO.logo} alt={SCHOOL_INFO.name} className="lh-logo" style={{ objectFit: "contain" }} />
          <div className="lh-brand-text">
            <h1 style={{ color: "#0f2140" }}>{SCHOOL_INFO.name}</h1>
            <p className="lh-tagline" style={{ color: "#7f1d1d", fontWeight: 700, letterSpacing: "0.08em" }}>{SCHOOL_INFO.motto}</p>
            <p className="lh-affiliation">{SCHOOL_INFO.affiliation}</p>
          </div>
        </div>
        <div className="lh-contact-top">
          <span>{SCHOOL_INFO.address}</span>
          <span>Ph: {SCHOOL_INFO.phone} · {SCHOOL_INFO.email} · {SCHOOL_INFO.website}</span>
        </div>
      </header>

      <div className="lh-divider" />

      <div className="lh-meta-bar">
        <div><strong>Ref. No.:</strong> {refNo}</div>
        <div className="lh-doc-pill">{docType}</div>
        <div><strong>Date:</strong> {formatPrintDate(date)}</div>
      </div>

      <div className="lh-content">
        {recipient && (
          <div className="lh-recipient">
            <strong>To,</strong>
            <div>{recipient}</div>
          </div>
        )}

        {subject && (
          <div className="lh-subject">
            <strong>Subject:</strong> {subject}
          </div>
        )}

        {children ? (
          children
        ) : (
          <div className="lh-body">
            {String(body || "")
              .split(/\n{2,}/)
              .filter(Boolean)
              .map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
          </div>
        )}
      </div>

      <footer className="lh-footer">
        <OfficialSignAndStamp
          show={true}
          principalName={signatoryName}
          designation={signatoryTitle}
        />
        <div className="lh-footer-strip">
          <span>{SCHOOL_INFO.name} · {SCHOOL_INFO.website}</span>
          <span>System-generated official document</span>
        </div>
      </footer>
    </article>
  );
}
