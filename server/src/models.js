import mongoose from "mongoose";

const { Schema, model } = mongoose;

const adminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    lastLoginAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "admins" },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["student", "teacher", "parent"],
      default: "student",
    },
    phone: String,
    className: String,
    section: String,
    admissionNo: String,
    emailVerified: { type: Boolean, default: false },
    emailOtpHash: String,
    emailOtpExpires: Date,
    resetOtpHash: String,
    resetOtpExpires: Date,
    parentOf: [{ type: Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true, collection: "users" },
);
userSchema.index({ role: 1, className: 1 });

const recordSchema = fields => new Schema(fields, { timestamps: true });

export const Admin = model("Admin", adminSchema);
export const User = model("User", userSchema);

export const Attendance = model(
  "Attendance",
  recordSchema({
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: String, required: true },
    status: {
      type: String,
      enum: ["present", "absent", "late", "leave"],
      required: true,
    },
    className: String,
    markedBy: { type: Schema.Types.ObjectId, ref: "User" },
    note: String,
  }),
);
Attendance.schema.index({ student: 1, date: 1 }, { unique: true });

export const Mark = model(
  "Mark",
  recordSchema({
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, required: true },
    exam: { type: String, required: true },
    score: { type: Number, required: true, min: 0 },
    maxScore: { type: Number, required: true, min: 1 },
    published: { type: Boolean, default: false },
    enteredBy: { type: Schema.Types.ObjectId, ref: "User" },
  }),
);

export const Note = model(
  "Note",
  recordSchema({
    title: { type: String, required: true },
    body: { type: String, required: true },
    className: String,
    subject: String,
    fileUrl: String,
    fileName: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  }),
);

export const Timetable = model(
  "Timetable",
  recordSchema({
    className: { type: String, required: true },
    day: {
      type: String,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ],
      required: true,
    },
    startTime: String,
    endTime: String,
    subject: String,
    room: String,
    teacher: { type: Schema.Types.ObjectId, ref: "User" },
  }),
);

export const Admission = model(
  "Admission",
  recordSchema({
    studentName: { type: String, required: true, trim: true },
    parentName: String,
    email: String,
    phone: { type: String, required: true, trim: true },
    applyingClass: String,
    status: {
      type: String,
      enum: ["new", "contacted", "documents", "accepted", "rejected"],
      default: "new",
    },
    notes: String,
  }),
);

export const Fee = model(
  "Fee",
  recordSchema({
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    dueDate: String,
    status: {
      type: String,
      enum: ["due", "pending", "overdue", "paid", "partial"],
      default: "due",
    },
    receiptNo: String,
    recordedBy: { type: Schema.Types.ObjectId, ref: "User" },
  }),
);

export const Announcement = model(
  "Announcement",
  recordSchema({
    title: { type: String, required: true },
    message: { type: String, required: true },
    audience: {
      type: String,
      enum: ["all", "admin", "teacher", "student", "parent"],
      default: "all",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  }),
);

export const ChatMessage = model(
  "ChatMessage",
  recordSchema({
    room: { type: String, required: true },
    sender: { type: Schema.Types.ObjectId, ref: "User" },
    senderName: String,
    message: { type: String, required: true, maxlength: 2000 },
  }),
);

export const Activity = model(
  "Activity",
  recordSchema({
    actor: { type: Schema.Types.ObjectId, ref: "User" },
    actorName: String,
    scope: { type: String, enum: ["admin", "user", "system"], default: "system" },
    action: String,
    entity: String,
    details: String,
    ip: String,
  }),
);

export const Notification = model(
  "Notification",
  recordSchema({
    user: { type: Schema.Types.ObjectId, required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  }),
);
