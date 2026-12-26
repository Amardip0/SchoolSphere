import express from "express";
import crypto from "node:crypto";
import multer from "multer";
import {
  User,
  Admin,
  Attendance,
  Mark,
  Fee,
  Announcement,
  BusRoute,
  PTM,
  Grievance,
  ExamSchedule,
  LibraryBook,
  BookIssue,
  NotificationLog,
  PromotionHistory,
  Activity,
  Note,
  Timetable,
  Admission,
  LetterRecord,
  Achievement,
  SchoolInfo,
  Quiz,
  QuizAttempt,
  TcRequest,
  AcademicEvent,
} from "./models.js";
import { auth, allow, audit, asyncHandler, roleOf, childIds, getTeacherScope } from "./middleware.js";
import { uploadAsset, getStorageMode } from "./services/storageService.js";
import { triggerAlert } from "./services/alertService.js";

const router = express.Router();

const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const CLASS_ORDER = ["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const nextClass = cls => {
  const idx = CLASS_ORDER.indexOf(String(cls));
  if (idx === -1) return "Alumni";
  if (idx === CLASS_ORDER.length - 1) return "Alumni";
  return CLASS_ORDER[idx + 1];
};

const ensureCardCode = async user => {
  if (user.cardCode) return user.cardCode;
  const code = `SA-${String(user.role || "USR").slice(0, 3).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  user.cardCode = code;
  await user.save();
  return code;
};

const toCsv = (rows, columns) => {
  const esc = v => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(","), ...rows.map(row => columns.map(col => esc(row[col])).join(","))].join("\n");
};

/* ---------------- Cloud Storage Upload ---------------- */
router.get("/storage/mode", auth, allow("admin"), (_, res) => {
  res.json({ mode: getStorageMode() });
});

router.post(
  "/storage/upload",
  auth,
  memoryUpload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "Choose a file to upload." });
    const folder = String(req.body.folder || "schoolsphere").replace(/[^a-zA-Z0-9/_-]/g, "");
    const result = await uploadAsset({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      folder,
    });
    await audit(req, "uploaded", "file", `${result.fileName} (${result.provider})`);
    return res.status(201).json(result);
  }),
);

/* ---------------- Digital ID Cards & Public Verification ---------------- */
router.get(
  "/verify-id/:cardCode",
  asyncHandler(async (req, res) => {
    const code = String(req.params.cardCode || "").trim().toUpperCase();
    if (!code) return res.status(400).json({ message: "Invalid card code." });
    const user = await User.findOne({ cardCode: code, isDeleted: { $ne: true } })
      .select("name role className section status cardCode academicYear")
      .lean();
    if (!user) return res.status(404).json({ message: "ID card not found or inactive." });
    return res.json({
      cardCode: user.cardCode,
      name: user.name,
      role: user.role,
      className: user.role === "student" ? `${user.className || ""}${user.section ? ` - ${user.section}` : ""}` : null,
      academicYear: user.academicYear || "2026-27",
      status: user.status === "inactive" ? "Inactive" : "Active",
    });
  }),
);

router.get(
  "/id-cards/me",
  auth,
  asyncHandler(async (req, res) => {
    if (req.auth?.scope === "admin") {
      return res.json({
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: "admin",
        designation: "Principal / Administrator",
        cardCode: `SA-ADM-${String(req.user._id).slice(-6).toUpperCase()}`,
        academicYear: "2026-27",
        status: "active",
      });
    }
    const user = await User.findById(req.user._id).select("-password -emailOtpHash -resetOtpHash");
    if (!user) return res.status(404).json({ message: "Account not found." });
    await ensureCardCode(user);
    return res.json(user);
  }),
);

router.get(
  "/id-cards",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    let filter = { isDeleted: { $ne: true } };
    if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      const or = [{ _id: req.user._id }];
      if (scope.classTeacherOf) {
        or.push({ role: "student", className: scope.classTeacherOf });
      }
      filter = { isDeleted: { $ne: true }, $or: or };
    } else {
      if (req.query.role && ["student", "teacher", "parent", "librarian"].includes(req.query.role)) {
        filter.role = req.query.role;
      }
      if (req.query.className && req.query.className !== "All") {
        filter.className = req.query.className;
      }
    }
    const users = await User.find(filter)
      .select("-password -emailOtpHash -resetOtpHash")
      .sort({ className: 1, name: 1 })
      .limit(500);
    for (const user of users) {
      if (!user.cardCode) await ensureCardCode(user);
    }
    return res.json(users);
  }),
);

/* ---------------- Transport / Bus Routes ---------------- */
router.get(
  "/transport/routes",
  auth,
  asyncHandler(async (_, res) => {
    const routes = await BusRoute.find({ isDeleted: { $ne: true } }).sort({ routeNumber: 1 });
    return res.json(routes);
  }),
);

router.get(
  "/transport/my-route",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    let targetIds = [];
    if (role === "student") targetIds = [req.user._id];
    else if (role === "parent") targetIds = childIds(req.user);
    else return res.json([]);
    const students = await User.find({ _id: { $in: targetIds }, isDeleted: { $ne: true } })
      .select("name className busRouteId busStop")
      .populate("busRouteId");
    return res.json(students.filter(s => s.busRouteId && !s.busRouteId.isDeleted));
  }),
);

router.post(
  "/transport/routes",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { routeNumber, busNumber, driverName, driverPhone } = req.body;
    if (!routeNumber || !busNumber || !driverName || !driverPhone) {
      return res.status(400).json({ message: "Route number, bus number, driver name and phone are required." });
    }
    const route = await BusRoute.create({
      routeNumber: String(routeNumber).trim(),
      busNumber: String(busNumber).trim(),
      driverName: String(driverName).trim(),
      driverPhone: String(driverPhone).trim(),
      attendantName: String(req.body.attendantName || "").trim(),
      stops: Array.isArray(req.body.stops) ? req.body.stops : [],
      monthlyFee: Number(req.body.monthlyFee || 0),
      status: req.body.status || "active",
    });
    await audit(req, "created", "busroute", `${route.routeNumber} (${route.busNumber})`);
    return res.status(201).json(route);
  }),
);

router.patch(
  "/transport/routes/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const allowed = ["routeNumber", "busNumber", "driverName", "driverPhone", "attendantName", "stops", "monthlyFee", "status"];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([key, value]) => allowed.includes(key) && value !== undefined),
    );
    const route = await BusRoute.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!route) return res.status(404).json({ message: "Bus route not found." });
    await audit(req, "updated", "busroute", route.routeNumber);
    return res.json(route);
  }),
);

router.delete(
  "/transport/routes/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const route = await BusRoute.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id },
      { new: true },
    );
    if (!route) return res.status(404).json({ message: "Bus route not found." });
    await audit(req, "soft-deleted", "busroute", route.routeNumber);
    return res.json({ message: "Bus route moved to Trash." });
  }),
);

router.post(
  "/transport/assign",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { studentId, busRouteId, busStop } = req.body;
    const student = await User.findOneAndUpdate(
      { _id: studentId, role: "student", isDeleted: { $ne: true } },
      { busRouteId: busRouteId || null, busStop: busStop || "" },
      { new: true },
    ).populate("busRouteId");
    if (!student) return res.status(404).json({ message: "Student not found." });
    await audit(req, "assigned", "transport", `${student.name} -> ${busStop || "removed"}`);
    return res.json(student);
  }),
);

/* ---------------- PTM Scheduler & Grievances ---------------- */
router.get(
  "/ptms",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = {};
    if (role === "student" && req.user.className) {
      filter.$or = [{ className: req.user.className }, { className: "All Classes" }];
    } else if (role === "parent") {
      const children = await User.find({ _id: { $in: childIds(req.user) } }, "className").lean();
      const classes = [...new Set(children.map(c => c.className).filter(Boolean))];
      filter.$or = [{ className: { $in: classes } }, { className: "All Classes" }];
    }
    const items = await PTM.find(filter).sort({ date: 1, startTime: 1 }).limit(100);
    return res.json(items);
  }),
);

router.post(
  "/ptms",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { title, className, date, startTime, endTime, roomOrLink, agenda } = req.body;
    if (!title || !className || !date || !startTime || !endTime) {
      return res.status(400).json({ message: "Title, class, date and time slot are required." });
    }
    const ptm = await PTM.create({ title, className, date, startTime, endTime, roomOrLink, agenda, createdBy: req.user._id });
    await audit(req, "scheduled", "ptm", `${className} · ${date}`);
    return res.status(201).json(ptm);
  }),
);

router.delete(
  "/ptms/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const ptm = await PTM.findByIdAndDelete(req.params.id);
    if (!ptm) return res.status(404).json({ message: "PTM not found." });
    await audit(req, "deleted", "ptm", ptm.title);
    return res.json({ message: "PTM deleted." });
  }),
);

router.get(
  "/grievances",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = role === "admin" || role === "teacher" ? {} : { submittedBy: req.user._id };
    const items = await Grievance.find(filter).sort({ createdAt: -1 }).limit(200);
    return res.json(items);
  }),
);

router.post(
  "/grievances",
  auth,
  allow("student", "parent"),
  asyncHandler(async (req, res) => {
    const { category, subject, description } = req.body;
    if (!subject?.trim() || !description?.trim()) {
      return res.status(400).json({ message: "Subject and description are required." });
    }
    const item = await Grievance.create({
      submittedBy: req.user._id,
      submitterName: req.user.name,
      submitterRole: req.user.role,
      category: category || "Other",
      subject: subject.trim(),
      description: description.trim(),
      status: "Open",
    });
    await audit(req, "submitted", "grievance", `${item.category}: ${item.subject}`);
    return res.status(201).json(item);
  }),
);

router.patch(
  "/grievances/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { status, remarks } = req.body;
    if (!["Open", "In Progress", "Resolved"].includes(status)) {
      return res.status(400).json({ message: "Invalid status." });
    }
    const item = await Grievance.findByIdAndUpdate(
      req.params.id,
      { status, remarks: String(remarks || ""), handledBy: req.user._id },
      { new: true },
    );
    if (!item) return res.status(404).json({ message: "Grievance not found." });
    await audit(req, "updated", "grievance", `${item.subject} -> ${status}`);
    await triggerAlert({
      userIds: [item.submittedBy],
      title: `Feedback Status: ${status}`,
      message: `Your request "${item.subject}" is now ${status}.${remarks ? ` Remarks: ${remarks}` : ""}`,
      event: "grievance_updated",
      channels: ["in-app"],
    });
    return res.json(item);
  }),
);

/* ---------------- Exams, Admit Cards & Seating Plan ---------------- */
router.get(
  "/exams/schedules",
  auth,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.className && req.query.className !== "All") filter.className = req.query.className;
    if (req.query.examName) filter.examName = req.query.examName;
    const role = roleOf(req);
    if (role === "student" && req.user.className) filter.className = req.user.className;
    else if (role === "parent") {
      const children = await User.find({ _id: { $in: childIds(req.user) }, isDeleted: { $ne: true } }, "className").lean();
      const allowed = [...new Set(children.map(c => String(c.className || "")).filter(Boolean))];
      if (req.query.className && req.query.className !== "All") {
        filter.className = allowed.includes(String(req.query.className)) ? req.query.className : "__none__";
      } else {
        filter.className = { $in: allowed };
      }
    } else if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      filter.className = { $in: scope.classes };
    }
    const items = await ExamSchedule.find(filter).sort({ date: 1, startTime: 1 }).limit(300);
    return res.json(items);
  }),
);

router.post(
  "/exams/schedules",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { examName, className, subject, date, startTime, endTime, room, seatPrefix } = req.body;
    if (!examName || !className || !subject || !date || !startTime || !endTime) {
      return res.status(400).json({ message: "All exam schedule fields are required." });
    }
    const item = await ExamSchedule.create({ examName, className, subject, date, startTime, endTime, room, seatPrefix, createdBy: req.user._id });
    await audit(req, "created", "examschedule", `${examName} · ${className} · ${subject}`);
    return res.status(201).json(item);
  }),
);

router.delete(
  "/exams/schedules/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    await ExamSchedule.findByIdAndDelete(req.params.id);
    return res.json({ message: "Exam schedule deleted." });
  }),
);

router.patch(
  "/exams/admit-override/:studentId",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const student = await User.findOneAndUpdate(
      { _id: req.params.studentId, role: "student" },
      { admitCardOverride: Boolean(req.body.admitCardOverride) },
      { new: true },
    ).select("name className admitCardOverride");
    if (!student) return res.status(404).json({ message: "Student not found." });
    await audit(req, "updated", "admitCardOverride", `${student.name}: ${student.admitCardOverride}`);
    return res.json(student);
  }),
);

router.get(
  "/exams/admit-card/:studentId",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    let sid = req.params.studentId;
    if (sid === "me") {
      sid = role === "parent" ? childIds(req.user)[0] : String(req.user._id);
    }
    if (!sid) {
      return res.status(404).json({ message: "No linked student found for this account." });
    }
    if (role === "student" && sid !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied." });
    }
    if (role === "parent" && !childIds(req.user).includes(sid)) {
      return res.status(403).json({ message: "Access denied." });
    }
    const student = await User.findOne({ _id: sid, role: "student", isDeleted: { $ne: true } })
      .select("name email className section rollNo admissionNo photoUrl admitCardOverride academicYear")
      .lean();
    if (!student) return res.status(404).json({ message: "Student not found." });
    const pendingFees = await Fee.countDocuments({
      student: sid,
      isDeleted: { $ne: true },
      status: { $in: ["due", "pending", "overdue"] },
    });
    const cleared = pendingFees === 0 || Boolean(student.admitCardOverride);
    const examName = req.query.examName || undefined;
    const schedFilter = { className: student.className };
    if (examName) schedFilter.examName = examName;
    const schedule = await ExamSchedule.find(schedFilter).sort({ date: 1, startTime: 1 }).lean();
    return res.json({ student, pendingFees, cleared, schedule });
  }),
);

router.get(
  "/exams/seating-plan",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const className = req.query.className;
    if (!className) return res.status(400).json({ message: "Select a class." });
    const room = req.query.room || "Hall A";
    const students = await User.find({ role: "student", className, isDeleted: { $ne: true } })
      .select("name rollNo admissionNo section admitCardOverride")
      .sort({ rollNo: 1, name: 1 })
      .lean();
    const seats = students.map((s, idx) => ({
      seatNo: `${room.replace(/\s+/g, "").slice(0, 2).toUpperCase()}-${String(idx + 1).padStart(2, "0")}`,
      room,
      ...s,
    }));
    return res.json({ className, room, seats });
  }),
);

/* ---------------- Library (RBAC: Librarian & Admin full; Teacher/Student/Parent private) ---------------- */
router.get(
  "/library/summary",
  auth,
  allow("admin", "librarian"),
  asyncHandler(async (_, res) => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const dueSoonStr = new Date(now.getTime() + 3 * 86400000).toISOString().slice(0, 10);
    const [books, activeIssues, unpaidIssues] = await Promise.all([
      LibraryBook.find({ isDeleted: { $ne: true } }, "totalCopies availableCopies").lean(),
      BookIssue.find({ status: { $in: ["issued", "due_soon", "overdue", "renewed"] } }, "dueDate status").lean(),
      BookIssue.find({ fineStatus: "Unpaid" }, "totalDue fineAmount extraCharges lateFine").lean(),
    ]);
    const totalTitles = books.length;
    const totalCopies = books.reduce((s, b) => s + Number(b.totalCopies || 0), 0);
    const availableCopies = books.reduce((s, b) => s + Number(b.availableCopies || 0), 0);
    const issuedCount = activeIssues.length;
    const overdueCount = activeIssues.filter(i => i.dueDate < todayStr || i.status === "overdue").length;
    const dueSoonCount = activeIssues.filter(i => i.dueDate >= todayStr && i.dueDate <= dueSoonStr).length;
    const totalUnpaidFines = unpaidIssues.reduce(
      (s, i) => s + Number(i.totalDue || (i.fineAmount || 0) + (i.extraCharges || 0) || i.lateFine || 0),
      0,
    );
    return res.json({
      totalTitles,
      totalCopies,
      availableCopies,
      issuedCount,
      dueSoonCount,
      overdueCount,
      totalUnpaidFines,
    });
  }),
);

router.get(
  "/library/borrowers",
  auth,
  allow("admin", "librarian"),
  asyncHandler(async (_, res) => {
    const users = await User.find({ role: { $in: ["student", "teacher"] }, isDeleted: { $ne: true } })
      .select("name email role className section rollNo department")
      .sort({ role: 1, className: 1, name: 1 })
      .limit(1000)
      .lean();
    return res.json(users);
  }),
);

router.get(
  "/library/books",
  auth,
  asyncHandler(async (_, res) => {
    const books = await LibraryBook.find({ isDeleted: { $ne: true } }).sort({ title: 1 }).lean();
    return res.json(books);
  }),
);

router.post(
  "/library/books",
  auth,
  allow("admin", "librarian"),
  asyncHandler(async (req, res) => {
    const { title, author, isbn, category, totalCopies } = req.body;
    if (!title || !author) return res.status(400).json({ message: "Title and author are required." });
    const total = Math.max(1, Number(totalCopies || 1));
    const book = await LibraryBook.create({ title, author, isbn, category, totalCopies: total, availableCopies: total });
    await audit(req, "created", "librarybook", book.title);
    return res.status(201).json(book);
  }),
);

router.delete(
  "/library/books/:id",
  auth,
  allow("admin", "librarian"),
  asyncHandler(async (req, res) => {
    const book = await LibraryBook.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id },
      { new: true },
    );
    if (!book) return res.status(404).json({ message: "Book not found." });
    await audit(req, "soft-deleted", "librarybook", book.title);
    return res.json({ message: "Book moved to Trash." });
  }),
);

router.get(
  "/library/issues",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = {};
    if (role === "student" || role === "teacher") {
      // STRICT PRIVACY: Teachers only ever see their OWN borrowed books!
      filter.studentId = req.user._id;
    } else if (role === "parent") {
      filter.studentId = { $in: childIds(req.user) };
    }
    const issues = await BookIssue.find(filter)
      .populate("bookId", "title author isbn")
      .populate("studentId", "name className email role rollNo")
      .sort({ createdAt: -1 })
      .limit(400)
      .lean();
    return res.json(issues);
  }),
);

router.post(
  "/library/issue",
  auth,
  allow("admin", "librarian"),
  asyncHandler(async (req, res) => {
    const { bookId, studentId, dueDate } = req.body;
    if (!bookId || !studentId) {
      return res.status(400).json({ message: "Book and borrower are required." });
    }
    const activeCount = await BookIssue.countDocuments({
      studentId,
      status: { $in: ["issued", "due_soon", "overdue", "renewed"] },
    });
    if (activeCount >= 3) {
      return res.status(400).json({ message: "Borrower already has the maximum of 3 active books." });
    }
    const book = await LibraryBook.findOne({ _id: bookId, isDeleted: { $ne: true } });
    if (!book || book.availableCopies < 1) {
      return res.status(400).json({ message: "No copies available for this book." });
    }
    const finalDue = dueDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const issue = await BookIssue.create({
      bookId,
      studentId,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: finalDue,
      status: "issued",
      fineStatus: "None",
      issuedBy: req.user._id,
    });
    book.availableCopies -= 1;
    await book.save();
    await audit(req, "issued", "library", `${book.title}`);
    return res.status(201).json(issue);
  }),
);

router.patch(
  "/library/issues/:id/renew",
  auth,
  allow("admin", "librarian"),
  asyncHandler(async (req, res) => {
    const issue = await BookIssue.findById(req.params.id);
    if (!issue || ["returned", "damaged", "lost"].includes(issue.status)) {
      return res.status(400).json({ message: "Only active books can be renewed." });
    }
    if ((issue.renewCount || 0) >= 2) {
      return res.status(400).json({ message: "Maximum of 2 renewals already reached." });
    }
    const todayStr = new Date().toISOString().slice(0, 10);
    if (issue.dueDate < todayStr && issue.fineStatus === "Unpaid") {
      return res.status(400).json({ message: "Overdue fine must be cleared before renewal." });
    }
    const extendDays = Number(req.body.days) === 7 ? 7 : 14;
    const baseDate = issue.dueDate >= todayStr ? new Date(issue.dueDate) : new Date();
    baseDate.setDate(baseDate.getDate() + extendDays);
    issue.dueDate = baseDate.toISOString().slice(0, 10);
    issue.renewCount = (issue.renewCount || 0) + 1;
    issue.renewHistory = [...(issue.renewHistory || []), todayStr];
    issue.status = "renewed";
    await issue.save();
    await audit(req, "renewed", "library", `Extended to ${issue.dueDate}`);
    return res.json(issue);
  }),
);

const handleBookReturn = async (req, res) => {
  const id = req.params.id || req.params.issueId;
  const issue = await BookIssue.findById(id);
  if (!issue || ["returned", "damaged", "lost"].includes(issue.status)) {
    return res.status(400).json({ message: "Issue record already closed or missing." });
  }
  const today = new Date();
  const due = new Date(issue.dueDate);
  const overdueDays = Math.max(0, Math.floor((today - due) / (1000 * 60 * 60 * 24)));
  const fineAmount = overdueDays * 5;
  const condition = ["Good", "Damaged", "Lost"].includes(req.body.condition) ? req.body.condition : "Good";
  const extraCharges = Math.max(0, Number(req.body.extraCharges || (condition === "Damaged" ? 100 : condition === "Lost" ? 400 : 0)));
  const totalDue = fineAmount + extraCharges;

  issue.returnDate = today.toISOString().slice(0, 10);
  issue.condition = condition;
  issue.fineAmount = fineAmount;
  issue.lateFine = fineAmount;
  issue.extraCharges = extraCharges;
  issue.totalDue = totalDue;
  issue.fineStatus = totalDue > 0 ? "Unpaid" : "None";
  issue.status = condition === "Lost" ? "lost" : condition === "Damaged" ? "damaged" : "returned";
  issue.notes = String(req.body.notes || "");
  await issue.save();

  if (condition === "Lost") {
    await LibraryBook.findByIdAndUpdate(issue.bookId, { $inc: { totalCopies: -1 } });
  } else {
    await LibraryBook.findByIdAndUpdate(issue.bookId, { $inc: { availableCopies: 1 } });
  }
  await audit(req, "returned", "library", `${condition} · Total Due: ₹${totalDue}`);
  return res.json(issue);
};

router.patch("/library/issues/:id/return", auth, allow("admin", "librarian"), asyncHandler(handleBookReturn));
router.post("/library/return/:issueId", auth, allow("admin", "librarian"), asyncHandler(handleBookReturn));

router.patch(
  "/library/issues/:id/pay-fine",
  auth,
  allow("admin", "librarian"),
  asyncHandler(async (req, res) => {
    const issue = await BookIssue.findByIdAndUpdate(
      req.params.id,
      { fineStatus: "Paid" },
      { new: true },
    );
    if (!issue) return res.status(404).json({ message: "Issue record not found." });
    await audit(req, "paid-fine", "library", `Cleared ₹${issue.totalDue || issue.lateFine || 0}`);
    return res.json(issue);
  }),
);

/* ---------------- Year-End Promotion (Manual & Pass-Based Auto) ---------------- */
async function evaluateStudentMarks(studentIds, passThreshold = 33) {
  const allMarks = await Mark.find({ student: { $in: studentIds }, published: true }).lean();
  const byStudent = new Map();
  for (const m of allMarks) {
    const key = String(m.student);
    if (!byStudent.has(key)) byStudent.set(key, []);
    byStudent.get(key).push(m);
  }
  const results = new Map();
  for (const sid of studentIds) {
    const key = String(sid);
    const list = byStudent.get(key) || [];
    if (!list.length) {
      results.set(key, { percentage: null, resultStatus: "No Marks", recommendedAction: "Promote", examBasis: "None" });
      continue;
    }
    const finalRows = list.filter(m => /final|annual/i.test(m.exam || ""));
    const basisRows = finalRows.length ? finalRows : list;
    const totalScore = basisRows.reduce((sum, m) => sum + Number(m.score || 0), 0);
    const totalMax = basisRows.reduce((sum, m) => sum + Number(m.maxScore || 0), 0);
    const percentage = totalMax > 0 ? Math.round((totalScore / totalMax) * 1000) / 10 : 0;
    const passed = percentage >= passThreshold;
    results.set(key, {
      percentage,
      resultStatus: passed ? "Pass" : "Fail",
      recommendedAction: passed ? "Promote" : "Detain",
      examBasis: finalRows.length ? "Final / Annual Exam" : "Overall Published Marks",
    });
  }
  return results;
}

router.get(
  "/admin/promotion/preview",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const fromClass = String(req.query.fromClass || "");
    const sourceYear = String(req.query.sourceYear || "2026-27");
    const passThreshold = Math.min(100, Math.max(0, Number(req.query.passThreshold ?? 33)));
    if (!fromClass) return res.status(400).json({ message: "Select a source class." });
    const students = await User.find({
      role: "student",
      className: fromClass,
      isDeleted: { $ne: true },
      status: { $nin: ["alumni", "left", "inactive"] },
    })
      .select("name email className section rollNo cardCode academicYear")
      .sort({ section: 1, rollNo: 1, name: 1 })
      .lean();
    const evalMap = await evaluateStudentMarks(students.map(s => s._id), passThreshold);
    const enriched = students.map(s => ({
      ...s,
      ...(evalMap.get(String(s._id)) || { percentage: null, resultStatus: "No Marks", recommendedAction: "Promote", examBasis: "None" }),
    }));
    const passCount = enriched.filter(s => s.recommendedAction === "Promote").length;
    const detainCount = enriched.filter(s => s.recommendedAction === "Detain").length;
    return res.json({
      fromClass,
      toClass: nextClass(fromClass),
      sourceYear,
      passThreshold,
      passCount,
      detainCount,
      students: enriched,
    });
  }),
);

router.post(
  "/admin/promotion/run",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const {
      sourceYear = "2026-27",
      targetYear = "2027-28",
      fromClass,
      promoteIds = [],
      totalCount = 0,
      passThreshold = 33,
      mode = "manual",
    } = req.body;
    if (!fromClass || !Array.isArray(promoteIds)) {
      return res.status(400).json({ message: "Select a source class to run promotion." });
    }
    const toClass = nextClass(fromClass);
    const yearShort = String(targetYear).slice(2, 4) || "27";
    const studentsToPromote = promoteIds.length
      ? await User.find({ _id: { $in: promoteIds }, role: "student", className: fromClass, isDeleted: { $ne: true } })
          .sort({ section: 1, rollNo: 1, name: 1 })
      : [];
    const evalMap = await evaluateStudentMarks(studentsToPromote.map(s => s._id), Number(passThreshold || 33));

    // Start sequential roll numbering after any existing students in destination class
    const existingDest = toClass === "Alumni"
      ? []
      : await User.find({ role: "student", className: toClass, isDeleted: { $ne: true } }, "section").lean();
    const rollCounters = {};
    for (const d of existingDest) {
      const sec = d.section || "A";
      rollCounters[sec] = (rollCounters[sec] || 0) + 1;
    }

    let promotedCount = 0;
    for (const student of studentsToPromote) {
      const ev = evalMap.get(String(student._id)) || { percentage: null, resultStatus: "Pass" };
      const sec = student.section || "A";
      const nextRoll = toClass === "Alumni"
        ? student.rollNo
        : String((rollCounters[sec] = (rollCounters[sec] || 0) + 1)).padStart(2, "0");
      const clsTag = String(toClass).replace(/[^a-zA-Z0-9]/g, "");
      const nextCardCode = toClass === "Alumni"
        ? student.cardCode
        : `SA-${yearShort}-C${clsTag}-${sec}${nextRoll}-${String(student._id).slice(-3).toUpperCase()}`;

      student.academicHistory = Array.isArray(student.academicHistory) ? student.academicHistory : [];
      student.academicHistory.push({
        academicYear: student.academicYear || sourceYear,
        className: student.className,
        section: sec,
        rollNo: student.rollNo || "",
        cardCode: student.cardCode || "",
        percentage: ev.percentage,
        resultStatus: ev.resultStatus,
        promotedTo: toClass,
        promotedAt: new Date(),
      });

      if (toClass === "Alumni") {
        student.status = "alumni";
        student.academicYear = targetYear;
      } else {
        student.className = toClass;
        student.academicYear = targetYear;
        student.rollNo = nextRoll;
        student.cardCode = nextCardCode;
      }
      await student.save();
      promotedCount += 1;
    }

    const heldBackCount = Math.max(0, Number(totalCount) - promotedCount);
    const history = await PromotionHistory.create({
      sourceYear,
      targetYear,
      fromClass,
      toClass,
      promotedCount,
      heldBackCount,
      studentIds: studentsToPromote.map(s => s._id),
      promotedBy: req.user._id,
    });
    await audit(
      req,
      "promoted",
      "students",
      `${mode === "auto" ? "Auto-Promote" : "Bulk Promote"}: Class ${fromClass} → ${toClass} (${promotedCount} promoted, ${heldBackCount} detained, threshold ${passThreshold}%)`,
    );
    return res.json({
      message: `${promotedCount} student(s) promoted to ${toClass === "Alumni" ? "Alumni" : `Class ${toClass}`} with archived history, new roll numbers & automatic class teacher mapping. (${heldBackCount} held back.)`,
      history,
      promotedCount,
      heldBackCount,
    });
  }),
);

router.get(
  "/admin/backup/json",
  auth,
  allow("admin"),
  asyncHandler(async (_, res) => {
    const [admins, users, attendance, marks, notes, timetables, admissions, fees, announcements, letters, busRoutes, ptms, grievances, books, issues, activity] =
      await Promise.all([
        Admin.find({}, "-password").lean(),
        User.find({}, "-password -emailOtpHash -resetOtpHash").lean(),
        Attendance.find().lean(),
        Mark.find().lean(),
        Note.find().lean(),
        Timetable.find().lean(),
        Admission.find().lean(),
        Fee.find().lean(),
        Announcement.find().lean(),
        LetterRecord.find().lean(),
        BusRoute.find().lean(),
        PTM.find().lean(),
        Grievance.find().lean(),
        LibraryBook.find().lean(),
        BookIssue.find().lean(),
        Activity.find().sort({ createdAt: -1 }).limit(1000).lean(),
      ]);
    await audit({ user: null, auth: { scope: "admin" } }, "exported", "backup", "Full JSON backup");
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", `attachment; filename="schoolsphere-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    return res.send(JSON.stringify({ exportedAt: new Date().toISOString(), database: "schoolsphere", admins, users, attendance, marks, notes, timetables, admissions, fees, announcements, letters, busRoutes, ptms, grievances, books, issues, activity }, null, 2));
  }),
);

router.get(
  "/admin/backup/csv/:module",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const mod = req.params.module;
    let csv = "";
    if (mod === "students") {
      const rows = await User.find({ role: "student", isDeleted: { $ne: true } }, "name email className section rollNo phone academicYear status").lean();
      csv = toCsv(rows, ["name", "email", "className", "section", "rollNo", "phone", "academicYear", "status"]);
    } else if (mod === "fees") {
      const rows = await Fee.find({ isDeleted: { $ne: true } }).populate("student", "name className").lean();
      csv = toCsv(rows.map(r => ({ student: r.student?.name, className: r.student?.className, title: r.title, amount: r.amount, dueDate: r.dueDate, status: r.status, receiptNo: r.receiptNo })), ["student", "className", "title", "amount", "dueDate", "status", "receiptNo"]);
    } else if (mod === "attendance") {
      const rows = await Attendance.find().populate("student", "name className").lean();
      csv = toCsv(rows.map(r => ({ student: r.student?.name, className: r.className, date: r.date, status: r.status, note: r.note })), ["student", "className", "date", "status", "note"]);
    } else if (mod === "results") {
      const rows = await Mark.find().populate("student", "name className").lean();
      csv = toCsv(rows.map(r => ({ student: r.student?.name, className: r.student?.className, subject: r.subject, exam: r.exam, score: r.score, maxScore: r.maxScore, published: r.published })), ["student", "className", "subject", "exam", "score", "maxScore", "published"]);
    } else if (mod === "notices") {
      const rows = await Announcement.find({ isDeleted: { $ne: true } }).lean();
      csv = toCsv(rows, ["refNo", "title", "category", "audience", "className", "isPublic", "published"]);
    } else {
      return res.status(400).json({ message: "Unknown export module." });
    }
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="schoolsphere-${mod}-${new Date().toISOString().slice(0, 10)}.csv"`);
    return res.send(csv);
  }),
);

/* ---------------- Trash / Recycle Bin (Soft Delete Restore) ---------------- */
const TRASH_MODELS = {
  users: User,
  fees: Fee,
  announcements: Announcement,
  busroutes: BusRoute,
  librarybooks: LibraryBook,
};

router.get(
  "/admin/trash",
  auth,
  allow("admin"),
  asyncHandler(async (_, res) => {
    const [users, fees, announcements, busroutes, librarybooks] = await Promise.all([
      User.find({ isDeleted: true }, "name email role className deletedAt").lean(),
      Fee.find({ isDeleted: true }, "title amount status deletedAt").lean(),
      Announcement.find({ isDeleted: true }, "refNo title category deletedAt").lean(),
      BusRoute.find({ isDeleted: true }, "routeNumber busNumber driverName deletedAt").lean(),
      LibraryBook.find({ isDeleted: true }, "title author deletedAt").lean(),
    ]);
    return res.json({ users, fees, announcements, busroutes, librarybooks });
  }),
);

router.post(
  "/admin/trash/restore",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { collection, id } = req.body;
    const Model = TRASH_MODELS[collection];
    if (!Model || !id) return res.status(400).json({ message: "Valid collection and id required." });
    const restored = await Model.findByIdAndUpdate(id, { isDeleted: false, deletedAt: null, deletedBy: null }, { new: true });
    if (!restored) return res.status(404).json({ message: "Record not found." });
    await audit(req, "restored", collection, String(id));
    return res.json({ message: "Record restored successfully." });
  }),
);

router.delete(
  "/admin/trash/permanent",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { collection, id } = req.body;
    const Model = TRASH_MODELS[collection];
    if (!Model || !id) return res.status(400).json({ message: "Valid collection and id required." });
    await Model.findByIdAndDelete(id);
    await audit(req, "permanently-deleted", collection, String(id));
    return res.json({ message: "Record permanently deleted." });
  }),
);

/* ---------------- Notification / Alert Logs ---------------- */
router.get(
  "/admin/notification-logs",
  auth,
  allow("admin"),
  asyncHandler(async (_, res) => {
    const logs = await NotificationLog.find().sort({ createdAt: -1 }).limit(200);
    return res.json(logs);
  }),
);

router.post(
  "/admin/alerts/test",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { phone, email, message } = req.body;
    const results = await triggerAlert({
      phone,
      email,
      title: "Test Alert",
      message: message || "This is a test alert from SchoolSphere ERP.",
      event: "admin_test",
      channels: ["email", "sms", "whatsapp"],
    });
    return res.json({ message: "Test alert processed.", results });
  }),
);

/* ---------------- Home Summary, Achievements & Disclosure ---------------- */
router.get(
  "/home/summary",
  asyncHandler(async (_, res) => {
    const [
      students,
      teachers,
      busRoutes,
      libraryBooks,
      achievementsCount,
      achievements,
      tickerNotices,
      publicNotices,
      schoolInfo,
      upcomingPtms,
    ] = await Promise.all([
      User.countDocuments({ role: "student", isDeleted: { $ne: true } }),
      User.countDocuments({ role: "teacher", isDeleted: { $ne: true } }),
      BusRoute.countDocuments({ isDeleted: { $ne: true }, status: "active" }),
      LibraryBook.countDocuments({ isDeleted: { $ne: true } }),
      Achievement.countDocuments(),
      Achievement.find().sort({ createdAt: -1 }).limit(6).lean(),
      Announcement.find({ isPublic: true, published: { $ne: false }, isDeleted: { $ne: true } })
        .sort({ pinned: -1, publishedAt: -1, createdAt: -1 })
        .limit(3)
        .select("refNo title category publishedAt createdAt pinned")
        .lean(),
      Announcement.find({ isPublic: true, published: { $ne: false }, isDeleted: { $ne: true } })
        .sort({ pinned: -1, publishedAt: -1, createdAt: -1 })
        .limit(5)
        .select("refNo title summary category className publishedAt createdAt pinned")
        .lean(),
      SchoolInfo.findOne({ key: "main" }).lean(),
      PTM.find().sort({ date: 1 }).limit(4).select("title className date startTime roomOrLink").lean(),
    ]);
    return res.json({
      counts: { students, teachers, classes: 14, busRoutes, libraryBooks, achievements: achievementsCount },
      schoolInfo,
      achievements,
      tickerNotices,
      publicNotices,
      upcomingEvents: upcomingPtms,
    });
  }),
);

router.get(
  "/achievements/public",
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.category && req.query.category !== "All") filter.category = req.query.category;
    if (req.query.year && req.query.year !== "All") filter.year = req.query.year;
    const list = await Achievement.find(filter).sort({ year: -1, createdAt: -1 }).limit(100).lean();
    return res.json(list);
  }),
);

router.post(
  "/achievements",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { title, category, studentOrTeamName, className, year, position, description, imageUrl } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: "Title is required." });
    const item = await Achievement.create({
      title: title.trim(),
      category: category || "Academic",
      studentOrTeamName: studentOrTeamName || "Chetwode Crest Academy",
      className: className || "School",
      year: year || "2026-27",
      position: position || "Winner",
      description: description || "",
      imageUrl: imageUrl || "",
      createdBy: req.user._id,
    });
    await audit(req, "created", "achievement", item.title);
    return res.status(201).json(item);
  }),
);

router.delete(
  "/achievements/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const item = await Achievement.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Achievement not found." });
    await audit(req, "deleted", "achievement", item.title);
    return res.json({ message: "Achievement deleted." });
  }),
);

router.get(
  "/school-info/public",
  asyncHandler(async (_, res) => {
    const [info, teacherCount, studentCount] = await Promise.all([
      SchoolInfo.findOne({ key: "main" }).lean(),
      User.countDocuments({ role: "teacher", isDeleted: { $ne: true } }),
      User.countDocuments({ role: "student", isDeleted: { $ne: true } }),
    ]);
    return res.json({ info: info || {}, liveCounts: { teacherCount, studentCount } });
  }),
);

router.put(
  "/school-info",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const allowed = [
      "schoolName", "tagline", "board", "affiliationNo", "schoolCode", "udiseCode",
      "affiliationStatus", "validity", "trustName", "medium", "streams", "campusArea",
      "classrooms", "labs", "libraryBooksCount", "smartClasses", "sportsGround",
      "admissionsOpen", "principalName", "principalMessage", "contactEmail", "contactPhone", "address",
      "bankDetails", "officialBranding",
    ];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([k, v]) => allowed.includes(k) && v !== undefined),
    );
    const info = await SchoolInfo.findOneAndUpdate(
      { key: "main" },
      { $set: { ...update, key: "main" } },
      { upsert: true, new: true },
    );
    await audit(req, "updated", "schoolinfo", "Updated affiliation & disclosure details");
    return res.json(info);
  }),
);

/* ---------------- Weekly Quiz / Test Module ---------------- */
const gradeFor = pct => (pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B" : pct >= 60 ? "C" : pct >= 40 ? "D" : "F");

router.get(
  "/quizzes",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    let filter = {};
    if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      filter = { className: { $in: scope.classes } };
    } else if (role === "student") {
      filter = { className: req.user.className, isPublished: true };
    } else if (role === "parent") {
      const children = await User.find({ _id: { $in: childIds(req.user) } }, "className").lean();
      filter = { className: { $in: [...new Set(children.map(c => c.className).filter(Boolean))] }, isPublished: true };
    }
    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    if (role === "student") {
      const attempts = await QuizAttempt.find({ studentId: req.user._id }).lean();
      const map = new Map(attempts.map(a => [String(a.quizId), a]));
      return res.json(
        quizzes.map(q => ({
          ...q,
          questions: (q.questions || []).map(({ correctOptionIndex, ...rest }) => rest),
          myAttempt: map.get(String(q._id)) || null,
        })),
      );
    }
    if (role === "parent") {
      const cIds = childIds(req.user);
      const attempts = await QuizAttempt.find({ studentId: { $in: cIds } })
        .populate("studentId", "name className section rollNo")
        .lean();
      const map = new Map();
      for (const a of attempts) {
        const key = String(a.quizId);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(a);
      }
      return res.json(
        quizzes.map(q => ({
          ...q,
          questions: (q.questions || []).map(({ correctOptionIndex, ...rest }) => rest),
          childAttempts: map.get(String(q._id)) || [],
        })),
      );
    }
    return res.json(quizzes);
  }),
);

router.post(
  "/quizzes",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { title, className, subject, academicYear, term, weekNumber, durationMinutes, deadline, questions, isPublished } = req.body;
    if (!title?.trim() || !className || !subject || !Array.isArray(questions) || !questions.length) {
      return res.status(400).json({ message: "Title, class, subject and at least one question are required." });
    }
    if (roleOf(req) === "teacher") {
      const scope = getTeacherScope(req.user);
      if (!scope.classes.includes(String(className))) {
        return res.status(403).json({ message: "You can only create quizzes for your assigned classes." });
      }
    }
    const totalMarks = questions.reduce((sum, q) => sum + Number(q.marks || 1), 0);
    const quiz = await Quiz.create({
      title: title.trim(),
      className,
      subject,
      academicYear: academicYear || "2026-27",
      term: term || "Semester 1 / Term 1",
      weekNumber: Number(weekNumber || 1),
      durationMinutes: Number(durationMinutes || 15),
      deadline: deadline || "",
      questions,
      totalMarks,
      isPublished: Boolean(isPublished),
      createdBy: req.user._id,
    });
    await audit(req, "created", "quiz", `${quiz.title} (Class ${className})`);
    return res.status(201).json(quiz);
  }),
);

router.patch(
  "/quizzes/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await Quiz.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Quiz not found." });
    if (roleOf(req) === "teacher" && !getTeacherScope(req.user).classes.includes(String(existing.className))) {
      return res.status(403).json({ message: "Access denied." });
    }
    const updated = await Quiz.findByIdAndUpdate(
      req.params.id,
      { isPublished: Boolean(req.body.isPublished) },
      { new: true },
    );
    return res.json(updated);
  }),
);

router.delete(
  "/quizzes/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await Quiz.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Quiz not found." });
    if (roleOf(req) === "teacher" && !getTeacherScope(req.user).classes.includes(String(existing.className))) {
      return res.status(403).json({ message: "Access denied." });
    }
    await QuizAttempt.deleteMany({ quizId: existing._id });
    await Quiz.findByIdAndDelete(existing._id);
    return res.json({ message: "Quiz deleted." });
  }),
);

router.post(
  "/quizzes/:id/attempt",
  auth,
  allow("student"),
  asyncHandler(async (req, res) => {
    const quiz = await Quiz.findOne({ _id: req.params.id, isPublished: true, className: req.user.className });
    if (!quiz) return res.status(404).json({ message: "Quiz not found or not available for your class." });
    const exists = await QuizAttempt.findOne({ quizId: quiz._id, studentId: req.user._id });
    if (exists) return res.status(409).json({ message: "You have already submitted this quiz." });
    const answers = Array.isArray(req.body.answers) ? req.body.answers : [];
    let score = 0;
    quiz.questions.forEach((q, idx) => {
      if (Number(answers[idx]) === Number(q.correctOptionIndex)) {
        score += Number(q.marks || 1);
      }
    });
    const totalMarks = quiz.totalMarks || quiz.questions.length;
    const percentage = totalMarks ? Math.round((score / totalMarks) * 100) : 0;
    const attempt = await QuizAttempt.create({
      quizId: quiz._id,
      studentId: req.user._id,
      answers,
      score,
      totalMarks,
      percentage,
      grade: gradeFor(percentage),
    });
    return res.status(201).json(attempt);
  }),
);

router.get(
  "/quizzes/:id/results",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const quiz = await Quiz.findById(req.params.id).lean();
    if (!quiz) return res.status(404).json({ message: "Quiz not found." });
    const filter = { quizId: quiz._id };
    if (role === "student") filter.studentId = req.user._id;
    else if (role === "parent") filter.studentId = { $in: childIds(req.user) };
    const attempts = await QuizAttempt.find(filter)
      .populate("studentId", "name rollNo className section")
      .sort({ score: -1, submittedAt: 1 })
      .lean();
    const avg = attempts.length
      ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length)
      : 0;
    return res.json({ quizTitle: quiz.title, totalMarks: quiz.totalMarks, averagePct: avg, topper: attempts[0] || null, attempts });
  }),
);

router.get(
  "/quizzes/:id/results/csv",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const quiz = await Quiz.findById(req.params.id).lean();
    if (!quiz) return res.status(404).json({ message: "Quiz not found." });
    const attempts = await QuizAttempt.find({ quizId: quiz._id })
      .populate("studentId", "name rollNo className section")
      .sort({ score: -1 })
      .lean();
    const rows = attempts.map(a => ({
      student: a.studentId?.name || "",
      rollNo: a.studentId?.rollNo || "",
      className: a.studentId?.className || "",
      score: a.score,
      totalMarks: a.totalMarks,
      percentage: `${a.percentage}%`,
      grade: a.grade,
      submittedAt: new Date(a.submittedAt).toLocaleString(),
    }));
    const csv = toCsv(rows, ["student", "rollNo", "className", "score", "totalMarks", "percentage", "grade", "submittedAt"]);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename="quiz-results-${quiz._id}.csv"`);
    return res.send(csv);
  }),
);

/* ---------------- Parent Child Performance & Teachers Directory ---------------- */
router.get(
  "/parent/child-overview",
  auth,
  allow("parent", "student", "admin"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    let targetIds = [];
    if (role === "parent") {
      targetIds = childIds(req.user);
    } else if (role === "student") {
      targetIds = [String(req.user._id)];
    } else if (role === "admin" && req.query.studentId) {
      targetIds = [String(req.query.studentId)];
    }

    if (!targetIds.length) {
      return res.json({ children: [], activeChild: null });
    }

    const children = await User.find({
      _id: { $in: targetIds },
      role: "student",
      isDeleted: { $ne: true },
    })
      .select("name email phone emergencyContact className section rollNo admissionNo photoUrl dob gender bloodGroup academicYear busRouteId busStop")
      .populate("busRouteId")
      .sort({ name: 1 })
      .lean();

    if (!children.length) {
      return res.json({ children: [], activeChild: null });
    }

    const requestedId = req.query.studentId ? String(req.query.studentId) : "";
    const active = children.find(c => String(c._id) === requestedId) || children[0];
    const sid = active._id;
    const cls = String(active.className || "").trim();

    const [
      attendanceRows,
      marksRows,
      feeRows,
      quizzesRaw,
      quizAttempts,
      timetableRows,
      allTeachers,
    ] = await Promise.all([
      Attendance.find({ student: sid }).sort({ date: -1 }).lean(),
      Mark.find({ student: sid, published: true }).sort({ createdAt: -1 }).lean(),
      Fee.find({ student: sid, isDeleted: { $ne: true } }).sort({ createdAt: -1 }).lean(),
      cls ? Quiz.find({ className: cls, isPublished: true }).sort({ weekNumber: -1, createdAt: -1 }).limit(20).lean() : [],
      QuizAttempt.find({ studentId: sid }).lean(),
      cls ? Timetable.find({ className: cls }).populate("teacher", "name email phone photoUrl designation qualification experienceYears subjects classTeacherOf assignedClasses").lean() : [],
      cls ? User.find({
        role: "teacher",
        isDeleted: { $ne: true },
        $or: [
          { classTeacherOf: cls },
          { "assignedClasses.className": cls },
        ],
      })
        .select("name email phone photoUrl designation qualification experienceYears subjects classTeacherOf assignedClasses department")
        .lean() : [],
    ]);

    // Attendance breakdown
    const breakdown = { present: 0, absent: 0, late: 0, leave: 0, total: attendanceRows.length, pct: 0 };
    for (const row of attendanceRows) {
      if (row.status === "present") breakdown.present += 1;
      else if (row.status === "absent") breakdown.absent += 1;
      else if (row.status === "late") breakdown.late += 1;
      else if (row.status === "leave") breakdown.leave += 1;
    }
    if (breakdown.total > 0) {
      breakdown.pct = Math.round(((breakdown.present + breakdown.late * 0.5) / breakdown.total) * 100);
    }

    // Fee summary
    let totalFee = 0;
    let totalPaid = 0;
    let pendingAmount = 0;
    let hasOverdue = false;
    let hasPartial = false;
    let hasDue = false;
    for (const f of feeRows) {
      const amt = Number(f.amount || 0);
      const paid = f.status === "paid" ? amt : f.status === "partial" ? Number(f.paidAmount || 0) : 0;
      totalFee += amt;
      totalPaid += paid;
      pendingAmount += Math.max(0, amt - paid);
      if (f.status === "overdue") hasOverdue = true;
      else if (f.status === "partial") hasPartial = true;
      else if (["due", "pending"].includes(f.status)) hasDue = true;
    }
    const feeStatus = !feeRows.length
      ? "No Fees"
      : pendingAmount <= 0
        ? "Paid"
        : hasOverdue
          ? "Overdue"
          : hasPartial && !hasDue
            ? "Partial"
            : "Pending";

    // Subject-wise marks summary
    const subjectMap = new Map();
    for (const m of marksRows) {
      const subj = m.subject || "General";
      const pct = m.maxScore ? Math.round((Number(m.score) / Number(m.maxScore)) * 100) : 0;
      if (!subjectMap.has(subj)) {
        subjectMap.set(subj, {
          subject: subj,
          latestExam: m.exam,
          latestScore: m.score,
          latestMax: m.maxScore,
          latestPct: pct,
          totalPct: pct,
          count: 1,
        });
      } else {
        const cur = subjectMap.get(subj);
        cur.totalPct += pct;
        cur.count += 1;
      }
    }
    const subjectMarks = [...subjectMap.values()].map(s => ({
      subject: s.subject,
      latestExam: s.latestExam,
      latestScore: s.latestScore,
      latestMax: s.latestMax,
      latestPct: s.latestPct,
      averagePct: Math.round(s.totalPct / s.count),
      attempts: s.count,
    })).sort((a, b) => a.subject.localeCompare(b.subject));

    // Weekly Quizzes
    const attemptMap = new Map(quizAttempts.map(a => [String(a.quizId), a]));
    const quizzes = quizzesRaw.map(q => {
      const attempt = attemptMap.get(String(q._id));
      return {
        _id: q._id,
        title: q.title,
        subject: q.subject,
        weekNumber: q.weekNumber,
        totalMarks: q.totalMarks,
        deadline: q.deadline,
        attempted: Boolean(attempt),
        score: attempt ? attempt.score : null,
        percentage: attempt ? attempt.percentage : null,
        grade: attempt ? attempt.grade : null,
        submittedAt: attempt ? attempt.submittedAt : null,
      };
    });

    // Build deduplicated teacher directory dynamically by matching student's className + section
    const sec = String(active.section || "").trim();
    const teacherMap = new Map();
    const upsertTeacher = (t, extraSubject = "", markClassTeacher = false) => {
      if (!t?._id) return;
      const tid = String(t._id);
      const assignedMatch = (t.assignedClasses || []).find(
        a => String(a.className) === cls && (!a.section || !sec || String(a.section) === sec),
      );
      const isCT = markClassTeacher
        || (String(t.classTeacherOf || "") === cls && (!t.classTeacherSection || !sec || String(t.classTeacherSection) === sec))
        || Boolean(assignedMatch?.isClassTeacher);
      if (!teacherMap.has(tid)) {
        const subSet = new Set(
          [
            ...(Array.isArray(t.subjects) ? t.subjects : []),
            assignedMatch?.subject || "",
            extraSubject || "",
          ].filter(Boolean),
        );
        teacherMap.set(tid, {
          _id: t._id,
          name: t.name,
          email: t.email || "",
          phone: t.phone || "",
          photoUrl: t.photoUrl || "",
          designation: t.designation || (isCT ? "Class Teacher" : "Subject Teacher"),
          qualification: t.qualification || "",
          experienceYears: t.experienceYears || 0,
          department: t.department || "",
          isClassTeacher: isCT,
          subjects: [...subSet],
          classSubject: assignedMatch?.subject || extraSubject || (t.subjects?.[0] || ""),
        });
      } else {
        const cur = teacherMap.get(tid);
        if (isCT) cur.isClassTeacher = true;
        if (extraSubject && !cur.subjects.includes(extraSubject)) cur.subjects.push(extraSubject);
        if (!cur.classSubject && extraSubject) cur.classSubject = extraSubject;
      }
    };

    for (const t of allTeachers) upsertTeacher(t);
    for (const row of timetableRows) {
      if (row.teacher && typeof row.teacher === "object") {
        upsertTeacher(row.teacher, row.subject || "");
      }
    }

    const teachersList = [...teacherMap.values()];
    const classTeacher = teachersList.find(t => t.isClassTeacher) || null;
    const subjectTeachers = teachersList
      .filter(t => !classTeacher || String(t._id) !== String(classTeacher._id))
      .sort((a, b) => a.name.localeCompare(b.name));

    const bus = active.busRouteId && !active.busRouteId.isDeleted ? {
      routeNumber: active.busRouteId.routeNumber,
      busNumber: active.busRouteId.busNumber,
      driverName: active.busRouteId.driverName,
      driverPhone: active.busRouteId.driverPhone,
      attendantName: active.busRouteId.attendantName || "",
      busStop: active.busStop || "",
      monthlyFee: active.busRouteId.monthlyFee || 0,
    } : null;

    return res.json({
      children: children.map(c => ({
        _id: c._id,
        name: c.name,
        className: c.className || "",
        section: c.section || "",
        rollNo: c.rollNo || "",
        admissionNo: c.admissionNo || "",
      })),
      activeChild: {
        _id: active._id,
        name: active.name,
        email: active.email,
        phone: active.phone || "",
        className: active.className || "",
        section: active.section || "",
        rollNo: active.rollNo || "",
        admissionNo: active.admissionNo || "",
        photoUrl: active.photoUrl || "",
        dob: active.dob || "",
        gender: active.gender || "",
        bloodGroup: active.bloodGroup || "",
        academicYear: active.academicYear || "2026-27",
        busRoute: bus,
      },
      summary: {
        attendancePct: breakdown.pct,
        feeStatus,
        totalFee,
        totalPaid,
        pendingAmount,
        avgMarksPct: subjectMarks.length
          ? Math.round(subjectMarks.reduce((s, m) => s + m.averagePct, 0) / subjectMarks.length)
          : 0,
        quizCompletedCount: quizzes.filter(q => q.attempted).length,
        quizTotalCount: quizzes.length,
      },
      attendanceBreakdown: breakdown,
      subjectMarks,
      quizzes,
      classTeacher,
      subjectTeachers,
    });
  }),
);

/* ---------------- Transfer Certificate (TC) / Withdrawal Workflow ---------------- */
async function computeClearance(studentId) {
  const [feeRows, issueRows] = await Promise.all([
    Fee.find({ student: studentId, isDeleted: { $ne: true } }, "amount paidAmount status").lean(),
    BookIssue.find({ studentId }, "status fineStatus totalDue fineAmount extraCharges lateFine").lean(),
  ]);
  let pendingFeeAmount = 0;
  for (const f of feeRows) {
    const amt = Number(f.amount || 0);
    const paid = f.status === "paid" ? amt : f.status === "partial" ? Number(f.paidAmount || 0) : 0;
    pendingFeeAmount += Math.max(0, amt - paid);
  }
  const activeBookStatuses = new Set(["issued", "due_soon", "overdue", "renewed"]);
  const unreturnedBooks = issueRows.filter(i => activeBookStatuses.has(i.status)).length;
  const unpaidLibraryFines = issueRows
    .filter(i => i.fineStatus === "Unpaid")
    .reduce((sum, i) => sum + Number(i.totalDue || (i.fineAmount || 0) + (i.extraCharges || 0) || i.lateFine || 0), 0);

  return {
    feeCleared: pendingFeeAmount <= 0,
    pendingFeeAmount,
    libraryCleared: unreturnedBooks === 0 && unpaidLibraryFines <= 0,
    unreturnedBooks,
    unpaidLibraryFines,
  };
}

router.get(
  "/tc-requests",
  auth,
  allow("parent", "admin", "accountant", "librarian"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = role === "parent" ? { student: { $in: childIds(req.user) } } : {};
    const requests = await TcRequest.find(filter)
      .populate("student", "name className section rollNo admissionNo academicYear status dob")
      .populate("requestedBy", "name email phone")
      .sort({ createdAt: -1 })
      .lean();

    const enriched = await Promise.all(
      requests.map(async r => {
        const sid = r.student?._id || r.student;
        const live = sid ? await computeClearance(sid) : { feeCleared: false, pendingFeeAmount: 0, libraryCleared: false, unreturnedBooks: 0, unpaidLibraryFines: 0 };
        return {
          ...r,
          ...live,
          feeCleared: Boolean(live.feeCleared || r.feeWaiverReason),
          libraryCleared: Boolean(live.libraryCleared),
        };
      }),
    );
    return res.json(enriched);
  }),
);

router.post(
  "/tc-requests",
  auth,
  allow("parent"),
  asyncHandler(async (req, res) => {
    const { studentId, reason = "Relocation", preferredLastDate = "", remarks = "" } = req.body;
    const allowedIds = childIds(req.user);
    const sid = studentId && allowedIds.includes(String(studentId)) ? String(studentId) : allowedIds[0];
    if (!sid || !allowedIds.includes(sid)) {
      return res.status(403).json({ message: "You can only request a TC for your linked child." });
    }
    const student = await User.findOne({ _id: sid, role: "student", isDeleted: { $ne: true } }).lean();
    if (!student) return res.status(404).json({ message: "Student not found." });

    const existing = await TcRequest.findOne({
      student: sid,
      status: { $in: ["Requested", "Pending Visit & Clearance"] },
    });
    if (existing) {
      return res.status(409).json({ message: "A TC request is already active for this student." });
    }

    const clearance = await computeClearance(sid);
    const doc = await TcRequest.create({
      student: sid,
      requestedBy: req.user._id,
      requestedByName: req.user.name || "Parent",
      reason,
      preferredLastDate,
      remarks: String(remarks || "").trim(),
      ...clearance,
      inPersonVisitStatus: "Pending",
      status: clearance.feeCleared && clearance.libraryCleared ? "Pending Visit & Clearance" : "Requested",
    });

    await audit(req, "requested-tc", "tcrequest", `${student.name} (Class ${student.className}) — ${reason}`);
    const populated = await TcRequest.findById(doc._id)
      .populate("student", "name className section rollNo admissionNo academicYear status dob")
      .populate("requestedBy", "name email phone")
      .lean();
    return res.status(201).json(populated);
  }),
);

router.patch(
  "/tc-requests/:id/fee-clearance",
  auth,
  allow("accountant", "admin"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const existing = await TcRequest.findById(req.params.id).populate("student", "name className section rollNo admissionNo academicYear status dob");
    if (!existing) return res.status(404).json({ message: "TC request not found." });
    const clearance = await computeClearance(existing.student?._id || existing.student);
    const waiverReason = String(req.body.feeWaiverReason || "").trim();
    if (!clearance.feeCleared && !(role === "admin" && waiverReason)) {
      return res.status(400).json({
        message: `Cannot mark Fee Dues Cleared: ₹${clearance.pendingFeeAmount.toLocaleString("en-IN")} unpaid dues remain.`,
      });
    }
    const updated = await TcRequest.findByIdAndUpdate(
      req.params.id,
      {
        ...clearance,
        feeCleared: true,
        feeClearedByAccountant: req.user._id,
        feeClearedAt: new Date(),
        feeWaiverReason: waiverReason,
        status: clearance.libraryCleared ? "Pending Visit & Clearance" : existing.status,
      },
      { new: true },
    )
      .populate("student", "name className section rollNo admissionNo academicYear status dob")
      .populate("requestedBy", "name email phone")
      .lean();
    await audit(req, "tc-fee-cleared", "tcrequest", `${existing.student?.name || "Student"}${waiverReason ? ` (Waived: ${waiverReason})` : ""}`);
    return res.json(updated);
  }),
);

router.patch(
  "/tc-requests/:id/library-clearance",
  auth,
  allow("librarian", "admin"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const existing = await TcRequest.findById(req.params.id).populate("student", "name className section rollNo admissionNo academicYear status dob");
    if (!existing) return res.status(404).json({ message: "TC request not found." });
    const clearance = await computeClearance(existing.student?._id || existing.student);
    if (!clearance.libraryCleared && role !== "admin") {
      return res.status(400).json({
        message: `Cannot mark Library Cleared: ${clearance.unreturnedBooks} unreturned book(s) and ₹${clearance.unpaidLibraryFines} unpaid fine(s) remain.`,
      });
    }
    const updated = await TcRequest.findByIdAndUpdate(
      req.params.id,
      {
        ...clearance,
        libraryCleared: true,
        libraryClearedByLibrarian: req.user._id,
        libraryClearedAt: new Date(),
        status: clearance.feeCleared ? "Pending Visit & Clearance" : existing.status,
      },
      { new: true },
    )
      .populate("student", "name className section rollNo admissionNo academicYear status dob")
      .populate("requestedBy", "name email phone")
      .lean();
    await audit(req, "tc-library-cleared", "tcrequest", `${existing.student?.name || "Student"}`);
    return res.json(updated);
  }),
);

router.patch(
  "/tc-requests/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const existing = await TcRequest.findById(req.params.id).populate("student", "name className section rollNo admissionNo academicYear status dob");
    if (!existing) return res.status(404).json({ message: "TC request not found." });

    const clearance = await computeClearance(existing.student?._id || existing.student);
    const feeOk = Boolean(clearance.feeCleared || existing.feeWaiverReason || req.body.adminOverride);
    const libOk = Boolean(clearance.libraryCleared || req.body.adminOverride);
    const nextVisit = req.body.inPersonVisitStatus || existing.inPersonVisitStatus;
    const nextStatus = req.body.status || existing.status;

    if (nextStatus === "Approved & Issued" && !req.body.adminOverride) {
      if (!feeOk || !libOk || nextVisit !== "Completed") {
        return res.status(400).json({
          message: "TC approval requires Fee Clearance, Library Clearance, and In-Person Visit Completed.",
        });
      }
    }

    let tcRefNo = existing.tcRefNo || "";
    let issuedAt = existing.issuedAt || null;

    if (nextStatus === "Approved & Issued" && !tcRefNo) {
      const tcCount = await TcRequest.countDocuments({ tcRefNo: { $exists: true, $ne: "" } });
      tcRefNo = `SA/TC/2026-27/${String(tcCount + 1).padStart(4, "0")}`;
      issuedAt = new Date();
      await User.findByIdAndUpdate(existing.student?._id || existing.student, {
        status: "left",
      });
    }

    const updated = await TcRequest.findByIdAndUpdate(
      req.params.id,
      {
        ...clearance,
        feeCleared: feeOk,
        libraryCleared: libOk,
        inPersonVisitStatus: nextVisit,
        visitDate: req.body.visitDate ?? existing.visitDate,
        visitNotes: req.body.visitNotes ?? existing.visitNotes,
        adminRemarks: req.body.adminRemarks ?? existing.adminRemarks,
        status: nextStatus,
        tcRefNo,
        issuedAt,
        processedBy: req.user._id,
      },
      { new: true, runValidators: true },
    )
      .populate("student", "name className section rollNo admissionNo academicYear status dob")
      .populate("requestedBy", "name email phone")
      .lean();

    await audit(req, "updated-tc", "tcrequest", `${existing.student?.name || "Student"} → ${nextStatus}${tcRefNo ? ` (${tcRefNo})` : ""}`);
    return res.json(updated);
  }),
);

/* ---------------- Continuous Semester & Yearly Progress Engine ---------------- */
router.get(
  "/student/progress",
  auth,
  allow("student", "parent", "admin"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    let sid = req.query.studentId ? String(req.query.studentId) : "";
    if (role === "student") sid = String(req.user._id);
    else if (role === "parent") {
      const allowed = childIds(req.user);
      if (!sid || !allowed.includes(sid)) sid = allowed[0] || "";
    }
    if (!sid) return res.json({ student: null, historyOptions: [], terms: {}, summary: {} });

    const student = await User.findOne({ _id: sid, role: "student", isDeleted: { $ne: true } })
      .select("name className section rollNo admissionNo academicYear academicHistory")
      .lean();
    if (!student) return res.status(404).json({ message: "Student not found." });

    const [marks, quizzes, attempts, attendance] = await Promise.all([
      Mark.find({ student: sid, published: true }).sort({ createdAt: 1 }).lean(),
      Quiz.find({ className: student.className, isPublished: true }).sort({ weekNumber: 1 }).lean(),
      QuizAttempt.find({ studentId: sid }).lean(),
      Attendance.find({ student: sid }).lean(),
    ]);

    const attemptMap = new Map(attempts.map(a => [String(a.quizId), a]));
    const quizRows = quizzes.map(q => {
      const a = attemptMap.get(String(q._id));
      return {
        _id: q._id,
        title: q.title,
        subject: q.subject,
        term: q.term || "Semester 1 / Term 1",
        academicYear: q.academicYear || student.academicYear || "2026-27",
        weekNumber: q.weekNumber,
        totalMarks: q.totalMarks,
        attempted: Boolean(a),
        score: a ? a.score : null,
        percentage: a ? a.percentage : null,
        grade: a ? a.grade : null,
      };
    });

    const calcAvg = list => {
      if (!list.length) return 0;
      const sumScore = list.reduce((s, x) => s + Number(x.score || 0), 0);
      const sumMax = list.reduce((s, x) => s + Number(x.maxScore || 0), 0);
      return sumMax > 0 ? Math.round((sumScore / sumMax) * 1000) / 10 : 0;
    };

    const sem1Marks = marks.filter(m => /term 1|semester 1|unit test 1|mid/i.test(`${m.term || ""} ${m.exam || ""}`));
    const sem2Marks = marks.filter(m => /term 2|semester 2|unit test 2|final|annual|pre-board/i.test(`${m.term || ""} ${m.exam || ""}`));
    const sem1Quizzes = quizRows.filter(q => /1/i.test(q.term || ""));
    const sem2Quizzes = quizRows.filter(q => /2/i.test(q.term || ""));

    const quizAvg = list => {
      const done = list.filter(q => q.attempted && q.percentage !== null);
      return done.length ? Math.round((done.reduce((s, q) => s + Number(q.percentage || 0), 0) / done.length) * 10) / 10 : 0;
    };

    const sem1ExamPct = calcAvg(sem1Marks);
    const sem2ExamPct = calcAvg(sem2Marks);
    const sem1QuizPct = quizAvg(sem1Quizzes);
    const sem2QuizPct = quizAvg(sem2Quizzes);
    const yearlyQuizPct = quizAvg(quizRows);
    const yearlyExamPct = calcAvg(marks);
    const yearlyCumulativePct = yearlyExamPct > 0 && yearlyQuizPct > 0
      ? Math.round((yearlyExamPct * 0.8 + yearlyQuizPct * 0.2) * 10) / 10
      : (yearlyExamPct || yearlyQuizPct);

    const presentCount = attendance.filter(r => r.status === "present").length;
    const lateCount = attendance.filter(r => r.status === "late").length;
    const attendancePct = attendance.length ? Math.round(((presentCount + lateCount * 0.5) / attendance.length) * 100) : 0;

    return res.json({
      student,
      historyOptions: [
        ...(student.academicHistory || []).map(h => ({
          label: `Class ${h.className}-${h.section || "A"} (${h.academicYear})`,
          ...h,
          isCurrent: false,
        })),
        {
          label: `Class ${student.className}-${student.section || "A"} (${student.academicYear || "2026-27"}) · Current`,
          className: student.className,
          section: student.section,
          academicYear: student.academicYear || "2026-27",
          isCurrent: true,
        },
      ],
      terms: {
        sem1: {
          label: "Semester 1 (Term 1)",
          marks: sem1Marks,
          quizzes: sem1Quizzes,
          examPct: sem1ExamPct,
          quizPct: sem1QuizPct,
          overallPct: sem1ExamPct > 0 && sem1QuizPct > 0 ? Math.round((sem1ExamPct * 0.8 + sem1QuizPct * 0.2) * 10) / 10 : (sem1ExamPct || sem1QuizPct),
          grade: gradeFor(sem1ExamPct || sem1QuizPct),
        },
        sem2: {
          label: "Semester 2 (Term 2)",
          marks: sem2Marks,
          quizzes: sem2Quizzes,
          examPct: sem2ExamPct,
          quizPct: sem2QuizPct,
          overallPct: sem2ExamPct > 0 && sem2QuizPct > 0 ? Math.round((sem2ExamPct * 0.8 + sem2QuizPct * 0.2) * 10) / 10 : (sem2ExamPct || sem2QuizPct),
          grade: gradeFor(sem2ExamPct || sem2QuizPct),
        },
      },
      summary: {
        yearlyExamPct,
        yearlyQuizPct,
        yearlyCumulativePct,
        overallGrade: gradeFor(yearlyCumulativePct),
        totalExams: marks.length,
        quizzesAttempted: quizRows.filter(q => q.attempted).length,
        quizzesTotal: quizRows.length,
        attendancePct,
        promotionStatus: yearlyCumulativePct >= 33 ? "Pass / Eligible to Promote" : "Needs Improvement / Detain Risk",
      },
    });
  }),
);

/* ---------------- Full-Year Academic Calendar ---------------- */
router.get(
  "/academic-calendar",
  auth,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.academicYear) filter.academicYear = req.query.academicYear;
    const events = await AcademicEvent.find(filter).sort({ startDate: 1 }).lean();
    return res.json(events);
  }),
);

export default router;
