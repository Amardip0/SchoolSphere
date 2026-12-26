import React, { useEffect, useState } from "react";
import { Wallet, Download, Plus, Trash2, Printer, Copy, CheckCircle2, Building2 } from "lucide-react";
import { api } from "../api";
import LetterheadTemplate from "./LetterheadTemplate";

export function BankDetailsCard({ compact = false }) {
  const [info, setInfo] = useState(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    api.get("/school-info/bank").then(r => setInfo(r.data)).catch(() => {});
  }, []);

  const bank = info?.bankDetails || {
    accountHolderName: "Chetwode Crest Academy Education Trust",
    bankName: "State Bank of India (Sample)",
    branchName: "Sahastradhara Road Branch, Dehradun",
    accountNumber: "00001234567890",
    ifscCode: "SBIN0004500",
    upiId: "chetwodecrest.ddn@sbi",
    accountType: "Current Account",
  };

  const copy = (label, value) => {
    navigator.clipboard?.writeText(String(value || ""));
    setCopied(label);
    setTimeout(() => setCopied(""), 1600);
  };

  return (
    <div className="panel bank-card no-print" style={{ padding: compact ? 14 : 20, marginBottom: 16 }}>
      <div className="panel-heading" style={{ marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Building2 size={18} style={{ color: "#4f46e5" }} />
          <div>
            <h3 style={{ margin: 0 }}>Bank Transfer / Fee Payment Details</h3>
            <small style={{ color: "#64748b" }}>{bank.bankName} · {bank.branchName}</small>
          </div>
        </div>
        {copied && <span className="status-pill paid">Copied {copied}!</span>}
      </div>
      <div className="bank-grid">
        <div><span>Account Holder</span><b>{bank.accountHolderName}</b></div>
        <div><span>Account Type</span><b>{bank.accountType}</b></div>
        <div>
          <span>Account Number</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <b>{bank.accountNumber}</b>
            <button type="button" className="row-action" onClick={() => copy("Account No", bank.accountNumber)}><Copy size={11} /></button>
          </div>
        </div>
        <div>
          <span>IFSC Code</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <b>{bank.ifscCode}</b>
            <button type="button" className="row-action" onClick={() => copy("IFSC", bank.ifscCode)}><Copy size={11} /></button>
          </div>
        </div>
        <div>
          <span>UPI ID</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <b>{bank.upiId}</b>
            <button type="button" className="row-action" onClick={() => copy("UPI", bank.upiId)}><Copy size={11} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function FinancePage({ user }) {
  const isAdmin = user.role === "admin";
  const [tab, setTab] = useState(isAdmin ? "overview" : "payroll");
  const [summary, setSummary] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [ledgerType, setLedgerType] = useState("All");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [salaries, setSalaries] = useState([]);
  const [genMonth, setGenMonth] = useState("December 2026");
  const [entryForm, setEntryForm] = useState({ type: "Expense", category: "Electricity", title: "", amount: "", date: new Date().toISOString().slice(0, 10), paymentMode: "Bank Transfer" });
  const [bankInfo, setBankInfo] = useState({});
  const [slip, setSlip] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const salRes = await api.get("/payroll/salaries");
      setSalaries(Array.isArray(salRes.data) ? salRes.data : []);
      if (isAdmin) {
        const [sumRes, ledRes, infoRes] = await Promise.all([
          api.get("/finance/summary"),
          api.get("/finance/ledger", { params: { type: ledgerType === "All" ? undefined : ledgerType, q: ledgerSearch || undefined } }),
          api.get("/school-info/bank"),
        ]);
        setSummary(sumRes.data);
        setLedger(Array.isArray(ledRes.data) ? ledRes.data : []);
        setBankInfo(infoRes.data || {});
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not load finance data.");
    }
  };

  useEffect(() => {
    load();
  }, [ledgerType]);

  const exportCsv = async () => {
    const res = await api.get("/finance/ledger/csv", { responseType: "blob" });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schoolsphere-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const addEntry = async e => {
    e.preventDefault();
    setError(""); setNotice("");
    try {
      await api.post("/finance/entries", { ...entryForm, amount: Number(entryForm.amount) });
      setNotice(`${entryForm.type} entry recorded.`);
      setEntryForm(p => ({ ...p, title: "", amount: "" }));
      load();
    } catch (err) { setError(err.response?.data?.message || "Could not save entry."); }
  };

  const generatePayroll = async () => {
    setError(""); setNotice("");
    try {
      const res = await api.post("/payroll/generate", { month: genMonth, year: 2026 });
      setNotice(res.data.message);
      load();
    } catch (err) { setError(err.response?.data?.message || "Could not generate payroll."); }
  };

  const paySalary = async id => {
    try {
      await api.patch(`/payroll/${id}/pay`, { paymentMode: "Bank Transfer" });
      setNotice("Salary marked as Paid and added to Finance Ledger.");
      load();
    } catch (err) { setError(err.response?.data?.message || "Payment update failed."); }
  };

  const saveBankAndSign = async e => {
    e.preventDefault();
    try {
      await api.put("/school-info", {
        principalName: bankInfo.principalName,
        bankDetails: bankInfo.bankDetails,
        officialBranding: bankInfo.officialBranding,
      });
      setNotice("Bank account & digital signature settings saved.");
      load();
    } catch (err) { setError(err.response?.data?.message || "Could not save settings."); }
  };

  const totals = summary?.totals || {};
  const breakdown = summary?.breakdown || {};

  return (
    <div className="content-wrap">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">{isAdmin ? "ACCOUNTS & PAYROLL" : "MY PAYROLL"}</div>
          <h1>{isAdmin ? "Finance, Ledger & Staff Payroll" : "My Salary Slips"}</h1>
          <p>{isAdmin ? "Track tuition, transport, library fines, staff salaries, expenses, and net school balance." : "View and print your official monthly salary slips."}</p>
        </div>
        {isAdmin && (
          <div className="heading-actions">
            <button type="button" className={tab === "overview" ? "primary-btn" : "outline-btn"} onClick={() => setTab("overview")}>Overview</button>
            <button type="button" className={tab === "ledger" ? "primary-btn" : "outline-btn"} onClick={() => setTab("ledger")}>Ledger</button>
            <button type="button" className={tab === "payroll" ? "primary-btn" : "outline-btn"} onClick={() => setTab("payroll")}>Payroll</button>
            <button type="button" className={tab === "bank" ? "primary-btn" : "outline-btn"} onClick={() => setTab("bank")}>Bank & Sign</button>
          </div>
        )}
      </div>

      {notice && <div className="notice success no-print">{notice}</div>}
      {error && <div className="notice error no-print">{error}</div>}

      {slip && (
        <div className="modal-backdrop" onMouseDown={() => setSlip(null)}>
          <div className="print-modal print-modal-lh panel" onMouseDown={e => e.stopPropagation()}>
            <div className="print-modal-head no-print">
              <button type="button" className="outline-btn" onClick={() => setSlip(null)}>Close</button>
              <button type="button" className="primary-btn" onClick={() => window.print()}><Printer size={15} /> Print Salary Slip</button>
            </div>
            <LetterheadTemplate
              refNo={`SA/SAL/${slip.month.replace(/\s+/g, "-").toUpperCase()}/${slip.staffId?.employeeId || "STF"}`}
              date={slip.paidAt || new Date().toISOString().slice(0, 10)}
              docType="Official Salary Slip"
              subject={`Salary Slip — ${slip.month}`}
            >
              <div className="print-meta lh-inline-meta">
                <div><span>Employee</span><b>{slip.staffId?.name}</b></div>
                <div><span>Employee ID</span><b>{slip.staffId?.employeeId || "—"}</b></div>
                <div><span>Department</span><b>{slip.staffId?.department || slip.staffId?.role}</b></div>
                <div><span>Designation</span><b>{slip.staffId?.designation || "Educator"}</b></div>
                <div><span>Payment Mode</span><b>{slip.paymentMode || "Bank Transfer"}</b></div>
                <div><span>Transaction Ref</span><b>{slip.transactionRef || "Pending"}</b></div>
              </div>
              <table className="lh-table">
                <thead><tr><th>Earnings / Deductions</th><th>Amount (₹)</th></tr></thead>
                <tbody>
                  <tr><td>Basic Salary</td><td>₹{Number(slip.basicSalary).toLocaleString("en-IN")}</td></tr>
                  <tr><td>Allowances (HRA / Travel)</td><td>₹{Number(slip.allowances).toLocaleString("en-IN")}</td></tr>
                  <tr><td>Deductions (PF / Leave)</td><td>− ₹{Number(slip.deductions).toLocaleString("en-IN")}</td></tr>
                </tbody>
              </table>
              <div className="print-total">Net Payable Salary: ₹{Number(slip.netSalary).toLocaleString("en-IN")} ({slip.status})</div>
            </LetterheadTemplate>
          </div>
        </div>
      )}

      {isAdmin && tab === "overview" && summary && (
        <>
          <div className="stats-grid">
            <div className="stat-card"><div className="stat-top"><span>Total Revenue Collected</span></div><strong style={{ color: "#15803d" }}>₹{Number(totals.totalRevenueCollected || 0).toLocaleString("en-IN")}</strong><small>Fees + Fines + Other Income</small></div>
            <div className="stat-card"><div className="stat-top"><span>Pending Receivables</span></div><strong style={{ color: "#b45309" }}>₹{Number(totals.totalPendingReceivables || 0).toLocaleString("en-IN")}</strong><small>Pending fees & library fines</small></div>
            <div className="stat-card"><div className="stat-top"><span>Salaries + Expenses Paid</span></div><strong style={{ color: "#b44742" }}>₹{Number((totals.salariesPaid || 0) + (totals.otherExpenses || 0)).toLocaleString("en-IN")}</strong><small>Salaries: ₹{Number(totals.salariesPaid || 0).toLocaleString("en-IN")}</small></div>
            <div className="stat-card"><div className="stat-top"><span>Net School Balance</span></div><strong style={{ color: (totals.netBalance || 0) >= 0 ? "#4338ca" : "#b44742" }}>₹{Number(totals.netBalance || 0).toLocaleString("en-IN")}</strong><small>Collected − Outflows</small></div>
          </div>

          <div className="panel" style={{ padding: 20, marginBottom: 18 }}>
            <h3 style={{ margin: "0 0 14px" }}>Revenue Breakdown by Source</h3>
            <div className="bank-grid">
              <div><span>Tuition & Academic Fees</span><b>₹{Number(breakdown.tuitionFees || 0).toLocaleString("en-IN")}</b></div>
              <div><span>Transport / Bus Fees</span><b>₹{Number(breakdown.transportFees || 0).toLocaleString("en-IN")}</b></div>
              <div><span>Exam / Lab / Admission</span><b>₹{Number(breakdown.examAndAdmissionFees || 0).toLocaleString("en-IN")}</b></div>
              <div><span>Library Fines & Charges</span><b>₹{Number(breakdown.libraryFinesCollected || 0).toLocaleString("en-IN")}</b></div>
              <div><span>Other Income</span><b>₹{Number(breakdown.otherIncome || 0).toLocaleString("en-IN")}</b></div>
              <div><span>Other Expenses</span><b>₹{Number(totals.otherExpenses || 0).toLocaleString("en-IN")}</b></div>
            </div>
          </div>

          <BankDetailsCard />
        </>
      )}

      {isAdmin && tab === "ledger" && (
        <>
          <form className="panel form-panel no-print" onSubmit={addEntry}>
            <div className="panel-heading"><h3>Add Manual Income / Expense</h3></div>
            <div className="form-grid">
              <div className="field"><label>Type</label><select value={entryForm.type} onChange={e => setEntryForm(p => ({ ...p, type: e.target.value }))}><option value="Expense">Expense</option><option value="Income">Income</option></select></div>
              <div className="field"><label>Category</label><input value={entryForm.category} onChange={e => setEntryForm(p => ({ ...p, category: e.target.value }))} placeholder="Electricity / Bus Fuel / Events" required /></div>
              <div className="field"><label>Title / Description</label><input value={entryForm.title} onChange={e => setEntryForm(p => ({ ...p, title: e.target.value }))} required /></div>
              <div className="field"><label>Amount (₹)</label><input type="number" min="1" value={entryForm.amount} onChange={e => setEntryForm(p => ({ ...p, amount: e.target.value }))} required /></div>
              <div className="field"><label>Date</label><input type="date" value={entryForm.date} onChange={e => setEntryForm(p => ({ ...p, date: e.target.value }))} required /></div>
              <div className="field"><label>Payment Mode</label><select value={entryForm.paymentMode} onChange={e => setEntryForm(p => ({ ...p, paymentMode: e.target.value }))}><option>Bank Transfer</option><option>UPI</option><option>Cheque</option><option>Cash</option></select></div>
            </div>
            <div className="form-actions"><button type="submit" className="primary-btn"><Plus size={15} /> Record Entry</button></div>
          </form>

          <div className="panel table-panel">
            <div className="table-toolbar">
              <div className="heading-actions">
                {["All", "Income", "Expense"].map(t => (
                  <button key={t} type="button" className={`tfb-tab ${ledgerType === t ? "active" : ""}`} onClick={() => setLedgerType(t)}>{t}</button>
                ))}
              </div>
              <div className="heading-actions">
                <input placeholder="Search ledger…" value={ledgerSearch} onChange={e => setLedgerSearch(e.target.value)} onKeyDown={e => e.key === "Enter" && load()} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "6px 10px", fontSize: 11 }} />
                <button type="button" className="outline-btn" onClick={exportCsv}><Download size={14} /> Export CSV</button>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Ref</th><th>Amount</th><th>Action</th></tr></thead>
                <tbody>
                  {ledger.map(r => (
                    <tr key={r.id}>
                      <td>{r.date}</td>
                      <td><span className={`status-pill ${r.type === "Income" ? "paid" : "pending"}`}>{r.type}</span></td>
                      <td>{r.category}</td>
                      <td><b>{r.title}</b></td>
                      <td>{r.referenceNo || "—"}</td>
                      <td><b style={{ color: r.type === "Income" ? "#15803d" : "#b44742" }}>{r.type === "Income" ? "+" : "−"}₹{Number(r.amount).toLocaleString("en-IN")}</b></td>
                      <td>{r.manual ? <button type="button" className="row-action danger" onClick={async () => { await api.delete(`/finance/entries/${r.id}`); load(); }}><Trash2 size={12} /></button> : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === "payroll" && (
        <>
          {isAdmin && (
            <div className="panel notices-filter-bar no-print">
              <div className="notices-select-group">
                <select value={genMonth} onChange={e => setGenMonth(e.target.value)}>
                  {["November 2026", "December 2026", "January 2027", "February 2027"].map(m => <option key={m}>{m}</option>)}
                </select>
                <button type="button" className="primary-btn" onClick={generatePayroll}><Wallet size={14} /> Generate Monthly Payroll</button>
              </div>
              <small style={{ color: "#64748b", fontWeight: 700 }}>{salaries.length} salary records</small>
            </div>
          )}
          <div className="panel table-panel no-print">
            <div className="table-toolbar"><div><b>{isAdmin ? "Staff Salary & Payroll Register" : "My Monthly Salary Slips"}</b></div></div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Staff</th><th>Month</th><th>Basic</th><th>Allowances</th><th>Deductions</th><th>Net Salary</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  {salaries.map(s => (
                    <tr key={s._id}>
                      <td><b>{s.staffId?.name || "—"}</b><p className="cell-sub">{s.staffId?.department || s.staffId?.role}</p></td>
                      <td>{s.month}</td>
                      <td>₹{Number(s.basicSalary).toLocaleString("en-IN")}</td>
                      <td>₹{Number(s.allowances).toLocaleString("en-IN")}</td>
                      <td>−₹{Number(s.deductions).toLocaleString("en-IN")}</td>
                      <td><b>₹{Number(s.netSalary).toLocaleString("en-IN")}</b></td>
                      <td><span className={`status-pill ${s.status === "Paid" ? "paid" : "pending"}`}>{s.status}</span></td>
                      <td>
                        <div className="row-actions">
                          {isAdmin && s.status !== "Paid" && (
                            <button type="button" className="primary-btn" onClick={() => paySalary(s._id)}><CheckCircle2 size={12} /> Pay Salary</button>
                          )}
                          <button type="button" className="row-action" onClick={() => setSlip(s)}><Printer size={12} /> Salary Slip</button>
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

      {isAdmin && tab === "bank" && (
        <form className="panel form-panel" onSubmit={saveBankAndSign}>
          <div className="panel-heading"><h3>School Bank Account & Digital Signature / Stamp Settings</h3></div>
          <div className="form-grid">
            <div className="field"><label>Account Holder Name</label><input value={bankInfo.bankDetails?.accountHolderName || ""} onChange={e => setBankInfo(p => ({ ...p, bankDetails: { ...(p.bankDetails || {}), accountHolderName: e.target.value } }))} /></div>
            <div className="field"><label>Bank Name</label><input value={bankInfo.bankDetails?.bankName || ""} onChange={e => setBankInfo(p => ({ ...p, bankDetails: { ...(p.bankDetails || {}), bankName: e.target.value } }))} /></div>
            <div className="field"><label>Branch Name</label><input value={bankInfo.bankDetails?.branchName || ""} onChange={e => setBankInfo(p => ({ ...p, bankDetails: { ...(p.bankDetails || {}), branchName: e.target.value } }))} /></div>
            <div className="field"><label>Account Number (Editable)</label><input value={bankInfo.bankDetails?.accountNumber || ""} onChange={e => setBankInfo(p => ({ ...p, bankDetails: { ...(p.bankDetails || {}), accountNumber: e.target.value } }))} /></div>
            <div className="field"><label>IFSC Code</label><input value={bankInfo.bankDetails?.ifscCode || ""} onChange={e => setBankInfo(p => ({ ...p, bankDetails: { ...(p.bankDetails || {}), ifscCode: e.target.value } }))} /></div>
            <div className="field"><label>UPI ID</label><input value={bankInfo.bankDetails?.upiId || ""} onChange={e => setBankInfo(p => ({ ...p, bankDetails: { ...(p.bankDetails || {}), upiId: e.target.value } }))} /></div>
            <div className="field"><label>Principal Name</label><input value={bankInfo.principalName || "Dr. Meera Patel"} onChange={e => setBankInfo(p => ({ ...p, principalName: e.target.value }))} /></div>
            <div className="field"><label>Show Digital Sign & Stamp</label><select value={String(bankInfo.officialBranding?.showDigitalSignAndStamp !== false)} onChange={e => setBankInfo(p => ({ ...p, officialBranding: { ...(p.officialBranding || {}), showDigitalSignAndStamp: e.target.value === "true" } }))}><option value="true">Enabled</option><option value="false">Disabled</option></select></div>
          </div>
          <div className="form-actions"><button type="submit" className="primary-btn">Save Bank & Branding Settings</button></div>
        </form>
      )}
    </div>
  );
}
