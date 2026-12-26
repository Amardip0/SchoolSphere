import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  CheckCircle2,
  Download,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import { api } from "../api";
import { BankDetailsCard } from "./FinancePage";
import LetterheadTemplate from "./LetterheadTemplate";
import { CLASS_LIST, classRank } from "./TableFilterBar";

export default function AccountantPage({ user, initialTab = "overview" }) {
  const [tab, setTab] = useState(initialTab);
  const [summary, setSummary] = useState(null);
  const [fees, setFees] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [salaries, setSalaries] = useState([]);
  const [tcRequests, setTcRequests] = useState([]);
  const [classFilter, setClassFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [ledgerType, setLedgerType] = useState("All");
  const [collectFee, setCollectFee] = useState(null);
  const [payForm, setPayForm] = useState({ paymentMode: "Cash", amount: "", transactionRef: "" });
  const [receiptDoc, setReceiptDoc] = useState(null);
  const [slipDoc, setSlipDoc] = useState(null);
  const [entryForm, setEntryForm] = useState({
    type: "Expense",
    category: "Electricity",
    title: "",
    amount: "",
    date: new Date().toISOString().slice(0, 10),
    paymentMode: "Bank Transfer",
  });
  const [genMonth, setGenMonth] = useState("December 2026");
  const [projection, setProjection] = useState(null);
  const [hikePct, setHikePct] = useState(5);
  const [targetYear, setTargetYear] = useState("2027-28");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadProjection = useCallback(async pctOverride => {
    try {
      const pct = pctOverride ?? hikePct;
      const { data } = await api.get("/finance/fee-projection", { params: { hikePercent: pct } });
      setProjection(data);
      if (data?.hikePercent !== undefined && pctOverride === undefined) setHikePct(data.hikePercent);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load fee projection.");
    }
  }, [hikePct]);

  useEffect(() => {
    if (tab === "projection") loadProjection();
  }, [tab]);

  const generateNextYearFees = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.post("/finance/generate-next-year-fees", { targetYear, hikePercent: Number(hikePct) });
      setNotice(data.message || `Generated ${targetYear} fees.`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate next-year fees.");
    } finally {
      setBusy(false);
    }
  };

  const loadAll = useCallback(async () => {
    setError("");
    try {
      const [sumRes, feeRes, ledRes, salRes, tcRes] = await Promise.all([
        api.get("/finance/summary"),
        api.get("/fees"),
        api.get("/finance/ledger"),
        api.get("/payroll/salaries"),
        api.get("/tc-requests"),
      ]);
      setSummary(sumRes.data);
      setFees(Array.isArray(feeRes.data) ? feeRes.data : []);
      setLedger(Array.isArray(ledRes.data) ? ledRes.data : []);
      setSalaries(Array.isArray(salRes.data) ? salRes.data : []);
      setTcRequests(Array.isArray(tcRes.data) ? tcRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load financial data.");
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const totals = summary?.totals || {};
  const breakdown = summary?.breakdown || {};

  const filteredFees = fees
    .filter(f => {
      if (tab === "dues" && !["due", "pending", "partial", "overdue"].includes(f.status)) return false;
      if (tab === "fees" && statusFilter !== "all") {
        if (statusFilter === "pending" && !["due", "pending"].includes(f.status)) return false;
        else if (statusFilter !== "pending" && f.status !== statusFilter) return false;
      }
      if (classFilter !== "All" && String(f.student?.className || "") !== String(classFilter)) return false;
      if (search.trim()) {
        const hay = `${f.student?.name || ""} ${f.student?.rollNo || ""} ${f.receiptNo || ""} ${f.title || ""}`.toLowerCase();
        if (!hay.includes(search.trim().toLowerCase())) return false;
      }
      return true;
    })
    .sort((a, b) => classRank(a.student?.className) - classRank(b.student?.className));

  const openCollect = fee => {
    const total = Number(fee.amount || 0);
    const paid = fee.status === "paid" ? total : Number(fee.paidAmount || 0);
    const bal = Math.max(0, total - paid);
    setCollectFee(fee);
    setPayForm({ paymentMode: "Cash", amount: String(bal), transactionRef: "" });
    setError("");
    setNotice("");
  };

  const submitCollect = async e => {
    e.preventDefault();
    if (!collectFee) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await api.post(`/fees/${collectFee._id}/pay`, {
        paymentMode: payForm.paymentMode,
        amount: Number(payForm.amount),
        transactionRef: payForm.transactionRef.trim(),
      });
      setNotice(res.data.message || "Fee collected successfully.");
      setCollectFee(null);
      setReceiptDoc(res.data.fee);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not collect fee.");
    } finally {
      setBusy(false);
    }
  };

  const addLedgerEntry = async e => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api.post("/finance/entries", entryForm);
      setNotice(`${entryForm.type} entry added to ledger.`);
      setEntryForm(p => ({ ...p, title: "", amount: "" }));
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add entry.");
    }
  };

  const generatePayroll = async () => {
    setError("");
    setNotice("");
    try {
      const res = await api.post("/payroll/generate", { month: genMonth, year: 2026 });
      setNotice(res.data.message);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not generate payroll.");
    }
  };

  const paySalary = async id => {
    setError("");
    setNotice("");
    try {
      const res = await api.patch(`/payroll/${id}/pay`, { paymentMode: "Bank Transfer" });
      setNotice(`Salary marked Paid for ${res.data.staffId?.name || "staff"}.`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Could not pay salary.");
    }
  };

  const clearTcFee = async id => {
    setError("");
    setNotice("");
    try {
      await api.patch(`/tc-requests/${id}/fee-clearance`);
      setNotice("TC fee clearance marked complete.");
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || "Cannot clear TC fees while dues remain.");
    }
  };

  const exportCsv = async () => {
    try {
      const res = await api.get("/finance/ledger/csv", { responseType: "blob" });
      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `schoolsphere-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("Could not export ledger CSV.");
    }
  };

  const filteredLedger = ledger.filter(r => ledgerType === "All" || r.type === ledgerType);

  return (
    <div className="content-wrap">
      <div className="page-heading no-print">
        <div>
          <div className="eyebrow">ACCOUNTS &amp; FINANCE DESK</div>
          <h1>Accountant Workspace</h1>
          <p>Fee counter, live revenue ledger, staff payroll, bank details, and TC fee no-dues clearance.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="outline-btn" onClick={loadAll}><RefreshCw size={14} /> Refresh</button>
          <button type="button" className="outline-btn" onClick={exportCsv}><Download size={14} /> Export Ledger CSV</button>
        </div>
      </div>

      {notice && <div className="notice success no-print" role="status">{notice}</div>}
      {error && <div className="notice error no-print" role="alert">{error}</div>}

      <div className="tfb-tabs no-print" style={{ marginBottom: 16, flexWrap: "wrap" }}>
        {[
          ["overview", "Overview"],
          ["fees", "Fee Counter & Receipts"],
          ["dues", "Pending Dues"],
          ["ledger", "Finance & Ledger"],
          ["payroll", "Staff Payroll"],
          ["projection", "Scholarship & +5% Hike"],
          ["tc", "TC Fee Clearance"],
          ["bank", "Bank Details"],
        ].map(([key, label]) => (
          <button key={key} type="button" className={`tfb-tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-top"><span>Today&apos;s Collection</span><Wallet size={15} /></div>
              <strong style={{ color: "#059669" }}>₹{Number(totals.todayCollection || 0).toLocaleString("en-IN")}</strong>
              <small>Collected today across modes</small>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Total Revenue Collected</span></div>
              <strong>₹{Number(totals.totalRevenueCollected || 0).toLocaleString("en-IN")}</strong>
              <small>Tuition ₹{Number(breakdown.tuitionFees || 0).toLocaleString("en-IN")} · Transport ₹{Number(breakdown.transportFees || 0).toLocaleString("en-IN")} · Lib ₹{Number(breakdown.libraryFinesCollected || 0).toLocaleString("en-IN")}</small>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Total Pending Dues</span></div>
              <strong style={{ color: "#b44742" }}>₹{Number(totals.totalPendingReceivables || 0).toLocaleString("en-IN")}</strong>
              <small>Tuition, transport &amp; library fines</small>
            </div>
            <div className="stat-card">
              <div className="stat-top"><span>Net School Balance</span></div>
              <strong style={{ color: Number(totals.netBalance || 0) >= 0 ? "#4f46e5" : "#b44742" }}>
                ₹{Number(totals.netBalance || 0).toLocaleString("en-IN")}
              </strong>
              <small>Salaries ₹{Number(totals.salariesPaid || 0).toLocaleString("en-IN")} · Exp ₹{Number(totals.otherExpenses || 0).toLocaleString("en-IN")}</small>
            </div>
          </div>

          <div className="panel" style={{ padding: 18, marginBottom: 18 }}>
            <h3 style={{ margin: "0 0 12px" }}>Quick Actions</h3>
            <div className="heading-actions">
              <button type="button" className="primary-btn" onClick={() => setTab("dues")}><Wallet size={15} /> Collect Fee</button>
              <button type="button" className="outline-btn" onClick={() => setTab("ledger")}><Plus size={15} /> Add Expense / Income</button>
              <button type="button" className="outline-btn" onClick={() => setTab("payroll")}><FileText size={15} /> Generate Monthly Payroll</button>
              <button type="button" className="outline-btn" onClick={exportCsv}><Download size={15} /> Export Ledger CSV</button>
            </div>
          </div>

          <BankDetailsCard compact />
        </>
      )}

      {(tab === "fees" || tab === "dues") && (
        <div className="panel table-panel no-print">
          <div className="table-toolbar" style={{ flexWrap: "wrap", gap: 10 }}>
            <div>
              <b>{tab === "dues" ? "Pending / Overdue Dues" : "Fee Counter & Receipts"}</b>
              <small>{filteredFees.length} record(s)</small>
            </div>
            <div className="notices-select-group" style={{ flexWrap: "wrap" }}>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search student / roll / receipt…"
                style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "7px 10px", fontSize: 11 }}
              />
              <select value={classFilter} onChange={e => setClassFilter(e.target.value)}>
                <option value="All">All Classes</option>
                {CLASS_LIST.map(c => <option key={c} value={c}>{c === "JKG" || c === "SKG" ? c : `Class ${c}`}</option>)}
              </select>
              {tab === "fees" && (
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                  <option value="overdue">Overdue</option>
                </select>
              )}
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Student</th><th>Class</th><th>Fee Title</th><th>Amount / Paid</th><th>Due Date</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filteredFees.slice(0, 120).map(f => {
                  const total = Number(f.amount || 0);
                  const paid = f.status === "paid" ? total : Number(f.paidAmount || 0);
                  return (
                    <tr key={f._id}>
                      <td><b>{f.student?.name || "Student"}</b><p className="cell-sub">Roll {f.student?.rollNo || "—"}</p></td>
                      <td>Class {f.student?.className || "—"}-{f.student?.section || "A"}</td>
                      <td>{f.title}</td>
                      <td>₹{total.toLocaleString("en-IN")}<p className="cell-sub">Paid: ₹{paid.toLocaleString("en-IN")}</p></td>
                      <td>{f.dueDate || "—"}</td>
                      <td><span className={`status-pill ${f.status === "paid" ? "paid" : f.status === "overdue" ? "overdue" : "pending"}`}>{f.status}</span></td>
                      <td>
                        <div className="row-actions">
                          {f.status !== "paid" && (
                            <button type="button" className="primary-btn pay-now-btn" onClick={() => openCollect(f)}>Collect Fee</button>
                          )}
                          {["paid", "partial"].includes(f.status) && (
                            <button type="button" className="row-action" onClick={() => setReceiptDoc(f)}><Printer size={12} /> Receipt</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "ledger" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <form className="panel form-panel no-print" onSubmit={addLedgerEntry} style={{ marginBottom: 0 }}>
            <div className="panel-heading"><h3>Add Income / Expense Entry</h3></div>
            <div className="form-grid">
              <div className="field"><label>Type</label><select value={entryForm.type} onChange={e => setEntryForm(p => ({ ...p, type: e.target.value }))}><option value="Expense">Expense</option><option value="Income">Income</option></select></div>
              <div className="field"><label>Category</label><input value={entryForm.category} onChange={e => setEntryForm(p => ({ ...p, category: e.target.value }))} required /></div>
              <div className="field"><label>Title / Description</label><input value={entryForm.title} onChange={e => setEntryForm(p => ({ ...p, title: e.target.value }))} required /></div>
              <div className="field"><label>Amount (₹)</label><input type="number" min="1" value={entryForm.amount} onChange={e => setEntryForm(p => ({ ...p, amount: e.target.value }))} required /></div>
              <div className="field"><label>Date</label><input type="date" value={entryForm.date} onChange={e => setEntryForm(p => ({ ...p, date: e.target.value }))} /></div>
              <div className="field"><label>Payment Mode</label><select value={entryForm.paymentMode} onChange={e => setEntryForm(p => ({ ...p, paymentMode: e.target.value }))}>{["Bank Transfer", "UPI", "Cash", "Cheque", "Card"].map(m => <option key={m}>{m}</option>)}</select></div>
            </div>
            <div className="form-actions"><button type="submit" className="primary-btn"><Plus size={14} /> Add Entry</button></div>
          </form>

          <div className="panel table-panel no-print">
            <div className="table-toolbar">
              <div><b>Unified Income vs Expense Ledger</b><small>{filteredLedger.length} entries (Fees + Library Fines + Salaries + Manual)</small></div>
              <div className="tfb-tabs">
                {["All", "Income", "Expense"].map(t => (
                  <button key={t} type="button" className={`tfb-tab ${ledgerType === t ? "active" : ""}`} onClick={() => setLedgerType(t)}>{t}</button>
                ))}
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Title</th><th>Mode</th><th>Amount</th><th>Action</th></tr></thead>
                <tbody>
                  {filteredLedger.slice(0, 120).map(row => (
                    <tr key={row.id}>
                      <td>{row.date}</td>
                      <td><span className={`status-pill ${row.type === "Income" ? "paid" : "overdue"}`}>{row.type}</span></td>
                      <td>{row.category}</td>
                      <td>{row.title}</td>
                      <td>{row.paymentMode}</td>
                      <td><b>₹{Number(row.amount || 0).toLocaleString("en-IN")}</b></td>
                      <td>
                        {row.manual ? (
                          <button type="button" className="row-action danger" onClick={async () => { await api.delete(`/finance/entries/${row.id}`); loadAll(); }}>
                            <Trash2 size={12} />
                          </button>
                        ) : <small style={{ color: "#94a3b8" }}>Synced</small>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "payroll" && (
        <div className="panel table-panel no-print">
          <div className="table-toolbar" style={{ flexWrap: "wrap", gap: 10 }}>
            <div><b>Staff Payroll &amp; Salary Slips</b><small>{salaries.length} records</small></div>
            <div className="notices-select-group">
              <input value={genMonth} onChange={e => setGenMonth(e.target.value)} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: "7px 10px", fontSize: 11 }} />
              <button type="button" className="primary-btn" onClick={generatePayroll}>Generate Payroll</button>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead><tr><th>Staff</th><th>Role / Dept</th><th>Month</th><th>Net Salary</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {salaries.map(s => (
                  <tr key={s._id}>
                    <td><b>{s.staffId?.name || "Staff"}</b><p className="cell-sub">{s.staffId?.employeeId || ""}</p></td>
                    <td>{s.staffId?.role || "—"} · {s.staffId?.department || "—"}</td>
                    <td>{s.month}</td>
                    <td><b>₹{Number(s.netSalary || 0).toLocaleString("en-IN")}</b></td>
                    <td><span className={`status-pill ${s.status === "Paid" ? "paid" : "pending"}`}>{s.status}</span></td>
                    <td>
                      <div className="row-actions">
                        {s.status !== "Paid" && (
                          <button type="button" className="primary-btn pay-now-btn" onClick={() => paySalary(s._id)}>Pay Salary</button>
                        )}
                        <button type="button" className="row-action" onClick={() => setSlipDoc(s)}><Printer size={12} /> Slip</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "tc" && (
        <div className="panel table-panel no-print">
          <div className="table-toolbar">
            <div><b>TC Fee No-Dues Clearance</b><small>{tcRequests.length} request(s)</small></div>
            <button type="button" className="outline-btn" onClick={loadAll}>Refresh</button>
          </div>
          {tcRequests.length ? (
            <div className="table-scroll">
              <table>
                <thead><tr><th>Student</th><th>Reason</th><th>Pending Fee Dues</th><th>Clearance Status</th><th>Action</th></tr></thead>
                <tbody>
                  {tcRequests.map(r => (
                    <tr key={r._id}>
                      <td><b>{r.student?.name || "Student"}</b><p className="cell-sub">Class {r.student?.className || "—"}-{r.student?.section || "A"}</p></td>
                      <td>{r.reason}</td>
                      <td><b style={{ color: r.feeCleared ? "#059669" : "#b44742" }}>₹{Number(r.pendingFeeAmount || 0).toLocaleString("en-IN")}</b></td>
                      <td>
                        <span className={`status-pill ${r.feeCleared ? "paid" : "overdue"}`}>
                          {r.feeCleared ? <><CheckCircle2 size={11} style={{ marginRight: 3 }} /> Fee Cleared</> : <><XCircle size={11} style={{ marginRight: 3 }} /> Dues Pending</>}
                        </span>
                      </td>
                      <td>
                        {!r.feeCleared ? (
                          <button type="button" className="primary-btn pay-now-btn" onClick={() => clearTcFee(r._id)}>Mark Fee Dues Cleared</button>
                        ) : (
                          <small style={{ color: "#059669", fontWeight: 700 }}>Cleared</small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state"><b>No TC requests awaiting fee clearance</b><p>Requests submitted by parents appear here automatically.</p></div>
          )}
        </div>
      )}

      {tab === "projection" && (
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0 }}>Fee Structure &amp; Next-Year Projection (+{hikePct}% Annual Hike)</h3>
              <p className="muted" style={{ margin: "4px 0 0", fontSize: 13 }}>
                Applies +{hikePct}% escalation to Base Tuition, Transport, and Exam fees first, then deducts eligible Merit Scholarship % waivers.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
                Hike %
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={hikePct}
                  onChange={e => setHikePct(e.target.value)}
                  style={{ width: 70 }}
                />
              </label>
              <button type="button" className="outline-btn" onClick={() => loadProjection(hikePct)}>Recalculate</button>
              <input value={targetYear} onChange={e => setTargetYear(e.target.value)} style={{ width: 92 }} aria-label="Target academic year" />
              <button type="button" className="primary-btn" onClick={generateNextYearFees} disabled={busy}>
                {busy ? "Generating…" : `Generate ${targetYear} Fees`}
              </button>
            </div>
          </div>

          {!projection ? (
            <div className="empty-state"><p>Loading fee projection…</p></div>
          ) : (
            <>
              <h4 style={{ margin: "8px 0" }}>Class-Wise Fee Projection (AY {targetYear})</h4>
              <div className="table-wrap" style={{ marginBottom: 20 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Current Tuition</th>
                      <th>+{projection.hikePercent}% Tuition</th>
                      <th>Projected Transport</th>
                      <th>Projected Exam</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(projection.classSummary || []).map(row => (
                      <tr key={row.className}>
                        <td><strong>Class {row.className}</strong></td>
                        <td>₹{Number(row.currentTuition || 0).toLocaleString("en-IN")}</td>
                        <td><b>₹{Number(row.nextBaseTuition || 0).toLocaleString("en-IN")}</b></td>
                        <td>₹{Number(row.nextTransport || 0).toLocaleString("en-IN")}</td>
                        <td>₹{Number(row.nextExam || 0).toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <h4 style={{ margin: "12px 0 8px" }}>Eligible Merit Scholarship Waivers ({(projection.eligibleScholars || []).length})</h4>
              {(projection.eligibleScholars || []).length === 0 ? (
                <div className="empty-state"><p>No published final exam scholars matched active tiers yet.</p></div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Class</th>
                        <th>Final %</th>
                        <th>Scholarship Tier</th>
                        <th>Hiked Tuition</th>
                        <th>Waiver</th>
                        <th>Net Payable</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projection.eligibleScholars.map(sc => (
                        <tr key={sc._id}>
                          <td><strong>{sc.name}</strong></td>
                          <td>{sc.className}-{sc.section || "A"}</td>
                          <td>{sc.finalPct}%</td>
                          <td><span className="pill">{sc.scholarshipTitle} ({sc.scholarshipPercent}%)</span></td>
                          <td>₹{Number(sc.hikedBaseFee || 0).toLocaleString("en-IN")}</td>
                          <td style={{ color: "#059669" }}>-₹{Number(sc.scholarshipDiscount || 0).toLocaleString("en-IN")}</td>
                          <td><b>₹{Number(sc.netPayable || 0).toLocaleString("en-IN")}</b></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === "bank" && (
        <div className="panel" style={{ padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <Building2 size={18} style={{ color: "#4f46e5" }} />
            <h3 style={{ margin: 0 }}>Official School Bank &amp; UPI Details (Read-Only)</h3>
          </div>
          <BankDetailsCard />
        </div>
      )}

      {/* Offline Fee Collection Modal */}
      {collectFee && (
        <div className="modal-backdrop" onMouseDown={() => setCollectFee(null)}>
          <form className="panel fee-pay-modal" onSubmit={submitCollect} onMouseDown={e => e.stopPropagation()}>
            <div className="panel-heading">
              <div>
                <div className="eyebrow">OFFLINE / COUNTER FEE COLLECTION</div>
                <h3>{collectFee.title}</h3>
                <p>{collectFee.student?.name} · Class {collectFee.student?.className}-{collectFee.student?.section || "A"}</p>
              </div>
              <button type="button" className="icon-button" onClick={() => setCollectFee(null)} aria-label="Close"><X size={17} /></button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Payment Mode</label>
                <select value={payForm.paymentMode} onChange={e => setPayForm(p => ({ ...p, paymentMode: e.target.value }))}>
                  {["Cash", "UPI", "Bank Transfer", "Card", "Cheque"].map(m => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Amount (₹)</label>
                <input type="number" min="1" value={payForm.amount} onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} required />
              </div>
              <div className="field field-wide">
                <label>Reference / Cheque No. (Optional)</label>
                <input value={payForm.transactionRef} onChange={e => setPayForm(p => ({ ...p, transactionRef: e.target.value }))} placeholder="Auto-generated if left blank" />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="outline-btn" onClick={() => setCollectFee(null)}>Cancel</button>
              <button type="submit" className="primary-btn" disabled={busy}>{busy ? "Recording…" : "Confirm & Print Receipt"}</button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Official Fee Receipt */}
      {receiptDoc && (
        <div className="modal-backdrop" onMouseDown={() => setReceiptDoc(null)}>
          <div className="print-modal print-modal-lh panel" onMouseDown={e => e.stopPropagation()}>
            <div className="print-modal-head no-print">
              <button type="button" className="outline-btn" onClick={() => setReceiptDoc(null)}>Close</button>
              <button type="button" className="primary-btn" onClick={() => window.print()}><Printer size={15} /> Print Receipt</button>
            </div>
            <LetterheadTemplate
              refNo={receiptDoc.receiptNo || "SA/RCP/2026-27"}
              date={receiptDoc.paidAt || new Date().toISOString().slice(0, 10)}
              docType="Official Fee Receipt"
              subject={`Fee Receipt — ${receiptDoc.student?.name || "Student"}`}
            >
              <div className="print-meta lh-inline-meta">
                <div><span>Receipt No.</span><b>{receiptDoc.receiptNo}</b></div>
                <div><span>Student</span><b>{receiptDoc.student?.name || "—"}</b></div>
                <div><span>Class</span><b>Class {receiptDoc.student?.className || "—"}-{receiptDoc.student?.section || "A"}</b></div>
                <div><span>Mode</span><b>{receiptDoc.paymentMode || "Cash"}</b></div>
                <div><span>Ref No.</span><b>{receiptDoc.transactionRef || "—"}</b></div>
              </div>
              <table className="lh-table">
                <thead><tr><th>Particulars</th><th>Total Fee</th><th>Amount Paid</th><th>Status</th></tr></thead>
                <tbody>
                  <tr>
                    <td>{receiptDoc.title}</td>
                    <td>₹{Number(receiptDoc.baseAmount || receiptDoc.amount || 0).toLocaleString("en-IN")}</td>
                    <td><b>₹{Number(receiptDoc.paidAmount || receiptDoc.amount || 0).toLocaleString("en-IN")}</b></td>
                    <td>{String(receiptDoc.status || "").toUpperCase()}</td>
                  </tr>
                  {Number(receiptDoc.scholarshipDiscount || 0) > 0 && (
                    <tr>
                      <td>Merit Scholarship Waiver {receiptDoc.scholarshipTitle ? `(${receiptDoc.scholarshipTitle} · ${receiptDoc.scholarshipPercent}%)` : ""}</td>
                      <td style={{ color: "#059669" }}>-₹{Number(receiptDoc.scholarshipDiscount).toLocaleString("en-IN")}</td>
                      <td>—</td>
                      <td>APPLIED</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </LetterheadTemplate>
          </div>
        </div>
      )}

      {/* Printable Salary Slip */}
      {slipDoc && (
        <div className="modal-backdrop" onMouseDown={() => setSlipDoc(null)}>
          <div className="print-modal print-modal-lh panel" onMouseDown={e => e.stopPropagation()}>
            <div className="print-modal-head no-print">
              <button type="button" className="outline-btn" onClick={() => setSlipDoc(null)}>Close</button>
              <button type="button" className="primary-btn" onClick={() => window.print()}><Printer size={15} /> Print Salary Slip</button>
            </div>
            <LetterheadTemplate
              refNo={`SA/SAL/${String(slipDoc._id || "").slice(-5).toUpperCase()}`}
              date={slipDoc.paidAt || new Date().toISOString().slice(0, 10)}
              docType="Official Salary Slip"
              subject={`Salary Slip — ${slipDoc.staffId?.name || "Staff"} (${slipDoc.month})`}
            >
              <div className="print-meta lh-inline-meta">
                <div><span>Staff Name</span><b>{slipDoc.staffId?.name || "—"}</b></div>
                <div><span>Employee ID</span><b>{slipDoc.staffId?.employeeId || "—"}</b></div>
                <div><span>Department</span><b>{slipDoc.staffId?.department || "—"}</b></div>
                <div><span>Month</span><b>{slipDoc.month}</b></div>
              </div>
              <table className="lh-table">
                <thead><tr><th>Basic Salary</th><th>Allowances</th><th>Deductions</th><th>Net Salary</th></tr></thead>
                <tbody>
                  <tr>
                    <td>₹{Number(slipDoc.basicSalary || 0).toLocaleString("en-IN")}</td>
                    <td>₹{Number(slipDoc.allowances || 0).toLocaleString("en-IN")}</td>
                    <td>₹{Number(slipDoc.deductions || 0).toLocaleString("en-IN")}</td>
                    <td><b>₹{Number(slipDoc.netSalary || 0).toLocaleString("en-IN")}</b></td>
                  </tr>
                </tbody>
              </table>
            </LetterheadTemplate>
          </div>
        </div>
      )}
    </div>
  );
}
