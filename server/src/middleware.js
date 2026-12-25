import jwt from "jsonwebtoken";
import { Admin, User, Activity } from "./models.js";

export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

export function roleOf(req) {
  if (req.auth?.scope === "admin") return "admin";
  return req.user?.role || null;
}

export function isAdmin(req) {
  return req.auth?.scope === "admin" && req.user?.isActive !== false;
}

export async function verifyToken(token) {
  const payload = jwt.decode(token);
  if (!payload || !payload.id) throw new Error("Invalid token");

  if (payload.scope === "admin") {
    const secret = process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET;
    const verified = jwt.verify(token, secret);
    if (verified.role !== "admin" || verified.scope !== "admin") {
      throw new Error("Invalid admin token");
    }
    const admin = await Admin.findById(verified.id);
    if (!admin || admin.isActive === false) throw new Error("Admin unavailable");
    return {
      user: admin,
      auth: {
        scope: "admin",
        role: "admin",
        id: String(admin._id),
        name: admin.name,
      },
    };
  }

  const verified = jwt.verify(token, process.env.JWT_SECRET);
  if (verified.scope !== "user") throw new Error("Invalid scope");
  const user = await User.findById(verified.id).select(
    "-password -emailOtpHash -resetOtpHash",
  );
  if (!user || user.role !== verified.role || user.role === "admin") {
    throw new Error("Account unavailable");
  }
  return {
    user,
    auth: {
      scope: "user",
      role: user.role,
      id: String(user._id),
      name: user.name,
    },
  };
}

export async function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ message: "Please sign in." });
    const { user, auth: authInfo } = await verifyToken(token);
    req.user = user;
    req.auth = authInfo;
    next();
  } catch {
    return res
      .status(401)
      .json({ message: "Session expired. Please sign in again." });
  }
}

export function requireUser(req, res, next) {
  if (req.auth?.scope !== "user") {
    return res.status(403).json({ message: "This action is for school accounts." });
  }
  next();
}

export const allow = (...roles) => (req, res, next) => {
  const scope = req.auth?.scope;
  const role = scope === "admin" ? "admin" : req.user?.role;
  if (role === "admin" && scope !== "admin") {
    return res.status(403).json({ message: "You don't have permission for this action." });
  }
  return roles.includes(role)
    ? next()
    : res.status(403).json({ message: "You don't have permission for this action." });
};

export function audienceFilter(req) {
  const role = roleOf(req);
  return { $or: [{ audience: "all" }, { audience: role }] };
}

export function childIds(user) {
  if (!user?.parentOf) return [];
  return user.parentOf.map(id => String(id)).filter(Boolean);
}

export function getTeacherScope(user) {
  const assigned = Array.isArray(user?.assignedClasses) ? user.assignedClasses : [];
  const classes = [
    ...new Set(
      [
        ...assigned.map(a => String(a?.className || "").trim()),
        user?.classTeacherOf ? String(user.classTeacherOf).trim() : "",
        user?.className ? String(user.className).trim() : "",
      ].filter(Boolean),
    ),
  ];
  const subjects = [
    ...new Set(
      [
        ...(Array.isArray(user?.subjects) ? user.subjects : []),
        ...assigned.map(a => a?.subject),
      ]
        .map(s => String(s || "").trim())
        .filter(Boolean),
    ),
  ];
  return {
    classes,
    subjects,
    classTeacherOf: user?.classTeacherOf ? String(user.classTeacherOf).trim() : "",
  };
}

export async function audit(req, action, entity, details = "") {
  try {
    await Activity.create({
      actor: req.user?._id,
      actorName: req.user?.name || req.body?.email || "System",
      scope: req.auth?.scope || "system",
      action,
      entity,
      details,
      ip: req.ip,
    });
  } catch (error) {
    console.error("Audit log error:", error.message);
  }
}
