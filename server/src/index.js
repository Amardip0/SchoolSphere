import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import helmet from "helmet";
import compression from "compression";
import multer from "multer";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { unlink } from "node:fs/promises";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { Server } from "socket.io";
import { createServer } from "http";
import rateLimit from "express-rate-limit";
import {
  Admin,
  User,
  Attendance,
  Mark,
  Note,
  Timetable,
  Admission,
  Fee,
  Announcement,
  LetterRecord,
  ChatMessage,
  Activity,
  Notification,
  BackdateRequest,
  SchoolInfo,
} from "./models.js";
import {
  auth,
  allow,
  audit,
  asyncHandler,
  verifyToken,
  roleOf,
  requireUser,
  audienceFilter,
  childIds,
  getTeacherScope,
} from "./middleware.js";
import { makeOtp, otpHash, sendOtp, sendMail, sendWelcomeEmail } from "./mailer.js";
import phase2Routes from "./phase2Routes.js";
import financeRoutes from "./financeRoutes.js";
import academicEnhancementsRoutes from "./academicEnhancementsRoutes.js";
import { triggerAlert } from "./services/alertService.js";

const app = express();
const server = createServer(app);
const uploadsDir = path.join(process.cwd(), "uploads");
const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
const allowedOrigins = (process.env.ALLOWED_ORIGINS || clientUrl)
  .split(",")
  .map(origin => origin.trim())
  .filter(Boolean);
const vercelPreviewPattern = /^https:\/\/school-sphere(-[a-z0-9-]+)?\.vercel\.app$/i;
const corsOrigin = (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin) || vercelPreviewPattern.test(origin)) {
    return callback(null, true);
  }
  return callback(new Error("Not allowed by CORS"));
};
const io = new Server(server, {
  cors: { origin: corsOrigin, methods: ["GET", "POST", "PATCH", "DELETE"] },
});

app.set("trust proxy", 1);
app.use(compression());
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
app.use(cors({ origin: corsOrigin }));
app.use(express.json({ limit: "1mb" }));
mkdirSync(uploadsDir, { recursive: true });

const uploadStorage = multer.diskStorage({
  destination: (_, __, callback) => callback(null, uploadsDir),
  filename: (_, file, callback) => {
    const safeName = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, "_");
    callback(null, `${Date.now()}-${randomUUID()}-${safeName}`);
  },
});
const allowedUploadTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_, file, callback) => {
    if (!allowedUploadTypes.has(file.mimetype)) {
      return callback(new Error("Only PDF, DOC, DOCX, JPG, PNG and WEBP files are allowed."));
    }
    return callback(null, true);
  },
});
app.use("/api/uploads", express.static(uploadsDir, { index: false, maxAge: "1d" }));

const makeLimiter = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
  });

const authLimiter = makeLimiter(60, "Too many attempts. Please try again later.");
const adminLoginLimiter = makeLimiter(5, "Too many admin login attempts. Try again later.");
const admissionLimiter = makeLimiter(10, "Too many enquiries. Please try again later.");

app.use("/api/auth", authLimiter);
app.get("/api/health", (_, res) => res.json({ ok: true, status: "up", service: "SchoolSphere API" }));
app.use("/api", phase2Routes);
app.use("/api", financeRoutes);
app.use("/api", academicEnhancementsRoutes);

const safeUser = u => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  emailVerified: u.emailVerified,
  className: u.className,
  section: u.section,
  rollNo: u.rollNo,
  admissionNo: u.admissionNo,
  employeeId: u.employeeId,
  designation: u.designation,
  department: u.department,
  qualification: u.qualification,
  experienceYears: u.experienceYears,
  joiningDate: u.joiningDate,
  bio: u.bio,
  dob: u.dob,
  gender: u.gender,
  bloodGroup: u.bloodGroup,
  phone: u.phone,
  emergencyContact: u.emergencyContact,
  address: u.address,
  photoUrl: u.photoUrl,
  cardCode: u.cardCode,
  parentOf: u.parentOf || [],
  subjects: u.subjects || [],
  assignedClasses: u.assignedClasses || [],
  classTeacherOf: u.classTeacherOf || "",
});
const safeAdmin = a => ({
  id: a._id,
  name: a.name,
  email: a.email,
  role: "admin",
  scope: "admin",
  isActive: a.isActive,
  lastLoginAt: a.lastLoginAt,
});
const tokenFor = (entry, scope = "user") =>
  jwt.sign(
    {
      id: entry._id,
      role: scope === "admin" ? "admin" : entry.role,
      scope,
    },
    scope === "admin"
      ? process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET
      : process.env.JWT_SECRET,
    { expiresIn: scope === "admin" ? "8h" : "7d" },
  );

const INVALID_CREDENTIALS = { message: "Invalid email or password." };
const failAuth = res => res.status(401).json(INVALID_CREDENTIALS);
const cleanEmail = value => String(value || "").trim().toLowerCase();

async function logAuthAttempt(req, email, action, actorId = null, wasSuccessful = false) {
  try {
    await Activity.create({
      actor: actorId,
      actorName: email || "Unknown",
      scope: action.startsWith("admin") ? "admin" : "user",
      action,
      entity: "Auth",
      details: `${email || "unknown"} · ${req.ip || "unknown"}`,
      ip: req.ip,
    });
  } catch (error) {
    console.error("Auth log error:", error.message);
  }
}

async function childrenOf(parentOf = []) {
  const ids = childIds({ parentOf });
  if (!ids.length) return [];
  return User.find({ _id: { $in: ids } }, "name email className section").lean();
}

async function classNamesFor(profile) {
  if (profile.scope === "admin") return null;
  if (profile.role === "student") return [profile.className].filter(Boolean);
  if (profile.role === "parent") {
    const children = await childrenOf(profile.parentOf);
    return [...new Set(children.map(child => child.className).filter(Boolean))];
  }
  const taught = await Timetable.distinct("className", { teacher: profile.id });
  return [...new Set([profile.className, ...taught].filter(Boolean))];
}

async function studentIdsFor(profile) {
  if (profile.role === "student") return [String(profile.id)];
  if (profile.role === "parent") return childIds({ parentOf: profile.parentOf });
  return null;
}

const emitChanged = (payload, options = {}) => {
  const rooms = new Set(["feed:admin"]);
  if (options.student) rooms.add(`feed:student:${options.student}`);
  if (options.className) rooms.add(`feed:class:${options.className}`);
  for (const role of options.roles || []) rooms.add(`feed:${role}`);
  if (options.global) {
    for (const role of ["student", "teacher", "parent"]) rooms.add(`feed:${role}`);
  }
  for (const room of rooms) io.to(room).emit("data:changed", payload);
};

const announcementRooms = audience =>
  audience === "all"
    ? ["feed:admin", "feed:student", "feed:teacher", "feed:parent"]
    : ["feed:admin", `feed:${audience}`];

const asIds = records => records.map(record => String(record._id));

async function notifyUsers(ids, title, message) {
  const uniqueIds = [...new Set(ids.map(String).filter(Boolean))];
  if (!uniqueIds.length) return;
  await Notification.insertMany(
    uniqueIds.map(id => ({ user: id, title, message })),
  );
  for (const id of uniqueIds) {
    io.to(`feed:user:${id}`).emit("notification:new", { title, message });
  }
}

async function parentsOfStudent(studentId) {
  const parents = await User.find({ parentOf: studentId, role: "parent" }, "_id").lean();
  return asIds(parents);
}

async function audienceRecipients(audience) {
  if (audience === "admin") {
    return asIds(await Admin.find({ isActive: true }, "_id").lean());
  }
  if (audience === "all") {
    const [users, admins] = await Promise.all([
      User.find({}, "_id").lean(),
      Admin.find({ isActive: true }, "_id").lean(),
    ]);
    return [...asIds(users), ...asIds(admins)];
  }
  return asIds(await User.find({ role: audience }, "_id").lean());
}

async function removeUploadedFile(fileUrl) {
  if (typeof fileUrl !== "string" || !fileUrl.startsWith("/api/uploads/")) return;
  try {
    await unlink(path.join(uploadsDir, path.basename(fileUrl)));
  } catch {
    return;
  }
}

const validPortalRoles = ["student", "teacher", "parent", "librarian", "accountant"];

async function portalLogin(role, req, res) {
  if (!validPortalRoles.includes(role)) return failAuth(res);
  const email = cleanEmail(req.body.email);
  const password = String(req.body.password || "");
  const adminEmail = await Admin.exists({ email });
  const user = await User.findOne({ email, role });
  const ok = !adminEmail && Boolean(user) && (await bcrypt.compare(password, user.password));
  await logAuthAttempt(
    req,
    email,
    ok ? `${role}_login_success` : `${role}_login_failed`,
    user?._id || null,
    ok,
  );
  if (!ok) return failAuth(res);
  return res.json({ token: tokenFor(user), user: safeUser(user), scope: "user" });
}

const verifyAdminAccessKey = provided => {
  const expected = process.env.ADMIN_ACCESS_KEY;
  if (!expected) return true;
  const a = Buffer.from(String(provided || ""), "utf8");
  const b = Buffer.from(String(expected), "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
};

app.post(
  "/api/auth/admin/login",
  adminLoginLimiter,
  asyncHandler(async (req, res) => {
    const email = cleanEmail(req.body.email);
    const password = String(req.body.password || "");
    const accessKeyOk = verifyAdminAccessKey(req.body.accessKey);
    const admin = accessKeyOk ? await Admin.findOne({ email }) : null;
    const ok =
      accessKeyOk &&
      Boolean(admin) &&
      admin.isActive !== false &&
      (await bcrypt.compare(password, admin.password));
    await logAuthAttempt(
      req,
      email,
      ok ? "admin_login_success" : "admin_login_failed",
      admin?._id || null,
      ok,
    );
    if (!ok) return failAuth(res);
    admin.lastLoginAt = new Date();
    await admin.save();
    return res.json({ token: tokenFor(admin, "admin"), user: safeAdmin(admin), scope: "admin" });
  }),
);

app.post(
  "/api/auth/login/:role",
  asyncHandler(async (req, res) => portalLogin(req.params.role, req, res)),
);
app.post(
  "/api/auth/login",
  asyncHandler(async (req, res) => portalLogin(req.body.role, req, res)),
);

app.post(
  "/api/auth/register",
  asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name?.trim() || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters." });
    }
    if (role && role !== "student") {
      return res.status(403).json({ message: "Only student self-registration is available." });
    }
    const normalEmail = cleanEmail(email);
    if (await User.exists({ email: normalEmail })) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    if (await Admin.exists({ email: normalEmail })) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    const user = await User.create({
      name: name.trim(),
      email: normalEmail,
      password: await bcrypt.hash(password, 12),
      role: "student",
    });
    sendWelcomeEmail({ name: user.name, email: user.email, role: "student", loginPath: "/student/login" }).catch(() => {});
    return res.status(201).json({
      token: tokenFor(user),
      user: safeUser(user),
      scope: "user",
      message: "Account created. You can verify your email later from Profile.",
    });
  }),
);

app.get("/api/auth/me", auth, (req, res) =>
  res.json({
    user: req.auth.scope === "admin" ? safeAdmin(req.user) : safeUser(req.user),
    scope: req.auth.scope,
  }),
);

app.post(
  "/api/auth/email-otp",
  auth,
  requireUser,
  asyncHandler(async (req, res) => {
    const otp = makeOtp();
    req.user.emailOtpHash = otpHash(otp);
    req.user.emailOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await req.user.save();
    await sendOtp(req.user.email, otp, "Email verification", req.user.role);
    return res.json({ message: "If email delivery is configured, a verification code has been sent." });
  }),
);

app.post(
  "/api/auth/verify-email",
  auth,
  requireUser,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const otp = String(req.body.otp || "");
    if (
      !user.emailOtpHash ||
      !user.emailOtpExpires ||
      user.emailOtpExpires < new Date() ||
      user.emailOtpHash !== otpHash(otp)
    ) {
      return res.status(400).json({ message: "Invalid or expired code." });
    }
    user.emailVerified = true;
    user.emailOtpHash = undefined;
    user.emailOtpExpires = undefined;
    await user.save();
    return res.json({ message: "Email verified successfully.", user: safeUser(user) });
  }),
);

app.post(
  "/api/auth/forgot-password",
  asyncHandler(async (req, res) => {
    const email = cleanEmail(req.body.email);
    const user = await User.findOne({ email });
    if (user) {
      const otp = makeOtp();
      user.resetOtpHash = otpHash(otp);
      user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
      await user.save();
      await sendOtp(email, otp, "Password reset", user.role);
    }
    return res.json({ message: "If an account exists, a reset code has been sent." });
  }),
);

app.post(
  "/api/auth/reset-password",
  asyncHandler(async (req, res) => {
    const user = await User.findOne({ email: cleanEmail(req.body.email) });
    const otp = String(req.body.otp || "");
    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpires ||
      user.resetOtpExpires < new Date() ||
      user.resetOtpHash !== otpHash(otp)
    ) {
      return res.status(400).json({ message: "Invalid or expired code." });
    }
    if (!req.body.password || req.body.password.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters." });
    }
    user.password = await bcrypt.hash(req.body.password, 12);
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    await user.save();
    return res.json({ message: "Password reset successfully. You can sign in now." });
  }),
);

app.get(
  "/api/users",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const requestedRole = validPortalRoles.includes(req.query.role) ? req.query.role : null;
    const role = roleOf(req);
    let filter = requestedRole ? { role: requestedRole, isDeleted: { $ne: true } } : { isDeleted: { $ne: true } };
    if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      filter = { role: "student", className: { $in: scope.classes }, isDeleted: { $ne: true } };
    }
    const limit = Math.min(Math.max(Number(req.query.limit) || 1000, 1), 2000);
    const skip = Math.max(Number(req.query.skip) || 0, 0);
    const users = await User.find(filter)
      .select("-password -emailOtpHash -resetOtpHash")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    return res.json(users.map(safeUser));
  }),
);

app.post(
  "/api/users",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { name, email, password, role, className, section, phone } = req.body;
    if (!name || !email || !password || !validPortalRoles.includes(role)) {
      return res.status(400).json({ message: "Name, email, password and a valid role are required." });
    }
    const user = await User.create({
      name,
      email: cleanEmail(email),
      password: await bcrypt.hash(password, 12),
      role,
      className,
      section,
      phone,
    });
    await audit(req, "created", "user", `${role}: ${user.email}`);
    sendWelcomeEmail({ name: user.name, email: user.email, role: user.role, loginPath: `/${user.role}/login` }).catch(() => {});
    emitChanged({ type: "user" }, { global: true });
    return res.status(201).json({ user: safeUser(user) });
  }),
);

app.patch(
  "/api/users/:id/assign",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { assignedClasses = [], subjects = [] } = req.body;
    const cleanAssigned = Array.isArray(assignedClasses)
      ? assignedClasses
          .filter(item => item && item.className)
          .map(item => ({
            className: String(item.className).trim(),
            subject: String(item.subject || "").trim(),
            isClassTeacher: Boolean(item.isClassTeacher),
          }))
      : [];
    const cleanSubjects = Array.isArray(subjects)
      ? [...new Set(subjects.map(s => String(s || "").trim()).filter(Boolean))]
      : [...new Set(cleanAssigned.map(a => a.subject).filter(Boolean))];
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: "teacher", isDeleted: { $ne: true } },
      { assignedClasses: cleanAssigned, subjects: cleanSubjects },
      { new: true, runValidators: true },
    ).select("-password -emailOtpHash -resetOtpHash");
    if (!user) return res.status(404).json({ message: "Teacher not found." });
    await audit(req, "assigned", "teacher", `${user.name}: ${cleanAssigned.length} class(es)`);
    emitChanged({ type: "user" }, { global: true });
    return res.json({ user: safeUser(user) });
  }),
);

app.patch(
  "/api/users/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const allowed = [
      "name", "role", "phone", "emergencyContact", "dob", "gender",
      "className", "section", "rollNo", "admissionNo", "bloodGroup", "address",
      "employeeId", "designation", "department", "qualification",
      "experienceYears", "joiningDate", "bio", "emailVerified",
    ];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([key, value]) => allowed.includes(key) && value !== undefined),
    );
    if (update.role && !validPortalRoles.includes(update.role)) {
      return res.status(400).json({ message: "Invalid role." });
    }
    const user = await User.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    }).select("-password -emailOtpHash -resetOtpHash");
    if (!user) return res.status(404).json({ message: "User not found." });
    await audit(req, "updated", "user", user.email);
    emitChanged({ type: "user" }, { global: true });
    return res.json({ user: safeUser(user) });
  }),
);

app.delete(
  "/api/users/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const deletedId = req.params.id;
    const user = await User.findByIdAndUpdate(
      deletedId,
      { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id },
      { new: true },
    );
    if (!user) return res.status(404).json({ message: "User not found." });
    await audit(req, "soft-deleted", "user", user.email);
    emitChanged({ type: "user" }, { global: true });
    return res.json({ message: "User moved to Trash. You can restore it from Admin Tools." });
  }),
);

app.get(
  "/api/dashboard",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const today = new Date().toISOString().slice(0, 10);
    const pct = (value, total) => (total > 0 ? Math.round((value / total) * 100) : 0);
    const announcements = await Announcement.find(audienceFilter(req))
      .sort({ createdAt: -1 })
      .limit(5);
    let stats = {};
    let bars = [];

    if (role === "admin") {
      const [students, teachers, parents, newAdmissions, allAdmissions, notes, timetable, feesDue, allFees, presentToday] =
        await Promise.all([
          User.countDocuments({ role: "student" }),
          User.countDocuments({ role: "teacher" }),
          User.countDocuments({ role: "parent" }),
          Admission.countDocuments({ status: "new" }),
          Admission.countDocuments(),
          Note.countDocuments(),
          Timetable.countDocuments(),
          Fee.countDocuments({ status: { $in: ["due", "pending", "overdue"] } }),
          Fee.countDocuments(),
          Attendance.countDocuments({ date: today, status: "present" }),
        ]);
      const totalUsers = Math.max(students + teachers + parents, 1);
      stats = {
        students,
        teachers,
        parents,
        newAdmissions,
        notes,
        timetableEntries: timetable,
        feesDue,
        presentToday,
      };
      bars = [
        pct(students, totalUsers),
        pct(teachers, totalUsers),
        pct(newAdmissions, allAdmissions),
        pct(feesDue, allFees),
      ];
    } else if (role === "teacher") {
      const taughtClasses = await Timetable.distinct("className", { teacher: req.user._id });
      const classNames = [...new Set([req.user.className, ...taughtClasses].filter(Boolean))];
      const [studentCount, notes, drafts, markedToday] = await Promise.all([
        User.countDocuments({ role: "student", className: { $in: classNames } }),
        Note.countDocuments({ createdBy: req.user._id }),
        Mark.countDocuments({ enteredBy: req.user._id, published: false }),
        Attendance.countDocuments({ markedBy: req.user._id, date: today }),
      ]);
      stats = {
        classes: classNames.length,
        students: studentCount,
        notes,
        drafts,
        attendanceMarkedToday: markedToday,
      };
      bars = [
        pct(classNames.length, 6),
        pct(studentCount, Math.max(studentCount, 1)),
        pct(notes, Math.max(notes + drafts, 1)),
        pct(markedToday, Math.max(studentCount, 1)),
      ];
    } else {
      const studentIds =
        role === "student" ? [String(req.user._id)] : childIds(req.user);
      const [attendanceRecords, presentRecords, marks, pendingFees, notes, timetable] =
        await Promise.all([
          Attendance.find({ student: { $in: studentIds } }, "status").lean(),
          Attendance.countDocuments({ student: { $in: studentIds }, status: "present" }),
          Mark.find({ student: { $in: studentIds }, published: true }, "score maxScore").lean(),
          Fee.countDocuments({
            student: { $in: studentIds },
            status: { $in: ["due", "pending", "overdue"] },
          }),
          role === "student"
            ? Note.countDocuments({
                $or: [
                  { className: req.user.className },
                  { className: "" },
                  { className: { $exists: false } },
                ],
              })
            : Note.countDocuments({
                $or: [
                  { className: { $in: await classNamesFor({ id: req.user._id, role, scope: req.auth.scope, parentOf: req.user.parentOf }) } },
                  { className: "" },
                  { className: { $exists: false } },
                ],
              }),
          role === "student"
            ? Timetable.countDocuments({ className: req.user.className })
            : Timetable.countDocuments({
                className: {
                  $in: await classNamesFor({ id: req.user._id, role, scope: req.auth.scope, parentOf: req.user.parentOf }),
                },
              }),
        ]);
      const attendancePct = pct(presentRecords, attendanceRecords.length);
      const avgMarksPct = marks.length
        ? Math.round(marks.reduce((sum, mark) => sum + (mark.score / mark.maxScore) * 100, 0) / marks.length)
        : 0;
      stats = role === "student"
        ? {
            attendancePct,
            avgMarksPct,
            pendingFees,
            notes,
            timetableEntries: timetable,
          }
        : {
            children: studentIds.length,
            attendancePct,
            avgMarksPct,
            pendingFees,
            notes,
            timetableEntries: timetable,
          };
      bars = [attendancePct, avgMarksPct, pct(pendingFees, Math.max(pendingFees + 5, 1)), pct(timetable, Math.max(timetable, 1))];
    }

    return res.json({ stats, bars, announcements, role, scope: req.auth.scope });
  }),
);

app.get(
  "/api/attendance",
  auth,
  asyncHandler(async (req, res) => {
    const filter = {};
    const role = roleOf(req);
    if (role === "student") {
      filter.student = req.user._id;
    } else if (role === "parent") {
      filter.student = { $in: childIds(req.user) };
    } else if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      filter.className = { $in: scope.classes };
      if (req.query.className && scope.classes.includes(String(req.query.className))) {
        filter.className = req.query.className;
      } else if (req.query.className) {
        return res.status(403).json({ message: "You do not have access to this class." });
      }
      if (req.query.student) filter.student = req.query.student;
    } else if (req.query.student) {
      filter.student = req.query.student;
    }
    if (req.query.date) filter.date = req.query.date;
    if (role === "admin" && req.query.className) {
      filter.className = req.query.className;
    }
    const records = await Attendance.find(filter)
      .populate("student", "name email className")
      .sort({ date: -1 })
      .limit(500);
    return res.json(records);
  }),
);

const todayIso = () => new Date().toISOString().slice(0, 10);

app.get(
  "/api/attendance/backdate-requests",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = role === "teacher" ? { teacherId: req.user._id } : {};
    const list = await BackdateRequest.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return res.json(list);
  }),
);

app.post(
  "/api/attendance/backdate-request",
  auth,
  allow("teacher"),
  asyncHandler(async (req, res) => {
    const { className, date, reason } = req.body;
    if (!className || !date || !String(reason || "").trim()) {
      return res.status(400).json({ message: "Class, date and reason are required." });
    }
    const scope = getTeacherScope(req.user);
    if (!scope.classes.includes(String(className))) {
      return res.status(403).json({ message: "You can only request edits for your assigned classes." });
    }
    if (String(date) >= todayIso()) {
      return res.status(400).json({ message: "Backdate approval is only required for past dates." });
    }
    const existing = await BackdateRequest.findOne({
      teacherId: req.user._id,
      className: String(className),
      date: String(date),
      status: { $in: ["pending", "approved"] },
    });
    if (existing) {
      return res.status(409).json({
        message: existing.status === "approved"
          ? "You already have an active approval for this class and date."
          : "A pending request already exists for this class and date.",
      });
    }
    const created = await BackdateRequest.create({
      teacherId: req.user._id,
      teacherName: req.user.name,
      className: String(className),
      date: String(date),
      reason: String(reason).trim(),
      status: "pending",
    });
    await audit(req, "requested", "backdate_attendance", `${req.user.name} · Class ${className} · ${date}`);
    return res.status(201).json(created);
  }),
);

app.patch(
  "/api/attendance/backdate-requests/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { status, reviewNote } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be approved or rejected." });
    }
    const doc = await BackdateRequest.findByIdAndUpdate(
      req.params.id,
      {
        status,
        reviewNote: String(reviewNote || "").trim(),
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
      { new: true },
    );
    if (!doc) return res.status(404).json({ message: "Request not found." });
    await audit(req, status, "backdate_attendance", `${doc.teacherName} · Class ${doc.className} · ${doc.date}`);
    await notifyUsers(
      [String(doc.teacherId)],
      `Backdated attendance ${status}`,
      `Your request for Class ${doc.className} on ${doc.date} was ${status}.${doc.reviewNote ? ` Note: ${doc.reviewNote}` : ""}`,
    );
    return res.json(doc);
  }),
);

app.post(
  "/api/attendance",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { student, date, status, note } = req.body;
    if (!student || !date || !["present", "absent", "late", "leave"].includes(status)) {
      return res.status(400).json({ message: "Student, date and valid status are required." });
    }
    const studentDoc = await User.findOne({ _id: student, role: "student" });
    if (!studentDoc) return res.status(400).json({ message: "Student not found." });
    let approvedBackdate = null;
    if (roleOf(req) === "teacher") {
      const scope = getTeacherScope(req.user);
      if (!scope.classes.includes(String(studentDoc.className))) {
        return res.status(403).json({ message: "You can only mark attendance for your assigned classes." });
      }
      if (String(date) < todayIso()) {
        approvedBackdate = await BackdateRequest.findOne({
          teacherId: req.user._id,
          className: String(studentDoc.className),
          date: String(date),
          status: "approved",
        });
        if (!approvedBackdate) {
          return res.status(403).json({
            message: "Backdated attendance is locked. Please request Admin approval to edit past dates.",
          });
        }
      }
    }
    const record = await Attendance.findOneAndUpdate(
      { student, date },
      {
        student,
        date,
        status,
        note,
        className: studentDoc.className,
        markedBy: req.user._id,
      },
      { upsert: true, new: true, runValidators: true },
    );
    if (approvedBackdate) {
      approvedBackdate.status = "used";
      await approvedBackdate.save();
    }
    await audit(req, "marked", "attendance", `${studentDoc.name} · ${date} · ${status}${approvedBackdate ? " (backdate approved)" : ""}`);
    emitChanged(
      { type: "attendance", student: String(studentDoc._id), date },
      { student: String(studentDoc._id), className: studentDoc.className },
    );
    if (status === "absent") {
      const parentIds = await parentsOfStudent(studentDoc._id);
      triggerAlert({
        userIds: [String(studentDoc._id), ...parentIds],
        email: studentDoc.email,
        phone: studentDoc.phone,
        title: "Attendance Alert: Absent",
        message: `${studentDoc.name} was marked absent on ${date}.`,
        event: "attendance_absent",
        role: "parent",
      }).catch(() => {});
    }
    return res.json(record);
  }),
);

app.post(
  "/api/attendance/bulk",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { className, date, records, status } = req.body;
    if (!className || !date || !Array.isArray(records) || !records.length) {
      return res.status(400).json({ message: "Class, date and student records are required." });
    }
    let approvedBackdate = null;
    if (roleOf(req) === "teacher") {
      const scope = getTeacherScope(req.user);
      if (!scope.classes.includes(String(className))) {
        return res.status(403).json({ message: "You can only mark attendance for your assigned classes." });
      }
      if (String(date) < todayIso()) {
        approvedBackdate = await BackdateRequest.findOne({
          teacherId: req.user._id,
          className: String(className),
          date: String(date),
          status: "approved",
        });
        if (!approvedBackdate) {
          return res.status(403).json({
            message: "Backdated attendance is locked. Please request Admin approval to edit past dates.",
          });
        }
      }
    }
    const defaultStatus = ["present", "absent", "late", "leave"].includes(status) ? status : "present";
    const entries = records.map(record => ({
      student: String(record.student),
      status: ["present", "absent", "late", "leave"].includes(record.status) ? record.status : defaultStatus,
      note: String(record.note || ""),
    }));
    const studentIds = [...new Set(entries.map(entry => entry.student))];
    const students = await User.find(
      { _id: { $in: studentIds }, role: "student", className },
      "_id name className",
    ).lean();
    if (students.length !== studentIds.length) {
      return res.status(400).json({ message: "Every selected student must belong to the chosen class." });
    }
    await Attendance.bulkWrite(
      students.map(student => {
        const entry = entries.find(item => item.student === String(student._id));
        return {
          updateOne: {
            filter: { student: student._id, date },
            update: {
              $set: {
                student: student._id,
                date,
                status: entry.status,
                note: entry.note,
                className,
                markedBy: req.user._id,
              },
            },
            upsert: true,
          },
        };
      }),
    );
    if (approvedBackdate) {
      approvedBackdate.status = "used";
      await approvedBackdate.save();
    }
    await audit(req, "marked", "attendance", `${className} · ${date} · ${students.length} students${approvedBackdate ? " (backdate approved)" : ""}`);
    for (const student of students) {
      emitChanged(
        { type: "attendance", student: String(student._id), date },
        { student: String(student._id), className },
      );
    }
    return res.json({ message: `${students.length} attendance records saved.`, count: students.length });
  }),
);

app.get(
  "/api/marks",
  auth,
  asyncHandler(async (req, res) => {
    const filter = {};
    const role = roleOf(req);
    if (role === "student") {
      filter.student = req.user._id;
      filter.published = true;
    } else if (role === "parent") {
      filter.student = { $in: childIds(req.user) };
      filter.published = true;
    } else if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      if (req.query.className && !scope.classes.includes(String(req.query.className))) {
        return res.status(403).json({ message: "You do not have access to this class." });
      }
      const targetClasses = req.query.className ? [String(req.query.className)] : scope.classes;
      const allowedStudents = await User.find(
        { role: "student", className: { $in: targetClasses }, isDeleted: { $ne: true } },
        "_id className",
      ).lean();
      if (scope.classTeacherOf && targetClasses.includes(scope.classTeacherOf)) {
        const ctStudentIds = allowedStudents.filter(s => String(s.className) === scope.classTeacherOf).map(s => s._id);
        const otherStudentIds = allowedStudents.filter(s => String(s.className) !== scope.classTeacherOf).map(s => s._id);
        filter.$or = [
          { student: { $in: ctStudentIds } },
          ...(otherStudentIds.length
            ? [{ student: { $in: otherStudentIds }, ...(scope.subjects.length ? { subject: { $in: scope.subjects } } : {}) }]
            : []),
        ];
      } else {
        filter.student = { $in: allowedStudents.map(s => s._id) };
        if (scope.subjects.length) filter.subject = { $in: scope.subjects };
      }
    } else if (req.query.student) {
      filter.student = req.query.student;
    }
    const marks = await Mark.find(filter)
      .populate("student", "name className")
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    return res.json(marks);
  }),
);

app.post(
  "/api/marks",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const { student, subject, exam, score, maxScore, published } = req.body;
    const validScore =
      Number.isFinite(Number(score)) &&
      Number.isFinite(Number(maxScore)) &&
      Number(maxScore) > 0 &&
      Number(score) >= 0 &&
      Number(score) <= Number(maxScore);
    if (!student || !subject || !exam || !validScore) {
      return res.status(400).json({ message: "Enter valid student, subject, exam and marks." });
    }
    const studentDoc = await User.findOne({ _id: student, role: "student" });
    if (!studentDoc) return res.status(400).json({ message: "Student not found." });
    if (roleOf(req) === "teacher") {
      const scope = getTeacherScope(req.user);
      if (!scope.classes.includes(String(studentDoc.className))) {
        return res.status(403).json({ message: "You can only enter marks for your assigned classes." });
      }
      if (scope.subjects.length && !scope.subjects.map(s => s.toLowerCase()).includes(String(subject).trim().toLowerCase())) {
        return res.status(403).json({ message: "You can only enter marks for your assigned subjects." });
      }
    }
    const mark = await Mark.create({
      student,
      subject,
      exam,
      score: Number(score),
      maxScore: Number(maxScore),
      published: Boolean(published),
      enteredBy: req.user._id,
    });
    await audit(req, "created", "mark", `${subject} · ${score}/${maxScore}`);
    emitChanged({ type: "marks", student: String(student) }, { student: String(student) });
    if (mark.published) {
      await notifyUsers(
        [String(student), ...(await parentsOfStudent(student))],
        "New result published",
        `${subject} · ${score}/${maxScore} has been published for ${studentDoc.name}.`,
      );
    }
    return res.status(201).json(mark);
  }),
);

app.patch(
  "/api/marks/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await Mark.findById(req.params.id).populate("student", "className");
    if (!existing) return res.status(404).json({ message: "Mark not found." });
    if (roleOf(req) === "teacher") {
      const scope = getTeacherScope(req.user);
      const cls = String(existing.student?.className || "");
      if (!scope.classes.includes(cls)) {
        return res.status(403).json({ message: "You can only edit marks for your assigned classes." });
      }
      if (scope.subjects.length && !scope.subjects.map(s => s.toLowerCase()).includes(String(existing.subject).trim().toLowerCase())) {
        return res.status(403).json({ message: "You can only edit marks for your assigned subjects." });
      }
    }
    const allowed = ["student", "subject", "exam", "score", "maxScore", "published"];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([key, value]) => allowed.includes(key) && value !== undefined),
    );
    if (update.student) {
      const studentDoc = await User.findOne({ _id: update.student, role: "student" });
      if (!studentDoc) return res.status(400).json({ message: "Student not found." });
    }
    const score = Number(update.score ?? existing.score);
    const maxScore = Number(update.maxScore ?? existing.maxScore);
    if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) {
      return res.status(400).json({ message: "Enter valid marks." });
    }
    const wasPublished = existing.published;
    const mark = await Mark.findByIdAndUpdate(
      req.params.id,
      { ...update, score, maxScore },
      { new: true, runValidators: true },
    ).populate("student", "name className");
    await audit(req, "updated", "mark", `${mark.subject} · ${mark.score}/${mark.maxScore}`);
    const studentId = String(mark.student?._id || mark.student);
    emitChanged({ type: "marks", student: studentId }, { student: studentId });
    if (!wasPublished && mark.published) {
      await notifyUsers(
        [studentId, ...(await parentsOfStudent(studentId))],
        "New result published",
        `${mark.subject} · ${mark.score}/${mark.maxScore} has been published.`,
      );
    }
    return res.json(mark);
  }),
);

app.delete(
  "/api/marks/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await Mark.findById(req.params.id).populate("student", "className");
    if (!existing) return res.status(404).json({ message: "Mark not found." });
    if (roleOf(req) === "teacher") {
      const scope = getTeacherScope(req.user);
      const cls = String(existing.student?.className || "");
      if (!scope.classes.includes(cls)) {
        return res.status(403).json({ message: "You can only delete marks for your assigned classes." });
      }
      if (scope.subjects.length && !scope.subjects.map(s => s.toLowerCase()).includes(String(existing.subject).trim().toLowerCase())) {
        return res.status(403).json({ message: "You can only delete marks for your assigned subjects." });
      }
    }
    const mark = await Mark.findByIdAndDelete(req.params.id);
    if (!mark) return res.status(404).json({ message: "Mark not found." });
    await audit(req, "deleted", "mark", `${mark.subject} · ${mark.score}/${mark.maxScore}`);
    const studentId = String(mark.student);
    emitChanged({ type: "marks", student: studentId }, { student: studentId });
    return res.json({ message: "Mark deleted." });
  }),
);

app.get(
  "/api/notes",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    let filter = {};
    if (role === "student") {
      filter = {
        $or: [{ className: req.user.className }, { className: "" }, { className: { $exists: false } }],
      };
    } else if (role === "parent") {
      const classes = await classNamesFor({
        id: req.user._id,
        role,
        scope: req.auth.scope,
        parentOf: req.user.parentOf,
      });
      filter = {
        $or: [
          { className: { $in: classes } },
          { className: "" },
          { className: { $exists: false } },
        ],
      };
    } else if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      filter = {
        $or: [
          { className: { $in: scope.classes } },
          { createdBy: req.user._id },
        ],
      };
    }
    const notes = await Note.find(filter).sort({ createdAt: -1 }).limit(300).lean();
    return res.json(notes);
  }),
);

app.post(
  "/api/notes",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    if (!req.body.title || !req.body.body) {
      return res.status(400).json({ message: "Title and note content are required." });
    }
    const note = await Note.create({
      title: req.body.title,
      body: req.body.body,
      className: req.body.className,
      subject: req.body.subject,
      fileUrl: req.body.fileUrl,
      fileName: req.body.fileName,
      createdBy: req.user._id,
    });
    await audit(req, "created", "note", note.title);
    emitChanged(
      { type: "notes" },
      note.className ? { className: note.className } : { global: true },
    );
    return res.status(201).json(note);
  }),
);

app.post(
  "/api/notes/upload",
  auth,
  allow("admin", "teacher"),
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "Choose a file to upload." });
    await audit(req, "uploaded", "note", req.file.originalname);
    return res.status(201).json({
      url: `/api/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      size: req.file.size,
    });
  }),
);

app.patch(
  "/api/notes/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await Note.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Note not found." });
    const allowed = ["title", "body", "className", "subject", "fileUrl", "fileName"];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([key, value]) => allowed.includes(key) && value !== undefined),
    );
    if (update.fileUrl && update.fileUrl !== existing.fileUrl) {
      await removeUploadedFile(existing.fileUrl);
    }
    const note = await Note.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    await audit(req, "updated", "note", note.title);
    emitChanged({ type: "notes" }, note.className ? { className: note.className } : { global: true });
    return res.json(note);
  }),
);

app.delete(
  "/api/notes/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const note = await Note.findByIdAndDelete(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found." });
    await removeUploadedFile(note.fileUrl);
    await audit(req, "deleted", "note", note.title);
    emitChanged({ type: "notes" }, note.className ? { className: note.className } : { global: true });
    return res.json({ message: "Note deleted." });
  }),
);

app.get(
  "/api/timetable",
  auth,
  asyncHandler(async (req, res) => {
    const filter = {};
    const role = roleOf(req);
    if (role === "student") {
      filter.className = req.user.className;
    } else if (role === "parent") {
      const classes = await classNamesFor({
        id: req.user._id,
        role,
        scope: req.auth.scope,
        parentOf: req.user.parentOf,
      });
      filter.className = { $in: classes };
    } else if (role === "teacher") {
      const scope = getTeacherScope(req.user);
      if (req.query.className && !scope.classes.includes(String(req.query.className))) {
        return res.status(403).json({ message: "You do not have access to this class." });
      }
      if (req.query.teacher && String(req.query.teacher) !== String(req.user._id)) {
        return res.status(403).json({ message: "Teachers can only view their own teaching schedule." });
      }
      if (req.query.className) {
        filter.className = String(req.query.className);
      } else {
        filter.teacher = req.user._id;
      }
    } else if (req.query.className) {
      filter.className = req.query.className;
    }
    const items = await Timetable.find(filter)
      .populate("teacher", "name")
      .sort({ day: 1, startTime: 1 })
      .limit(500)
      .lean();
    return res.json(items);
  }),
);

app.post(
  "/api/timetable",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { className, day, startTime, endTime, subject, teacher } = req.body;
    if (!className || !day || !startTime || !endTime || !subject) {
      return res.status(400).json({ message: "Class, day, times and subject are required." });
    }
    const classConflict = await Timetable.findOne({ className, day, startTime });
    if (classConflict) {
      return res.status(409).json({ message: `Class ${className} already has ${classConflict.subject} on ${day} at ${startTime}.` });
    }
    if (teacher) {
      const teacherConflict = await Timetable.findOne({ teacher, day, startTime });
      if (teacherConflict) {
        return res.status(409).json({ message: `Selected teacher is already booked for Class ${teacherConflict.className} on ${day} at ${startTime}.` });
      }
    }
    const item = await Timetable.create(req.body);
    await audit(req, "created", "timetable", `${className} ${day} ${subject}`);
    emitChanged({ type: "timetable" }, { className });
    return res.status(201).json(item);
  }),
);

app.patch(
  "/api/timetable/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const existing = await Timetable.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Timetable entry not found." });
    const allowed = ["className", "day", "startTime", "endTime", "subject", "room", "teacher"];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([key, value]) => allowed.includes(key) && value !== undefined),
    );
    const item = await Timetable.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    }).populate("teacher", "name");
    await audit(req, "updated", "timetable", `${item.className} ${item.day} ${item.subject}`);
    emitChanged({ type: "timetable" }, { className: item.className });
    if (existing.className !== item.className) {
      emitChanged({ type: "timetable" }, { className: existing.className });
    }
    return res.json(item);
  }),
);

app.delete(
  "/api/timetable/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const item = await Timetable.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Timetable entry not found." });
    await audit(req, "deleted", "timetable", `${item.className} ${item.day} ${item.subject}`);
    emitChanged({ type: "timetable" }, { className: item.className });
    return res.json({ message: "Timetable entry deleted." });
  }),
);

async function getAdmissionWindow() {
  const info = await SchoolInfo.findOne({ key: "main" })
    .select("admissionsOpen admissionStartDate admissionEndDate admissionAcademicYear admissionClosedMessage")
    .lean();
  const admissionsOpen = info?.admissionsOpen !== false;
  const admissionStartDate = String(info?.admissionStartDate || "").trim();
  const admissionEndDate = String(info?.admissionEndDate || "").trim();
  const admissionAcademicYear = String(info?.admissionAcademicYear || "2026–27").trim();
  const admissionClosedMessage = String(
    info?.admissionClosedMessage || `Admissions for AY ${admissionAcademicYear} are currently closed. Next cycle opens soon.`,
  ).trim();
  const today = new Date().toISOString().slice(0, 10);
  const beforeStart = Boolean(admissionStartDate && today < admissionStartDate);
  const afterEnd = Boolean(admissionEndDate && today > admissionEndDate);
  const isOpen = admissionsOpen && !beforeStart && !afterEnd;
  return {
    isOpen,
    admissionsOpen,
    admissionStartDate,
    admissionEndDate,
    admissionAcademicYear,
    admissionClosedMessage,
    beforeStart,
    afterEnd,
  };
}

app.get(
  "/api/admissions/status",
  asyncHandler(async (_, res) => {
    return res.json(await getAdmissionWindow());
  }),
);

app.patch(
  "/api/admissions/settings",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const update = {};
    if (typeof req.body.admissionsOpen === "boolean") update.admissionsOpen = req.body.admissionsOpen;
    if (req.body.admissionStartDate !== undefined) update.admissionStartDate = String(req.body.admissionStartDate || "").trim();
    if (req.body.admissionEndDate !== undefined) update.admissionEndDate = String(req.body.admissionEndDate || "").trim();
    if (req.body.admissionAcademicYear !== undefined) update.admissionAcademicYear = String(req.body.admissionAcademicYear || "2026–27").trim();
    if (req.body.admissionClosedMessage !== undefined) update.admissionClosedMessage = String(req.body.admissionClosedMessage || "").trim();
    await SchoolInfo.findOneAndUpdate({ key: "main" }, update, { new: true, upsert: true });
    const windowState = await getAdmissionWindow();
    await audit(req, "updated", "admission_settings", `Open=${windowState.admissionsOpen} (${windowState.admissionStartDate || "any"} to ${windowState.admissionEndDate || "any"})`);
    return res.json(windowState);
  }),
);

app.get(
  "/api/admissions",
  auth,
  allow("admin"),
  asyncHandler(async (_, res) => {
    const admissions = await Admission.find().sort({ createdAt: -1 }).limit(500).lean();
    return res.json(admissions);
  }),
);

app.post(
  "/api/admissions",
  admissionLimiter,
  asyncHandler(async (req, res) => {
    const windowState = await getAdmissionWindow();
    if (!windowState.isOpen) {
      return res.status(403).json({
        message: windowState.admissionClosedMessage,
        admissionsClosed: true,
      });
    }
    const { studentName, parentName, email, phone, applyingClass } = req.body;
    if (!studentName?.trim() || !phone?.trim()) {
      return res.status(400).json({ message: "Student name and contact phone are required." });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    const item = await Admission.create({
      studentName: studentName.trim(),
      parentName,
      email,
      phone: phone.trim(),
      applyingClass,
    });
    if (email) {
      sendMail({
        to: email,
        role: "admissions",
        subject: "SchoolSphere Admission Enquiry Received",
        text: `Hello ${parentName || studentName},\n\nWe have received the admission enquiry for ${studentName}${applyingClass ? ` (Class ${applyingClass})` : ""}. Our admissions team will contact you soon at ${phone.trim()}.\n\nRegards,\nSchoolSphere Admissions`,
      }).catch(() => {});
    }
    emitChanged({ type: "admission" }, { roles: ["admin"] });
    return res.status(201).json({ message: "Admission enquiry submitted.", admission: item });
  }),
);

app.patch(
  "/api/admissions/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const item = await Admission.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, notes: req.body.notes },
      { new: true, runValidators: true },
    );
    if (!item) return res.status(404).json({ message: "Admission not found." });
    await audit(req, "updated", "admission", `${item.studentName}: ${item.status}`);
    emitChanged({ type: "admission" }, { roles: ["admin"] });
    await notifyUsers(
      asIds(await Admin.find({ isActive: true }, "_id").lean()),
      "Admission status updated",
      `${item.studentName} is now ${item.status}.`,
    );
    return res.json(item);
  }),
);

app.get(
  "/api/faculty/public",
  asyncHandler(async (_, res) => {
    const teachers = await User.find({ role: "teacher", isDeleted: { $ne: true } })
      .select("name designation department qualification experienceYears subjects assignedClasses classTeacherOf bio")
      .sort({ department: 1, name: 1 })
      .lean();
    return res.json(teachers);
  }),
);

app.get(
  "/api/fees",
  auth,
  allow("admin", "accountant", "student", "parent"),
  asyncHandler(async (req, res) => {
    const filter = { isDeleted: { $ne: true } };
    const role = roleOf(req);
    if (role === "student") {
      filter.student = req.user._id;
    } else if (role === "parent") {
      filter.student = { $in: childIds(req.user) };
    } else if (req.query.student) {
      filter.student = req.query.student;
    }
    const fees = await Fee.find(filter)
      .populate("student", "name className section rollNo admissionNo email")
      .sort({ createdAt: -1 })
      .limit(1000)
      .lean();
    return res.json(fees);
  }),
);

app.post(
  "/api/fees",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    if (
      !req.body.student ||
      !req.body.title ||
      !Number.isFinite(Number(req.body.amount)) ||
      Number(req.body.amount) < 0
    ) {
      return res.status(400).json({ message: "Student, fee title and valid amount are required." });
    }
    const studentDoc = await User.findOne({ _id: req.body.student, role: "student" });
    if (!studentDoc) return res.status(400).json({ message: "Student not found." });
    const status = req.body.status || "due";
    const amount = Number(req.body.amount);
    const hasPayment = status === "paid" || status === "partial";
    const paidAmount =
      status === "paid"
        ? amount
        : status === "partial"
          ? Math.min(amount, Math.max(0, Number(req.body.paidAmount) || Math.round(amount / 2)))
          : 0;
    const feeCount = hasPayment ? await Fee.countDocuments({ receiptNo: { $exists: true, $ne: "" } }) : 0;
    const receiptNo =
      req.body.receiptNo ||
      (hasPayment ? `SA/RCP/2026-27/${String(feeCount + 1).padStart(4, "0")}` : "");
    const fee = await Fee.create({
      student: req.body.student,
      title: req.body.title,
      amount,
      dueDate: req.body.dueDate,
      status,
      receiptNo,
      paidAmount,
      paidAt: hasPayment ? new Date() : null,
      paymentMode: hasPayment ? req.body.paymentMode || "Online / UPI" : "",
      transactionRef: hasPayment ? req.body.transactionRef || `TXN-${Date.now().toString().slice(-8)}` : "",
      recordedBy: req.user._id,
    });
    await audit(req, "created", "fee", `${fee.title} · ₹${fee.amount}`);
    emitChanged({ type: "fees", student: String(studentDoc._id) }, { student: String(studentDoc._id) });
    await notifyUsers(
      [String(studentDoc._id), ...(await parentsOfStudent(studentDoc._id))],
      "New fee record",
      `${fee.title} of ₹${fee.amount} has been added with status ${fee.status}.`,
    );
    return res.status(201).json(fee);
  }),
);

app.patch(
  "/api/fees/:id",
  auth,
  allow("admin", "accountant"),
  asyncHandler(async (req, res) => {
    if (!["due", "pending", "overdue", "paid", "partial"].includes(req.body.status)) {
      return res.status(400).json({ message: "Invalid fee status." });
    }
    const existing = await Fee.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Fee record not found." });
    const nextStatus = req.body.status;
    const hasPayment = nextStatus === "paid" || nextStatus === "partial";
    let receiptNo = req.body.receiptNo || existing.receiptNo || "";
    if (hasPayment && !receiptNo) {
      const feeCount = await Fee.countDocuments({ receiptNo: { $exists: true, $ne: "" } });
      receiptNo = `SA/RCP/2026-27/${String(feeCount + 1).padStart(4, "0")}`;
    }
    const paidAmount =
      nextStatus === "paid"
        ? existing.amount
        : nextStatus === "partial"
          ? Math.min(existing.amount, Math.max(0, Number(req.body.paidAmount) || existing.paidAmount || Math.round(existing.amount / 2)))
          : 0;
    const fee = await Fee.findByIdAndUpdate(
      req.params.id,
      {
        status: nextStatus,
        receiptNo,
        paidAmount,
        paidAt: hasPayment ? existing.paidAt || new Date() : null,
        paymentMode: hasPayment ? req.body.paymentMode || existing.paymentMode || "Online / UPI" : "",
        transactionRef: hasPayment ? req.body.transactionRef || existing.transactionRef || `TXN-${Date.now().toString().slice(-8)}` : "",
      },
      { new: true, runValidators: true },
    ).populate("student", "name className section rollNo admissionNo email");
    await audit(req, "updated", "fee", `${fee.title}: ${fee.status}`);
    const studentId = String(fee.student?._id || fee.student);
    emitChanged({ type: "fees", student: studentId }, { student: studentId });
    await notifyUsers(
      [studentId, ...(await parentsOfStudent(studentId))],
      "Fee status updated",
      `${fee.title} is now ${fee.status}.`,
    );
    if (["paid", "overdue", "due"].includes(fee.status)) {
      triggerAlert({
        email: fee.student?.email,
        title: fee.status === "paid" ? "Fee Payment Receipt" : "Fee Reminder",
        message: `${fee.title} (₹${fee.amount}) status is now ${fee.status}.`,
        event: fee.status === "paid" ? "fee_paid" : "fee_reminder",
        role: "parent",
        channels: ["email", "sms", "whatsapp"],
      }).catch(() => {});
    }
    return res.json(fee);
  }),
);

app.delete(
  "/api/fees/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const fee = await Fee.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id },
      { new: true },
    );
    if (!fee) return res.status(404).json({ message: "Fee record not found." });
    await audit(req, "soft-deleted", "fee", `${fee.title} · ₹${fee.amount}`);
    emitChanged({ type: "fees" }, { global: true });
    return res.json({ message: "Fee record moved to Trash." });
  }),
);

const CURRENT_ACADEMIC_YEAR = "2026-27";

async function nextRefNo(Model, year = CURRENT_ACADEMIC_YEAR, tag = "") {
  const prefix = tag ? `SA/${year}/${tag}-` : `SA/${year}/`;
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const docs = await Model.find({ refNo: { $regex: `^${escaped}` } }, "refNo").lean();
  let maxNum = 0;
  for (const doc of docs) {
    const suffix = String(doc.refNo || "").slice(prefix.length);
    const num = Number.parseInt(suffix, 10);
    if (Number.isFinite(num) && num > maxNum) maxNum = num;
  }
  return `${prefix}${String(maxNum + 1).padStart(3, "0")}`;
}

app.get(
  "/api/letters/next-ref",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const year = String(req.query.academicYear || CURRENT_ACADEMIC_YEAR);
    const refNo = await nextRefNo(LetterRecord, year);
    return res.json({ refNo, academicYear: year });
  }),
);

app.get(
  "/api/letters",
  auth,
  allow("admin"),
  asyncHandler(async (_, res) => {
    const items = await LetterRecord.find().sort({ createdAt: -1 }).limit(200);
    return res.json(items);
  }),
);

app.post(
  "/api/letters",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const { type, recipient, subject, body, date, signatoryName, signatoryTitle, academicYear } = req.body;
    if (!subject?.trim() || !body?.trim()) {
      return res.status(400).json({ message: "Subject and letter body are required." });
    }
    const year = String(academicYear || CURRENT_ACADEMIC_YEAR);
    const refNo = await nextRefNo(LetterRecord, year);
    const letter = await LetterRecord.create({
      refNo,
      date: date || new Date().toISOString().slice(0, 10),
      type: type || "Official Circular",
      recipient: recipient?.trim() || "To Whom It May Concern",
      subject: subject.trim(),
      body: body.trim(),
      signatoryName: signatoryName?.trim() || "Dr. Meera Patel",
      signatoryTitle: signatoryTitle?.trim() || "Principal, Chetwode Crest Academy",
      academicYear: year,
      createdBy: req.user._id,
    });
    await audit(req, "issued", "letter", `${letter.refNo} · ${letter.subject}`);
    return res.status(201).json(letter);
  }),
);

app.delete(
  "/api/letters/:id",
  auth,
  allow("admin"),
  asyncHandler(async (req, res) => {
    const letter = await LetterRecord.findByIdAndDelete(req.params.id);
    if (!letter) return res.status(404).json({ message: "Letter not found." });
    await audit(req, "deleted", "letter", `${letter.refNo} · ${letter.subject}`);
    return res.json({ message: "Letter deleted." });
  }),
);

app.get(
  "/api/notices/public",
  asyncHandler(async (req, res) => {
    const filter = { isPublic: true, published: { $ne: false }, isDeleted: { $ne: true } };
    const { q, category, className, academicYear, limit } = req.query;
    if (category && category !== "All") filter.category = category;
    if (className && className !== "All Classes") {
      filter.$or = [{ className }, { className: "All Classes" }, { className: "" }, { className: { $exists: false } }];
    }
    if (academicYear && academicYear !== "All") filter.academicYear = academicYear;
    if (q?.trim()) {
      const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$and = [{ $or: [{ title: rx }, { summary: rx }, { message: rx }, { refNo: rx }] }];
    }
    const max = Math.min(Math.max(Number(limit) || 100, 1), 200);
    const items = await Announcement.find(filter)
      .sort({ pinned: -1, publishedAt: -1, createdAt: -1 })
      .limit(max);
    return res.json(items);
  }),
);

app.get(
  "/api/notices/public/:id",
  asyncHandler(async (req, res) => {
    const item = await Announcement.findOne({
      _id: req.params.id,
      isPublic: true,
      published: { $ne: false },
    });
    if (!item) return res.status(404).json({ message: "Notice not found." });
    return res.json(item);
  }),
);

app.post(
  "/api/notices/upload",
  auth,
  allow("admin", "teacher"),
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) return res.status(400).json({ message: "Choose a file to upload." });
    await audit(req, "uploaded", "notice", req.file.originalname);
    return res.status(201).json({
      url: `/api/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      size: req.file.size,
    });
  }),
);

app.get(
  "/api/announcements",
  auth,
  asyncHandler(async (req, res) => {
    const role = roleOf(req);
    const filter = role === "admin" || role === "teacher" ? { isDeleted: { $ne: true } } : { ...audienceFilter(req), published: { $ne: false }, isDeleted: { $ne: true } };
    const items = await Announcement.find(filter)
      .sort({ pinned: -1, createdAt: -1 })
      .limit(200);
    return res.json(items);
  }),
);

app.post(
  "/api/announcements",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const {
      title,
      message,
      summary,
      category,
      academicYear,
      className,
      isPublic,
      pinned,
      published,
      attachmentUrl,
      attachmentName,
    } = req.body;
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ message: "Title and message are required." });
    }
    const audience = req.body.audience || "all";
    const year = String(academicYear || CURRENT_ACADEMIC_YEAR);
    const refNo = await nextRefNo(Announcement, year, "N");
    const isPublished = published === undefined ? true : Boolean(published);
    const announcement = await Announcement.create({
      refNo,
      title: title.trim(),
      summary: (summary || message.trim().slice(0, 160)).trim(),
      message: message.trim(),
      category: category || "General",
      academicYear: year,
      className: className || "All Classes",
      audience,
      isPublic: Boolean(isPublic),
      pinned: Boolean(pinned),
      published: isPublished,
      publishedAt: isPublished ? new Date() : null,
      attachmentUrl: attachmentUrl || "",
      attachmentName: attachmentName || "",
      createdBy: req.user._id,
    });
    await audit(req, "published", "announcement", `${refNo} · ${title}`);
    if (isPublished) {
      for (const room of announcementRooms(audience)) {
        io.to(room).emit("announcement:new", announcement);
      }
      emitChanged({ type: "announcements" }, { roles: ["student", "teacher", "parent"] });
      await notifyUsers(await audienceRecipients(audience), "New notice", title);
    }
    return res.status(201).json(announcement);
  }),
);

app.patch(
  "/api/announcements/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const existing = await Announcement.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: "Notice not found." });
    const allowed = [
      "title",
      "summary",
      "message",
      "category",
      "academicYear",
      "className",
      "audience",
      "isPublic",
      "pinned",
      "published",
      "attachmentUrl",
      "attachmentName",
    ];
    const update = Object.fromEntries(
      Object.entries(req.body).filter(([key, value]) => allowed.includes(key) && value !== undefined),
    );
    if (update.published === true && !existing.publishedAt) update.publishedAt = new Date();
    const updated = await Announcement.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    await audit(req, "updated", "announcement", `${updated.refNo || ""} · ${updated.title}`);
    emitChanged({ type: "announcements" }, { global: true });
    return res.json(updated);
  }),
);

app.delete(
  "/api/announcements/:id",
  auth,
  allow("admin", "teacher"),
  asyncHandler(async (req, res) => {
    const deleted = await Announcement.findByIdAndUpdate(
      req.params.id,
      { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id },
      { new: true },
    );
    if (!deleted) return res.status(404).json({ message: "Notice not found." });
    await audit(req, "soft-deleted", "announcement", `${deleted.refNo || ""} · ${deleted.title}`);
    emitChanged({ type: "announcements" }, { global: true });
    return res.json({ message: "Notice moved to Trash." });
  }),
);

app.get(
  "/api/activity",
  auth,
  allow("admin"),
  asyncHandler(async (_, res) => {
    const activity = await Activity.find().sort({ createdAt: -1 }).limit(200).lean();
    return res.json(activity);
  }),
);

app.get(
  "/api/notifications",
  auth,
  asyncHandler(async (req, res) => {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    return res.json(notifications);
  }),
);

app.patch(
  "/api/notifications/:id/read",
  auth,
  asyncHandler(async (req, res) => {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { read: true },
      { new: true },
    );
    if (!notification) return res.status(404).json({ message: "Notification not found." });
    return res.json(notification);
  }),
);

const ROOM_PATTERN = /^[a-zA-Z0-9_-]{1,80}$/;

async function allowedChatRooms(profile) {
  const rooms = new Set(["campus-general"]);
  if (profile.scope === "admin") {
    rooms.add("teachers-room");
    rooms.add("admins-room");
    const classes = await Timetable.distinct("className");
    for (const className of classes) rooms.add(`class-${className}`);
    return rooms;
  }
  if (profile.role === "teacher") rooms.add("teachers-room");
  const classes = await classNamesFor(profile);
  for (const className of classes || []) rooms.add(`class-${className}`);
  return rooms;
}

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    const { user, auth: authInfo } = await verifyToken(token);
    socket.profile = {
      ...authInfo,
      name: user.name,
      className: user.className,
      parentOf: user.parentOf,
    };
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

io.on("connection", async socket => {
  const profile = socket.profile;
  socket.join(`feed:${profile.role}`);
  socket.join(`feed:user:${profile.id}`);
  if (profile.scope === "admin") socket.join("feed:admin");

  const studentIds = await studentIdsFor(profile);
  for (const id of studentIds || []) socket.join(`feed:student:${id}`);
  const classes = await classNamesFor(profile);
  for (const className of classes || []) socket.join(`feed:class:${className}`);

  socket.on("chat:join", async room => {
    if (typeof room !== "string" || !ROOM_PATTERN.test(room)) return;
    const allowed = await allowedChatRooms(profile);
    if (!allowed.has(room)) {
      socket.emit("chat:error", { message: "You do not have access to this room." });
      return;
    }
    socket.join(room);
    const history = await ChatMessage.find({ room }).sort({ createdAt: -1 }).limit(50).lean();
    socket.emit("chat:history", history.reverse());
  });

  socket.on("chat:send", async payload => {
    const room = typeof payload?.room === "string" ? payload.room : "";
    const message = String(payload?.message || "").trim();
    if (!ROOM_PATTERN.test(room) || !message || message.length > 2000) return;
    const allowed = await allowedChatRooms(profile);
    if (!allowed.has(room) || !socket.rooms.has(room)) {
      socket.emit("chat:error", { message: "You do not have access to this room." });
      return;
    }
    const saved = await ChatMessage.create({
      room,
      sender: profile.id,
      senderName: profile.name,
      message,
    });
    io.to(room).emit("chat:message", {
      id: saved._id,
      room,
      sender: profile.id,
      senderName: profile.name,
      message,
      createdAt: saved.createdAt,
    });
  });
});

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ message: error.code === "LIMIT_FILE_SIZE" ? "File is larger than 10 MB." : error.message });
  }
  if (typeof error.message === "string" && error.message.startsWith("Only PDF")) {
    return res.status(400).json({ message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ message: "A record with this value already exists." });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ message: error.message });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ message: "Invalid identifier or value." });
  }
  console.error(error);
  return res.status(500).json({ message: "Unexpected server error." });
});

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === "replace-with-a-long-random-secret") {
  console.warn("[SECURITY] Set a strong JWT_SECRET before production use.");
}
if (!process.env.ADMIN_JWT_SECRET) {
  console.warn("[SECURITY] ADMIN_JWT_SECRET is not set; admin tokens use JWT_SECRET.");
}
if (!process.env.ADMIN_ACCESS_KEY) {
  console.warn("[SECURITY] ADMIN_ACCESS_KEY is not set; add a strong key to protect admin login.");
}

const port = process.env.PORT || 5000;
const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/schoolsphere";
await mongoose.connect(mongoUri);
console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
if (mongoose.connection.name !== "schoolsphere") {
  console.warn(`[WARNING] Expected MongoDB database "schoolsphere", but connected to "${mongoose.connection.name}". Check MONGO_URI.`);
}
server.listen(port, () => console.log(`SchoolSphere API listening on ${port}`));
