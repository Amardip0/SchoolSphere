import express from "express";
import {
  ScholarshipRule,
  TopperEntry,
  SyllabusResource,
  VirtualClass,
  SchoolInfo,
  Fee,
  Mark,
  User,
} from "./models.js";
import { auth, allow, audit, asyncHandler, roleOf, childIds, getTeacherScope } from "./middleware.js";

const router = express.Router();

const DEFAULT_RULES = [
  { title: "Chetwode Gold Scholar", minPct: 95, maxPct: 100, waiverPercent: 50, description: "50% Tuition Fee Waiver for 95%–100% scorers." },
  { title: "Academic Excellence", minPct: 90, maxPct: 94.99, waiverPercent: 25, description: "25% Tuition Fee Waiver for 90%–94.99% scorers." },
  { title: "Merit Scholar", minPct: 85, maxPct: 89.99, waiverPercent: 15, description: "15% Tuition Fee Waiver for 85%–89.99% scorers." },
  { title: "Appreciation Grant", minPct: 75, maxPct: 84.99, waiverPercent: 5, description: "5% Tuition Fee Waiver for 75%–84.99% scorers." },
];

async function getActiveRules() {
  const rules = await ScholarshipRule.find({ isActive: true }).sort({ minPct: -1 }).lean();
  return rules.length ? rules : DEFAULT_RULES;
}

function matchRule(pct, rules) {
  if (pct === null || pct === undefined || !Number.isFinite(Number(pct))) return null;
  const val = Number(pct);
  return rules.find(r => val >= Number(r.minPct) && val <= Number(r.maxPct)) || null;
}

async function getStudentFinalPctMap(studentIds) {
  const allMarks = await Mark.find({ student: { $in: studentIds }, published: true }).lean();
  const byStudent = new Map();
  for (const m of allMarks) {
    const k = String(m.student);
    if (!byStudent.has(k)) byStudent.set(k, []);
    byStudent.get(k).push(m);
  }
  const out = new Map();
  for (const sid of studentIds) {
    const list = byStudent.get(String(sid)) || [];
    if (!list.length) continue;
    const finals = list.filter(m => /final|annual/i.test(m.exam || ""));
    const basis = finals.length ? finals : list;
    const score = basis.reduce((s, x) => s + Number(x.score || 0), 0);
    const max = basis.reduce((s, x) => s + Number(x.maxScore || 0), 0);
    if (max > 0) out.set(String(sid), Math.round((score / max) * 10000) / 100);
  }
  return out;
}

/* ================= 1. Merit Scholarship Rules & Overrides ================= */
router.get(
  "/scholarships/rules",
  auth,
  asyncHandler(async (_, res) => {
    const rules = await ScholarshipRule.find().sort({ minPct: -1 }).lean();
    return res.json(rules);
  }),
);

router.post(
  "/scholarships/rules",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { title, minPct, maxPct, waiverPercent, description } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: "Title is required." });
    const rule = await ScholarshipRule.create({
      title: title.trim(),
      minPct: Number(minPct),
      maxPct: Number(maxPct),
      waiverPercent: Number(waiverPercent),
      description: String(description || "").trim(),
      isActive: true,
    });
    await audit(req, "created", "scholarshiprule", `${rule.title}: ${rule.minPct}-${rule.maxPct}% => ${rule.waiverPercent}% waiver`);
    return res.status(201).json(rule);
  }),
);

router.patch(
  "/scholarships/rules/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const allowed = ["title", "minPct", "maxPct", "waiverPercent", "description", "isActive"];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([k, v]) => allowed.includes(k) && v !== undefined),
    );
    const rule = await ScholarshipRule.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!rule) return res.status(404).json({ message: "Scholarship rule not found." });
    await audit(req, "updated", "scholarshiprule", `${rule.title}: ${rule.waiverPercent}%`);
    return res.json(rule);
  }),
);

router.delete(
  "/scholarships/rules/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    await ScholarshipRule.findByIdAndDelete(req.params.id);
    await audit(req, "deleted", "scholarshiprule", req.params.id);
    return res.json({ message: "Scholarship rule deleted." });
  }),
);

// Admin manual override (Sports Quota / Sibling Discount)
router.patch(
  "/fees/:id/scholarship",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const fee = await Fee.findById(req.params.id).populate("student", "name className section");
    if (!fee) return res.status(404).json({ message: "Fee record not found." });
    const baseAmount = Number(req.body.baseAmount ?? (fee.baseAmount || fee.amount));
    const scholarshipPercent = Math.min(100, Math.max(0, Number(req.body.scholarshipPercent ?? 0)));
    const scholarshipTitle = String(req.body.scholarshipTitle || "Special Grant").trim();
    const waiverOverrideReason = String(req.body.waiverOverrideReason || "").trim();
    const scholarshipDiscount = Math.round((baseAmount * scholarshipPercent) / 100);
    const netAmount = Math.max(0, baseAmount - scholarshipDiscount);

    fee.baseAmount = baseAmount;
    fee.scholarshipTitle = scholarshipTitle;
    fee.scholarshipPercent = scholarshipPercent;
    fee.scholarshipDiscount = scholarshipDiscount;
    fee.waiverOverrideReason = waiverOverrideReason;
    fee.amount = netAmount;
    await fee.save();

    await audit(req, "scholarship-override", "fee", `${fee.student?.name || "Student"} · ${scholarshipTitle} (${scholarshipPercent}% off ₹${baseAmount} => ₹${netAmount}) ${waiverOverrideReason}`);
    return res.json(fee);
  }),
);

/* ================= 2. Annual 5% Automatic Fee Hike Logic ================= */
router.get(
  "/finance/fee-hike-settings",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (_, res) => {
    const info = await SchoolInfo.findOne({ key: "main" }).select("annualFeeHikePercent").lean();
    return res.json({ annualFeeHikePercent: info?.annualFeeHikePercent ?? 5 });
  }),
);

router.put(
  "/finance/fee-hike-settings",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const pct = Math.min(50, Math.max(0, Number(req.body.annualFeeHikePercent ?? 5)));
    const info = await SchoolInfo.findOneAndUpdate(
      { key: "main" },
      { annualFeeHikePercent: pct },
      { new: true, upsert: true },
    ).select("annualFeeHikePercent");
    await audit(req, "updated", "fee-hike", `Annual fee hike set to ${pct}%`);
    return res.json({ annualFeeHikePercent: info.annualFeeHikePercent });
  }),
);

router.get(
  "/finance/fee-projection",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    const info = await SchoolInfo.findOne({ key: "main" }).select("annualFeeHikePercent").lean();
    const hikePercent = Number(req.query.hikePercent ?? info?.annualFeeHikePercent ?? 5);
    const rules = await getActiveRules();
    const students = await User.find({ role: "student", isDeleted: { $ne: true }, status: "active" })
      .select("name className section rollNo")
      .sort({ className: 1, name: 1 })
      .lean();
    const pctMap = await getStudentFinalPctMap(students.map(s => s._id));

    const BASE_TUITION_BY_CLASS = {
      JKG: 7000, SKG: 7200, "1": 7800, "2": 7800, "3": 8000, "4": 8000, "5": 8200,
      "6": 8500, "7": 8500, "8": 8800, "9": 9200, "10": 9500, "11": 10500, "12": 10800,
    };

    const classSummary = Object.entries(BASE_TUITION_BY_CLASS).map(([className, currentTuition]) => {
      const nextBaseTuition = Math.round(currentTuition * (1 + hikePercent / 100));
      const nextTransport = Math.round(1350 * (1 + hikePercent / 100));
      const nextExam = Math.round(3600 * (1 + hikePercent / 100));
      return { className, currentTuition, hikePercent, nextBaseTuition, nextTransport, nextExam };
    });

    const eligibleScholars = students
      .map(s => {
        const finalPct = pctMap.get(String(s._id));
        const rule = matchRule(finalPct, rules);
        if (!rule) return null;
        const base = BASE_TUITION_BY_CLASS[s.className] || 8500;
        const hiked = Math.round(base * (1 + hikePercent / 100));
        const discount = Math.round((hiked * rule.waiverPercent) / 100);
        return {
          _id: s._id,
          name: s.name,
          className: s.className,
          section: s.section,
          finalPct,
          scholarshipTitle: rule.title,
          scholarshipPercent: rule.waiverPercent,
          hikedBaseFee: hiked,
          scholarshipDiscount: discount,
          netPayable: hiked - discount,
        };
      })
      .filter(Boolean)
      .slice(0, 60);

    return res.json({ hikePercent, rules, classSummary, eligibleScholars });
  }),
);

router.post(
  "/finance/generate-next-year-fees",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    const targetYear = String(req.body.targetYear || "2027-28");
    const info = await SchoolInfo.findOne({ key: "main" }).select("annualFeeHikePercent").lean();
    const hikePercent = Number(req.body.hikePercent ?? info?.annualFeeHikePercent ?? 5);
    const rules = await getActiveRules();
    const students = await User.find({ role: "student", isDeleted: { $ne: true }, status: "active" })
      .select("name className section")
      .lean();
    const pctMap = await getStudentFinalPctMap(students.map(s => s._id));

    const BASE_TUITION_BY_CLASS = {
      JKG: 7000, SKG: 7200, "1": 7800, "2": 7800, "3": 8000, "4": 8000, "5": 8200,
      "6": 8500, "7": 8500, "8": 8800, "9": 9200, "10": 9500, "11": 10500, "12": 10800,
    };

    let createdCount = 0;
    let totalDiscount = 0;
    for (const s of students) {
      const title = `Term 1 Tuition Fee (${targetYear})`;
      const exists = await Fee.exists({ student: s._id, title, isDeleted: { $ne: true } });
      if (exists) continue;
      const base = BASE_TUITION_BY_CLASS[s.className] || 8500;
      const hikedBase = Math.round(base * (1 + hikePercent / 100));
      const finalPct = pctMap.get(String(s._id));
      const rule = matchRule(finalPct, rules);
      const waiverPct = rule ? rule.waiverPercent : 0;
      const discount = Math.round((hikedBase * waiverPct) / 100);
      totalDiscount += discount;

      await Fee.create({
        student: s._id,
        title,
        academicYear: targetYear,
        baseAmount: hikedBase,
        scholarshipTitle: rule ? rule.title : "",
        scholarshipPercent: waiverPct,
        scholarshipDiscount: discount,
        amount: Math.max(0, hikedBase - discount),
        dueDate: "2027-04-15",
        status: "due",
        recordedBy: req.user._id,
      });
      createdCount += 1;
    }

    await audit(req, "generated-next-year-fees", "fee", `${targetYear}: ${createdCount} fee(s), +${hikePercent}% hike, ₹${totalDiscount} total merit waiver`);
    return res.json({
      message: `Generated ${createdCount} fee record(s) for ${targetYear} with +${hikePercent}% annual hike and ₹${totalDiscount.toLocaleString("en-IN")} total Merit Scholarship waivers.`,
      createdCount,
      totalDiscount,
    });
  }),
);

/* ================= 3. Public Toppers & Hall of Fame ================= */
router.get(
  "/toppers/public",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.category && req.query.category !== "All") filter.category = req.query.category;
    if (req.query.year && req.query.year !== "All") filter.year = req.query.year;
    if (req.query.featured === "true") filter.isFeatured = true;
    const toppers = await TopperEntry.find(filter).sort({ isFeatured: -1, percentage: -1, year: -1 }).lean();
    return res.json(toppers);
  }),
);

router.post(
  "/toppers",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const doc = await TopperEntry.create(req.body);
    await audit(req, "created", "topper", `${doc.name} (${doc.category})`);
    return res.status(201).json(doc);
  }),
);

router.delete(
  "/toppers/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    await TopperEntry.findByIdAndDelete(req.params.id);
    return res.json({ message: "Topper entry removed." });
  }),
);

router.post(
  "/toppers/sync-from-results",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const students = await User.find({ role: "student", isDeleted: { $ne: true }, status: "active" })
      .select("name className photoUrl academicYear")
      .lean();
    const pctMap = await getStudentFinalPctMap(students.map(s => s._id));
    const bestByClass = new Map();
    for (const s of students) {
      const pct = pctMap.get(String(s._id));
      if (!pct) continue;
      const prev = bestByClass.get(s.className);
      if (!prev || pct > prev.percentage) {
        bestByClass.set(s.className, { student: s, percentage: pct });
      }
    }
    let synced = 0;
    for (const [cls, { student, percentage }] of bestByClass.entries()) {
      const category = cls === "10" ? "Board Topper Class 10" : cls === "12" ? "Board Topper Class 12" : "School Academic Topper";
      const exists = await TopperEntry.exists({ name: student.name, className: cls, year: student.academicYear || "2026-27" });
      if (exists) continue;
      await TopperEntry.create({
        name: student.name,
        photoUrl: student.photoUrl || "",
        year: student.academicYear || "2026-27",
        category,
        className: cls,
        percentage,
        rank: "Rank 1",
        achievementNote: `Class ${cls} Topper synced from published Final/Annual exam results.`,
        isFeatured: cls === "10" || cls === "12",
      });
      synced += 1;
    }
    await audit(req, "synced", "toppers", `Synced ${synced} class toppers from results`);
    return res.json({ message: `Synced ${synced} new topper(s) from published results.`, synced });
  }),
);

/* ================= 4. Multi-Board Syllabus & Revision Library ================= */
router.get(
  "/syllabus/public",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.className && req.query.className !== "All") filter.className = req.query.className;
    if (req.query.wing && req.query.wing !== "All") filter.wing = req.query.wing;
    if (req.query.subject && req.query.subject !== "All") filter.subject = req.query.subject;
    if (req.query.boardReference && req.query.boardReference !== "All") filter.boardReference = req.query.boardReference;
    if (req.query.type && req.query.type !== "All") filter.type = req.query.type;
    const rank = c => (c === "JKG" ? -2 : c === "SKG" ? -1 : Number(c) || 99);
    let items = await SyllabusResource.find(filter).lean();
    items.sort((a, b) => rank(a.className) - rank(b.className) || String(a.subject || "").localeCompare(String(b.subject || "")));
    if (req.query.q?.trim()) {
      const q = req.query.q.trim().toLowerCase();
      items = items.filter(i => `${i.title} ${i.courseCode || ""} ${i.subject} ${i.wing || ""} ${i.description} ${(i.topicsCovered || []).join(" ")}`.toLowerCase().includes(q));
    }
    return res.json(items);
  }),
);

router.post(
  "/syllabus",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const { title, className, subject, boardReference, type, description, topicsCovered, fileUrl } = req.body;
    if (!title?.trim() || !className || !subject) {
      return res.status(400).json({ message: "Title, class, and subject are required." });
    }
    if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      if (!scope.classes.includes(String(className))) {
        return res.status(403).json({ message: "Teachers can only upload syllabus resources for their assigned classes." });
      }
    }
    const topics = Array.isArray(topicsCovered)
      ? topicsCovered.filter(Boolean)
      : String(topicsCovered || "").split(",").map(s => s.trim()).filter(Boolean);
    const doc = await SyllabusResource.create({
      title: title.trim(),
      className: String(className),
      subject: String(subject).trim(),
      boardReference: boardReference || "Combined Best Topics",
      type: type || "Full Syllabus",
      description: String(description || "").trim(),
      topicsCovered: topics,
      fileUrl: String(fileUrl || "").trim(),
      uploadedBy: req.user._id,
      uploadedByName: req.user.name || "Faculty",
    });
    await audit(req, "created", "syllabus", `${doc.title} (Class ${doc.className})`);
    return res.status(201).json(doc);
  }),
);

router.delete(
  "/syllabus/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await SyllabusResource.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Resource not found." });
    if (roleOf(req) === "teacher" && String(existing.uploadedBy) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only delete resources you uploaded." });
    }
    await SyllabusResource.findByIdAndDelete(req.params.id);
    return res.json({ message: "Syllabus resource deleted." });
  }),
);

/* ================= 5. Virtual Classes Module ================= */
router.get(
  "/virtual-classes",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = {};
    if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      filter.$or = [{ teacherId: req.user._id }, { className: { $in: scope.classes } }];
    } else if (role === "student") {
      filter.className = req.user.className;
    } else if (role === "parent") {
      const kids = await User.find({ _id: { $in: childIds(req.user) }, isDeleted: { $ne: true } }, "className").lean();
      filter.className = { $in: [...new Set(kids.map(k => k.className).filter(Boolean))] };
    }
    const classes = await VirtualClass.find(filter)
      .populate("teacherId", "name email")
      .sort({ date: 1, startTime: 1 })
      .lean();
    return res.json(classes);
  }),
);

router.post(
  "/virtual-classes",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const { title, className, section, subject, date, startTime, endTime, platform, meetingUrl } = req.body;
    if (!title?.trim() || !className || !subject || !date || !startTime || !endTime || !meetingUrl?.trim()) {
      return res.status(400).json({ message: "Title, class, subject, date, timings, and meeting URL are required." });
    }
    if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      if (!scope.classes.includes(String(className))) {
        return res.status(403).json({ message: "Teachers can only schedule virtual classes for their assigned classes." });
      }
    }
    const doc = await VirtualClass.create({
      title: title.trim(),
      className: String(className),
      section: String(section || "").trim(),
      subject: String(subject).trim(),
      teacherId: req.user._id,
      teacherName: req.user.name || "Faculty",
      date,
      startTime,
      endTime,
      platform: platform || "Google Meet",
      meetingUrl: meetingUrl.trim(),
      status: req.body.status || "Scheduled",
    });
    await audit(req, "scheduled", "virtualclass", `${doc.title} (Class ${doc.className})`);
    return res.status(201).json(doc);
  }),
);

router.patch(
  "/virtual-classes/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await VirtualClass.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Virtual class not found." });
    if (roleOf(req) === "teacher" && String(existing.teacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only update your own virtual classes." });
    }
    const allowed = ["title", "className", "section", "subject", "date", "startTime", "endTime", "platform", "meetingUrl", "status"];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([k, v]) => allowed.includes(k) && v !== undefined),
    );
    const updated = await VirtualClass.findByIdAndUpdate(req.params.id, update, { new: true });
    return res.json(updated);
  }),
);

router.delete(
  "/virtual-classes/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await VirtualClass.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Virtual class not found." });
    if (roleOf(req) === "teacher" && String(existing.teacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only cancel/delete your own virtual classes." });
    }
    await VirtualClass.findByIdAndDelete(req.params.id);
    return res.json({ message: "Virtual class deleted." });
  }),
);

export default router;
