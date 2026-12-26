import express from "express";
import { Fee, BookIssue, FinanceEntry, SalaryRecord, SchoolInfo, User, PaymentTransaction } from "./models.js";
import { auth, allow, audit, asyncHandler, roleOf, childIds } from "./middleware.js";

const router = express.Router();

const baseSalaryFor = user => {
  const dept = String(user.department || "");
  if (user.role === "accountant") return 35000;
  if (user.role === "librarian") return 28000;
  if (dept === "Pre-Primary") return 24000;
  if (dept === "Primary") return 30000;
  if (dept === "Middle School") return 36000;
  if (dept === "Secondary") return 42000;
  if (dept === "Senior Secondary") return 50000;
  return 32000;
};

const monthLabel = d =>
  new Date(d).toLocaleString("en-IN", { month: "long", year: "numeric" });

const toCsv = (rows, columns) => {
  const esc = v => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(","), ...rows.map(r => columns.map(c => esc(r[c])).join(","))].join("\n");
};

/* ---------------- Public/Authenticated School Bank & Branding ---------------- */
router.get(
  "/school-info/bank",
  auth,
  asyncHandler(async (_, res) => {
    const info = await SchoolInfo.findOne({ key: "main" })
      .select("schoolName principalName bankDetails officialBranding contactEmail")
      .lean();
    return res.json(info || {});
  }),
);

/* ---------------- Parent / Student / Accountant / Admin Fee Payment ---------------- */
router.post(
  "/fees/:id/pay",
  auth,
  allow("parent", "student", "admin", "accountant"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const fee = await Fee.findOne({ _id: req.params.id, isDeleted: { $ne: true } })
      .populate("student", "name className section rollNo admissionNo email");
    if (!fee) return res.status(404).json({ message: "Fee record not found." });

    const studentId = String(fee.student?._id || fee.student);
    if (role === "parent" && !childIds(req.user).includes(studentId)) {
      return res.status(403).json({ message: "You can only pay fees for your linked child." });
    }
    if (role === "student" && studentId !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only pay your own fees." });
    }

    const total = Number(fee.amount || 0);
    const alreadyPaid = fee.status === "paid" ? total : Number(fee.paidAmount || 0);
    const balance = Math.max(0, total - alreadyPaid);
    if (balance <= 0 || fee.status === "paid") {
      return res.status(400).json({ message: "This fee has already been paid in full." });
    }

    const requestedAmount = req.body.amount !== undefined && req.body.amount !== ""
      ? Number(req.body.amount)
      : balance;
    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      return res.status(400).json({ message: "Enter a valid payment amount greater than 0." });
    }
    if (requestedAmount > balance) {
      return res.status(400).json({ message: `Amount cannot exceed the remaining balance of ₹${balance.toLocaleString("en-IN")}.` });
    }

    const allowedModes = ["UPI", "Cash", "Bank Transfer", "Card", "Cheque"];
    const paymentMode = allowedModes.includes(req.body.paymentMode) ? req.body.paymentMode : "UPI";
    const transactionRef = String(req.body.transactionRef || "").trim()
      || `${paymentMode === "UPI" ? "UPI" : paymentMode === "Card" ? "CRD" : paymentMode === "Cash" ? "CSH" : paymentMode === "Cheque" ? "CHQ" : "BNK"}-${Date.now().toString().slice(-8)}`;

    const nextPaid = Math.min(total, alreadyPaid + requestedAmount);
    const nextStatus = nextPaid >= total ? "paid" : "partial";

    let receiptNo = fee.receiptNo || "";
    if (!receiptNo) {
      const feeCount = await Fee.countDocuments({ receiptNo: { $exists: true, $ne: "" } });
      receiptNo = `SA/RCP/2026-27/${String(feeCount + 1).padStart(4, "0")}`;
      const collision = await Fee.exists({ receiptNo });
      if (collision) {
        receiptNo = `SA/RCP/2026-27/${Date.now().toString().slice(-6)}`;
      }
    }

    const paidAt = new Date();
    fee.paidAmount = nextPaid;
    fee.status = nextStatus;
    fee.receiptNo = receiptNo;
    fee.paidAt = paidAt;
    fee.paymentMode = paymentMode;
    fee.transactionRef = transactionRef;
    await fee.save();

    const transaction = await PaymentTransaction.create({
      feeId: fee._id,
      student: studentId,
      paidBy: req.user._id,
      paidByRole: role,
      paidByName: req.user.name || "Parent",
      amount: requestedAmount,
      paymentMode,
      transactionRef,
      receiptNo,
      status: nextStatus === "paid" ? "Completed" : "Partial",
      notes: String(req.body.notes || "").trim(),
      paidAt,
    });

    await audit(
      req,
      "paid-fee",
      "fee",
      `${fee.title} · ${fee.student?.name || "Student"} · ₹${requestedAmount} via ${paymentMode} (${receiptNo})`,
    );

    return res.json({
      message: nextStatus === "paid"
        ? `Payment of ₹${requestedAmount.toLocaleString("en-IN")} successful! Receipt ${receiptNo} generated.`
        : `Partial payment of ₹${requestedAmount.toLocaleString("en-IN")} recorded. Remaining balance: ₹${(total - nextPaid).toLocaleString("en-IN")}.`,
      fee,
      transaction,
      receiptNo,
    });
  }),
);

/* ---------------- Admin & Accountant Finance Summary & Revenue Breakdown ---------------- */
router.get(
  "/finance/summary",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (_, res) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const [fees, libIssues, entries, salaries, txnsToday] = await Promise.all([
      Fee.find({ isDeleted: { $ne: true } }, "title amount paidAmount status paidAt").lean(),
      BookIssue.find({}, "totalDue fineAmount extraCharges lateFine fineStatus").lean(),
      FinanceEntry.find().lean(),
      SalaryRecord.find().lean(),
      PaymentTransaction.find({
        paidAt: { $gte: new Date(`${todayStr}T00:00:00.000Z`) },
      }, "amount").lean(),
    ]);

    let tuitionFees = 0;
    let transportFees = 0;
    let examAndAdmissionFees = 0;
    let pendingFeeReceivables = 0;

    for (const f of fees) {
      const total = Number(f.amount || 0);
      const paid = f.status === "paid" ? total : f.status === "partial" ? Number(f.paidAmount || 0) : 0;
      const pending = Math.max(0, total - paid);
      pendingFeeReceivables += pending;
      if (paid > 0) {
        if (/transport|bus/i.test(f.title)) transportFees += paid;
        else if (/exam|admission|lab/i.test(f.title)) examAndAdmissionFees += paid;
        else tuitionFees += paid;
      }
    }

    const todayCollection = txnsToday.reduce((s, t) => s + Number(t.amount || 0), 0);

    let libraryFinesCollected = 0;
    let libraryFinesPending = 0;
    for (const b of libIssues) {
      const amt = Number(b.totalDue || (b.fineAmount || 0) + (b.extraCharges || 0) || b.lateFine || 0);
      if (amt <= 0) continue;
      if (b.fineStatus === "Paid") libraryFinesCollected += amt;
      else if (b.fineStatus === "Unpaid") libraryFinesPending += amt;
    }

    const otherIncome = entries.filter(e => e.type === "Income").reduce((s, e) => s + Number(e.amount || 0), 0);
    const otherExpenses = entries.filter(e => e.type === "Expense").reduce((s, e) => s + Number(e.amount || 0), 0);
    const salariesPaid = salaries.filter(s => s.status === "Paid").reduce((sum, s) => sum + Number(s.netSalary || 0), 0);
    const salariesPending = salaries.filter(s => s.status === "Pending").reduce((sum, s) => sum + Number(s.netSalary || 0), 0);

    const totalRevenueCollected = tuitionFees + transportFees + examAndAdmissionFees + libraryFinesCollected + otherIncome;
    const totalPendingReceivables = pendingFeeReceivables + libraryFinesPending;
    const totalOutflow = salariesPaid + otherExpenses;
    const netBalance = totalRevenueCollected - totalOutflow;

    return res.json({
      breakdown: {
        tuitionFees,
        transportFees,
        examAndAdmissionFees,
        libraryFinesCollected,
        otherIncome,
      },
      totals: {
        todayCollection,
        totalRevenueCollected,
        totalPendingReceivables,
        salariesPaid,
        salariesPending,
        otherExpenses,
        netBalance,
      },
    });
  }),
);

/* ---------------- Unified Income vs Expense Ledger ---------------- */
async function buildLedger() {
  const [fees, libIssues, entries, salaries] = await Promise.all([
    Fee.find({ isDeleted: { $ne: true }, status: { $in: ["paid", "partial"] } })
      .populate("student", "name className")
      .lean(),
    BookIssue.find({ fineStatus: "Paid" }).populate("studentId", "name").lean(),
    FinanceEntry.find().lean(),
    SalaryRecord.find({ status: "Paid" }).populate("staffId", "name department").lean(),
  ]);

  const rows = [];
  for (const f of fees) {
    const amt = f.status === "paid" ? Number(f.amount || 0) : Number(f.paidAmount || 0);
    if (amt <= 0) continue;
    const dt = (f.paidAt ? new Date(f.paidAt) : new Date(f.createdAt)).toISOString().slice(0, 10);
    rows.push({
      id: `fee-${f._id}`,
      type: "Income",
      category: /transport|bus/i.test(f.title) ? "Transport Fee" : /exam|admission|lab/i.test(f.title) ? "Exam / Lab Fee" : "Tuition Fee",
      title: `${f.title} — ${f.student?.name || "Student"}`,
      amount: amt,
      date: dt,
      month: monthLabel(dt),
      paymentMode: f.paymentMode || "Online",
      referenceNo: f.receiptNo || f.transactionRef || "",
      manual: false,
    });
  }
  for (const b of libIssues) {
    const amt = Number(b.totalDue || b.lateFine || 0);
    if (amt <= 0) continue;
    const dt = (b.returnDate || new Date(b.updatedAt).toISOString().slice(0, 10));
    rows.push({
      id: `lib-${b._id}`,
      type: "Income",
      category: "Library Fine",
      title: `Library Fine — ${b.studentId?.name || "Borrower"}`,
      amount: amt,
      date: dt,
      month: monthLabel(dt),
      paymentMode: "Cash / Desk",
      referenceNo: `LIB-${String(b._id).slice(-5).toUpperCase()}`,
      manual: false,
    });
  }
  for (const s of salaries) {
    const dt = (s.paidAt ? new Date(s.paidAt) : new Date(s.updatedAt)).toISOString().slice(0, 10);
    rows.push({
      id: `sal-${s._id}`,
      type: "Expense",
      category: "Staff Salary",
      title: `Salary (${s.month}) — ${s.staffId?.name || "Staff"}`,
      amount: Number(s.netSalary || 0),
      date: dt,
      month: s.month,
      paymentMode: s.paymentMode || "Bank Transfer",
      referenceNo: s.transactionRef || "",
      manual: false,
    });
  }
  for (const e of entries) {
    rows.push({
      id: String(e._id),
      type: e.type,
      category: e.category,
      title: e.title,
      amount: Number(e.amount || 0),
      date: e.date,
      month: e.month,
      paymentMode: e.paymentMode,
      referenceNo: e.referenceNo || "",
      manual: true,
    });
  }
  return rows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

router.get(
  "/finance/ledger",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    let rows = await buildLedger();
    if (req.query.type && ["Income", "Expense"].includes(req.query.type)) {
      rows = rows.filter(r => r.type === req.query.type);
    }
    if (req.query.category && req.query.category !== "All") {
      rows = rows.filter(r => r.category === req.query.category);
    }
    if (req.query.q?.trim()) {
      const q = req.query.q.trim().toLowerCase();
      rows = rows.filter(r => `${r.title} ${r.category} ${r.referenceNo}`.toLowerCase().includes(q));
    }
    return res.json(rows);
  }),
);

router.get(
  "/finance/ledger/csv",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (_, res) => {
    const rows = await buildLedger();
    const csv = toCsv(rows, ["date", "type", "category", "title", "amount", "paymentMode", "referenceNo"]);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="schoolsphere-ledger-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(csv);
  }),
);

router.post(
  "/finance/entries",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    const { type, category, title, amount, date, paymentMode, referenceNo, notes } = req.body;
    if (!["Income", "Expense"].includes(type) || !category || !title || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({ message: "Valid type, category, title and amount are required." });
    }
    const d = date || new Date().toISOString().slice(0, 10);
    const entry = await FinanceEntry.create({
      type,
      category,
      title,
      amount: Number(amount),
      date: d,
      month: monthLabel(d),
      year: new Date(d).getFullYear(),
      paymentMode: paymentMode || "Bank Transfer",
      referenceNo: referenceNo || "",
      notes: notes || "",
      createdBy: req.user._id,
    });
    await audit(req, "created", "financeentry", `${type}: ${title} (₹${amount})`);
    return res.status(201).json(entry);
  }),
);

router.delete(
  "/finance/entries/:id",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    await FinanceEntry.findByIdAndDelete(req.params.id);
    await audit(req, "deleted", "financeentry", req.params.id);
    return res.json({ message: "Entry deleted." });
  }),
);

/* ---------------- Staff Payroll / Salary Slips ---------------- */
router.get(
  "/payroll/my-slips",
  auth,
  allow("teacher", "librarian", "accountant"),
  asyncHandler(async (req, res) => {
    const records = await SalaryRecord.find({ staffId: req.user._id })
      .populate("staffId", "name email role department designation employeeId")
      .sort({ year: -1, createdAt: -1 })
      .limit(200)
      .lean();
    return res.json(records);
  }),
);

router.get(
  "/payroll/salaries",
  auth,
  allow("admin", "accountant", "teacher", "librarian"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = ["admin", "accountant"].includes(role) ? {} : { staffId: req.user._id };
    if (req.query.month && req.query.month !== "All") filter.month = req.query.month;
    const records = await SalaryRecord.find(filter)
      .populate("staffId", "name email role department designation employeeId")
      .sort({ year: -1, createdAt: -1 })
      .limit(500)
      .lean();
    return res.json(records);
  }),
);

router.post(
  "/payroll/generate",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    const month = String(req.body.month || "December 2026");
    const year = Number(req.body.year || 2026);
    const staff = await User.find({ role: { $in: ["teacher", "librarian", "accountant"] }, isDeleted: { $ne: true } }).lean();
    let created = 0;
    for (const s of staff) {
      const exists = await SalaryRecord.exists({ staffId: s._id, month, year });
      if (exists) continue;
      const basicSalary = baseSalaryFor(s);
      const allowances = Math.round(basicSalary * 0.15);
      const deductions = Math.round(basicSalary * 0.05);
      await SalaryRecord.create({
        staffId: s._id,
        month,
        year,
        basicSalary,
        allowances,
        deductions,
        netSalary: basicSalary + allowances - deductions,
        status: "Pending",
      });
      created++;
    }
    await audit(req, "generated", "payroll", `${month}: ${created} records`);
    return res.json({ message: `Generated ${created} salary record(s) for ${month}.`, created });
  }),
);

router.patch(
  "/payroll/:id",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    const existing = await SalaryRecord.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Salary record not found." });
    const basicSalary = Number(req.body.basicSalary ?? existing.basicSalary);
    const allowances = Number(req.body.allowances ?? existing.allowances);
    const deductions = Number(req.body.deductions ?? existing.deductions);
    const netSalary = Math.max(0, basicSalary + allowances - deductions);
    const updated = await SalaryRecord.findByIdAndUpdate(
      req.params.id,
      { basicSalary, allowances, deductions, netSalary, notes: req.body.notes ?? existing.notes },
      { new: true },
    ).populate("staffId", "name email role department designation employeeId");
    return res.json(updated);
  }),
);

router.patch(
  "/payroll/:id/pay",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    const existing = await SalaryRecord.findById(req.params.id).populate("staffId", "name");
    if (!existing) return res.status(404).json({ message: "Salary record not found." });
    existing.status = "Paid";
    existing.paymentMode = req.body.paymentMode || "Bank Transfer";
    existing.transactionRef = req.body.transactionRef || `SAL-${Date.now().toString().slice(-8)}`;
    existing.paidAt = new Date();
    await existing.save();
    await audit(req, "paid-salary", "payroll", `${existing.staffId?.name} · ${existing.month} · ₹${existing.netSalary}`);
    return res.json(existing);
  }),
);

export default router;
