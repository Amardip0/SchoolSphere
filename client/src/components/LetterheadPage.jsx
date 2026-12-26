import React, { useEffect, useState } from "react";
import { Printer, Save, Trash2, Eye, FileText, RefreshCw } from "lucide-react";
import { api } from "../api";
import LetterheadTemplate from "./LetterheadTemplate";

const LETTER_TYPES = [
  "General Notice",
  "Official Circular",
  "Bonafide",
  "Warning/Memo",
  "Invitation",
  "TC Certificate",
  "Custom Letter",
];

const TEMPLATES = {
  "General Notice": {
    recipient: "All Students, Parents & Staff",
    subject: "Important Campus Notice",
    body: "Dear Students and Parents,\n\nThis is to inform you about an important upcoming schedule update at Chetwode Crest Academy. All students are requested to follow the revised timings strictly.\n\nFor any queries, please contact the school administrative office during working hours.",
  },
  "Official Circular": {
    recipient: "All Teaching & Non-Teaching Staff",
    subject: "Monthly Academic Review Meeting",
    body: "All faculty members are informed that the monthly academic review meeting will be held in the conference hall this Saturday at 11:00 AM.\n\nPlease bring your updated syllabus tracker, attendance registers, and assessment records.",
  },
  Bonafide: {
    recipient: "To Whom It May Concern",
    subject: "Bonafide Student Certificate",
    body: "This is to certify that [Student Name], son/daughter of [Parent Name], is a bonafide student of Chetwode Crest Academy currently studying in Class [Grade] for the academic session 2026–27.\n\nTo the best of our knowledge, their conduct and character are good. This certificate is issued upon request for official purpose.",
  },
  "TC Certificate": {
    recipient: "To Whom It May Concern",
    subject: "Transfer Certificate Confirmation",
    body: "This is to certify that [Student Name] (Admission No. [SS-2026-XXXX]) was enrolled at Chetwode Crest Academy in Class [Grade] during the academic year 2026–27 and has cleared all school dues.\n\nWe wish them continued success in all future academic endeavors.",
  },
  "Warning/Memo": {
    recipient: "Parent / Guardian of [Student Name]",
    subject: "Attendance & Conduct Advisory",
    body: "It has come to the notice of the school administration that your ward has recorded repeated absences during the current term.\n\nYou are kindly requested to meet the Principal or Class Teacher within three working days to discuss how we can support your child's progress.",
  },
  Invitation: {
    recipient: "Esteemed Parents & Well-Wishers",
    subject: "Invitation — Annual Day Celebration 2026",
    body: "We warmly invite you and your family to join us for the Annual Day Celebration at the Chetwode Crest Academy Auditorium.\n\nYour encouraging presence will inspire our students as they showcase their talent in academics, culture, and sports.",
  },
  "Custom Letter": {
    recipient: "To Whom It May Concern",
    subject: "",
    body: "",
  },
};

export default function LetterheadPage({ user }) {
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    type: "Official Circular",
    date: today,
    recipient: TEMPLATES["Official Circular"].recipient,
    subject: TEMPLATES["Official Circular"].subject,
    body: TEMPLATES["Official Circular"].body,
    signatoryName: "Dr. Meera Patel",
    signatoryTitle: "Principal, Chetwode Crest Academy",
    academicYear: "2026-27",
  });
  const [refNo, setRefNo] = useState("SA/2026-27/001");
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [nextRes, listRes] = await Promise.all([
        api.get("/letters/next-ref"),
        api.get("/letters"),
      ]);
      setRefNo(nextRes.data.refNo || "SA/2026-27/001");
      setHistory(Array.isArray(listRes.data) ? listRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load letterhead records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleTypeChange = nextType => {
    const tpl = TEMPLATES[nextType];
    setForm(prev => ({
      ...prev,
      type: nextType,
      recipient: tpl ? tpl.recipient : prev.recipient,
      subject: tpl ? tpl.subject : prev.subject,
      body: tpl ? tpl.body : prev.body,
    }));
  };

  const handleSave = async event => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await api.post("/letters", form);
      setRefNo(res.data.refNo);
      setNotice(`Letter issued and saved with Ref. No. ${res.data.refNo}.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save letter.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async id => {
    if (!window.confirm("Delete this issued letter record?")) return;
    try {
      await api.delete(`/letters/${id}`);
      setNotice("Letter record deleted.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete letter.");
    }
  };

  const loadPastLetter = item => {
    setRefNo(item.refNo);
    setForm({
      type: item.type || "Official Circular",
      date: item.date || today,
      recipient: item.recipient || "",
      subject: item.subject || "",
      body: item.body || "",
      signatoryName: item.signatoryName || "Dr. Meera Patel",
      signatoryTitle: item.signatoryTitle || "Principal, Chetwode Crest Academy",
      academicYear: item.academicYear || "2026-27",
    });
    setNotice(`Loaded ${item.refNo} for viewing or re-printing.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="content-wrap letterhead-module">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">OFFICIAL DOCUMENTS · {user?.name?.toUpperCase() || "ADMIN"}</div>
          <h1>School Letterhead & Letter Pad</h1>
          <p>Draft, issue, save, and print official Chetwode Crest Academy letters on a clean A4 letterhead.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="outline-btn" onClick={loadData}>
            <RefreshCw size={15} /> Refresh
          </button>
          <button type="button" className="primary-btn" onClick={() => window.print()}>
            <Printer size={16} /> Print / Download PDF
          </button>
        </div>
      </div>

      {notice && <div className="notice success no-print">{notice}</div>}
      {error && <div className="notice error no-print">{error}</div>}

      <div className="lh-builder-grid">
        <form className="panel lh-form-panel no-print" onSubmit={handleSave}>
          <div className="panel-heading">
            <div>
              <h3>Compose Official Letter</h3>
              <p>Next Ref. No.: <strong>{refNo}</strong></p>
            </div>
          </div>

          <div className="lh-form-fields">
            <div className="field">
              <label>Letter Type</label>
              <select value={form.type} onChange={e => handleTypeChange(e.target.value)}>
                {LETTER_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="field">
              <label>Date</label>
              <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} required />
            </div>

            <div className="field field-wide">
              <label>Recipient (To)</label>
              <input value={form.recipient} onChange={e => setForm(p => ({ ...p, recipient: e.target.value }))} placeholder="e.g., All Students & Parents" required />
            </div>

            <div className="field field-wide">
              <label>Subject</label>
              <input value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} placeholder="Enter letter subject" required />
            </div>

            <div className="field field-wide">
              <label>Letter Body (leave a blank line between paragraphs)</label>
              <textarea rows="8" value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Write the official letter content here…" required />
            </div>

            <div className="field">
              <label>Signatory Name</label>
              <input value={form.signatoryName} onChange={e => setForm(p => ({ ...p, signatoryName: e.target.value }))} required />
            </div>

            <div className="field">
              <label>Designation</label>
              <input value={form.signatoryTitle} onChange={e => setForm(p => ({ ...p, signatoryTitle: e.target.value }))} required />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="outline-btn" onClick={() => window.print()}>
              <Printer size={15} /> Print Preview
            </button>
            <button type="submit" className="primary-btn" disabled={saving}>
              <Save size={15} /> {saving ? "Saving…" : "Save & Issue Letter"}
            </button>
          </div>
        </form>

        <div className="lh-preview-wrap">
          <div className="lh-preview-label no-print">
            <FileText size={14} /> LIVE A4 LETTERHEAD PREVIEW
          </div>
          <LetterheadTemplate
            refNo={refNo}
            date={form.date}
            docType={form.type}
            recipient={form.recipient}
            subject={form.subject}
            body={form.body}
            signatoryName={form.signatoryName}
            signatoryTitle={form.signatoryTitle}
          />
        </div>
      </div>

      <div className="panel table-panel no-print" style={{ marginTop: 22 }}>
        <div className="table-toolbar">
          <div>
            <b>Issued Letters Register</b>
            <small>{history.length} letters saved in MongoDB (`letterrecords`)</small>
          </div>
        </div>
        {loading ? (
          <div className="loading-box"><div className="spinner" />Loading issued letters…</div>
        ) : history.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Ref. No.</th>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Subject</th>
                  <th>Recipient</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map(item => (
                  <tr key={item._id}>
                    <td><b>{item.refNo}</b></td>
                    <td>{item.date}</td>
                    <td><span className="role-pill admin">{item.type}</span></td>
                    <td>{item.subject}</td>
                    <td>{item.recipient}</td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="row-action" onClick={() => loadPastLetter(item)}>
                          <Eye size={12} /> View / Print
                        </button>
                        <button type="button" className="row-action danger" onClick={() => handleDelete(item._id)}>
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div><FileText size={22} /></div>
            <b>No issued letters yet</b>
            <p>Compose a letter above and click "Save & Issue Letter" to assign an official Ref. No.</p>
          </div>
        )}
      </div>
    </div>
  );
}
