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
      enum: ["student", "teacher", "parent", "librarian", "accountant"],
      default: "student",
    },
    phone: String,
    emergencyContact: String,
    dob: String,
    gender: { type: String, enum: ["Male", "Female", "Other", ""], default: "" },
    className: String,
    section: String,
    rollNo: String,
    admissionNo: String,
    employeeId: String,
    designation: String,
    department: String,
    qualification: String,
    experienceYears: { type: Number, default: 0 },
    joiningDate: String,
    bio: String,
    bloodGroup: String,
    address: String,
    photoUrl: String,
    cardCode: { type: String, unique: true, sparse: true, trim: true },
    academicYear: { type: String, default: "2026-27" },
    status: { type: String, enum: ["active", "inactive", "alumni"], default: "active" },
    busRouteId: { type: Schema.Types.ObjectId, ref: "BusRoute", default: null },
    busStop: { type: String, default: "" },
    admitCardOverride: { type: Boolean, default: false },
    emailVerified: { type: Boolean, default: false },
    emailOtpHash: String,
    emailOtpExpires: Date,
    resetOtpHash: String,
    resetOtpExpires: Date,
    parentOf: [{ type: Schema.Types.ObjectId, ref: "User" }],
    subjects: [{ type: String, trim: true }],
    assignedClasses: [
      {
        className: { type: String, required: true, trim: true },
        subject: { type: String, default: "", trim: true },
        isClassTeacher: { type: Boolean, default: false },
      },
    ],
    classTeacherOf: { type: String, default: "" },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, default: null },
  },
  { timestamps: true, collection: "users" },
);
userSchema.index({ role: 1, className: 1 });
userSchema.index({ isDeleted: 1, role: 1, createdAt: -1 });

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
Attendance.schema.index({ className: 1, date: -1 });

export const Mark = model(
  "Mark",
  recordSchema({
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, required: true },
    exam: { type: String, required: true },
    term: { type: String, default: "" },
    academicYear: { type: String, default: "2026-27" },
    score: { type: Number, required: true, min: 0 },
    maxScore: { type: Number, required: true, min: 1 },
    theoryScore: { type: Number, default: null },
    practicalScore: { type: Number, default: null },
    maxTheory: { type: Number, default: null },
    maxPractical: { type: Number, default: null },
    published: { type: Boolean, default: false },
    enteredBy: { type: Schema.Types.ObjectId, ref: "User" },
  }),
);
Mark.schema.index({ student: 1, published: 1, createdAt: -1 });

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
    baseAmount: { type: Number, default: 0, min: 0 },
    scholarshipTitle: { type: String, default: "" },
    scholarshipPercent: { type: Number, default: 0, min: 0, max: 100 },
    scholarshipDiscount: { type: Number, default: 0, min: 0 },
    waiverOverrideReason: { type: String, default: "" },
    academicYear: { type: String, default: "2026-27" },
    dueDate: String,
    status: {
      type: String,
      enum: ["due", "pending", "overdue", "paid", "partial"],
      default: "due",
    },
    receiptNo: String,
    paidAmount: { type: Number, default: 0, min: 0 },
    paidAt: { type: Date, default: null },
    paymentMode: { type: String, default: "" },
    transactionRef: { type: String, default: "" },
    recordedBy: { type: Schema.Types.ObjectId, ref: "User" },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, default: null },
  }),
);
Fee.schema.index({ student: 1, isDeleted: 1, status: 1 });
Fee.schema.index({ isDeleted: 1, createdAt: -1 });

export const Announcement = model(
  "Announcement",
  recordSchema({
    refNo: { type: String, trim: true },
    title: { type: String, required: true, trim: true },
    summary: { type: String, trim: true, default: "" },
    message: { type: String, required: true },
    category: {
      type: String,
      enum: ["General", "Academic", "Exam", "Holiday", "Fee Notice", "Event", "Admission"],
      default: "General",
    },
    academicYear: { type: String, default: "2026-27" },
    className: { type: String, default: "All Classes" },
    audience: {
      type: String,
      enum: ["all", "admin", "teacher", "student", "parent"],
      default: "all",
    },
    isPublic: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    published: { type: Boolean, default: true },
    publishedAt: { type: Date, default: Date.now },
    attachmentUrl: { type: String, default: "" },
    attachmentName: { type: String, default: "" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: Schema.Types.ObjectId, default: null },
  }),
);

export const LetterRecord = model(
  "LetterRecord",
  new Schema(
    {
      refNo: { type: String, required: true, unique: true, trim: true },
      date: { type: String, required: true },
      type: {
        type: String,
        enum: [
          "General Notice",
          "Official Circular",
          "Bonafide",
          "Warning/Memo",
          "Invitation",
          "TC Certificate",
          "Custom Letter",
        ],
        default: "Official Circular",
      },
      recipient: { type: String, default: "To Whom It May Concern" },
      subject: { type: String, required: true, trim: true },
      body: { type: String, required: true },
      signatoryName: { type: String, default: "Dr. Meera Patel" },
      signatoryTitle: { type: String, default: "Principal, Chetwode Crest Academy" },
      academicYear: { type: String, default: "2026-27" },
      createdBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "letterrecords" },
  ),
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
Notification.schema.index({ user: 1, read: 1, createdAt: -1 });
Announcement.schema.index({ isPublic: 1, published: 1, isDeleted: 1, pinned: -1, createdAt: -1 });
Activity.schema.index({ createdAt: -1 });

export const BusRoute = model(
  "BusRoute",
  new Schema(
    {
      routeNumber: { type: String, required: true, trim: true },
      busNumber: { type: String, required: true, trim: true },
      driverName: { type: String, required: true, trim: true },
      driverPhone: { type: String, required: true, trim: true },
      attendantName: { type: String, default: "" },
      stops: [
        {
          stopName: { type: String, required: true, trim: true },
          pickupTime: { type: String, default: "" },
          dropTime: { type: String, default: "" },
        },
      ],
      monthlyFee: { type: Number, default: 0, min: 0 },
      status: { type: String, enum: ["active", "inactive"], default: "active" },
      isDeleted: { type: Boolean, default: false },
      deletedAt: { type: Date, default: null },
      deletedBy: { type: Schema.Types.ObjectId, default: null },
    },
    { timestamps: true, collection: "busroutes" },
  ),
);

export const PTM = model(
  "PTM",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      className: { type: String, required: true, trim: true },
      date: { type: String, required: true },
      startTime: { type: String, required: true },
      endTime: { type: String, required: true },
      roomOrLink: { type: String, default: "School Auditorium" },
      agenda: { type: String, default: "" },
      createdBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "ptms" },
  ),
);

export const Grievance = model(
  "Grievance",
  new Schema(
    {
      submittedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
      submitterName: { type: String, default: "" },
      submitterRole: { type: String, default: "" },
      category: {
        type: String,
        enum: ["Academic", "Fee", "Transport", "Facility", "Teacher", "Other"],
        default: "Other",
      },
      subject: { type: String, required: true, trim: true },
      description: { type: String, required: true },
      status: {
        type: String,
        enum: ["Open", "In Progress", "Resolved"],
        default: "Open",
      },
      remarks: { type: String, default: "" },
      handledBy: { type: Schema.Types.ObjectId, default: null },
    },
    { timestamps: true, collection: "grievances" },
  ),
);

export const ExamSchedule = model(
  "ExamSchedule",
  new Schema(
    {
      examName: { type: String, required: true, trim: true },
      className: { type: String, required: true, trim: true },
      academicYear: { type: String, default: "2026-27" },
      subject: { type: String, required: true, trim: true },
      date: { type: String, required: true },
      startTime: { type: String, required: true },
      endTime: { type: String, required: true },
      room: { type: String, default: "Hall A" },
      seatPrefix: { type: String, default: "S" },
      createdBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "examschedules" },
  ),
);

export const LibraryBook = model(
  "LibraryBook",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      author: { type: String, required: true, trim: true },
      isbn: { type: String, default: "", trim: true },
      category: { type: String, default: "General", trim: true },
      totalCopies: { type: Number, required: true, min: 1, default: 1 },
      availableCopies: { type: Number, required: true, min: 0, default: 1 },
      isDeleted: { type: Boolean, default: false },
      deletedAt: { type: Date, default: null },
      deletedBy: { type: Schema.Types.ObjectId, default: null },
    },
    { timestamps: true, collection: "librarybooks" },
  ),
);

export const BookIssue = model(
  "BookIssue",
  new Schema(
    {
      bookId: { type: Schema.Types.ObjectId, ref: "LibraryBook", required: true },
      studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
      issueDate: { type: String, required: true },
      dueDate: { type: String, required: true },
      returnDate: { type: String, default: null },
      status: {
        type: String,
        enum: ["issued", "due_soon", "overdue", "renewed", "damaged", "lost", "returned"],
        default: "issued",
      },
      condition: { type: String, enum: ["Good", "Damaged", "Lost"], default: "Good" },
      renewCount: { type: Number, default: 0, min: 0 },
      renewHistory: [{ type: String }],
      lateFine: { type: Number, default: 0, min: 0 },
      fineAmount: { type: Number, default: 0, min: 0 },
      extraCharges: { type: Number, default: 0, min: 0 },
      totalDue: { type: Number, default: 0, min: 0 },
      fineStatus: { type: String, enum: ["None", "Unpaid", "Paid"], default: "None" },
      notes: { type: String, default: "" },
      issuedBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "bookissues" },
  ),
);

export const NotificationLog = model(
  "NotificationLog",
  new Schema(
    {
      channel: { type: String, enum: ["in-app", "email", "sms", "whatsapp"], required: true },
      recipient: { type: String, required: true },
      message: { type: String, required: true },
      status: { type: String, enum: ["sent", "mocked", "failed", "skipped"], default: "mocked" },
      event: { type: String, default: "general" },
      meta: { type: Schema.Types.Mixed, default: {} },
    },
    { timestamps: true, collection: "notificationlogs" },
  ),
);

export const PromotionHistory = model(
  "PromotionHistory",
  new Schema(
    {
      sourceYear: { type: String, required: true },
      targetYear: { type: String, required: true },
      fromClass: { type: String, required: true },
      toClass: { type: String, required: true },
      promotedCount: { type: Number, default: 0 },
      heldBackCount: { type: Number, default: 0 },
      studentIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
      promotedBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "promotionhistories" },
  ),
);

export const Achievement = model(
  "Achievement",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      category: {
        type: String,
        enum: ["Academic", "Sports", "Cultural", "Olympiad", "Award", "Infrastructure"],
        default: "Academic",
      },
      studentOrTeamName: { type: String, default: "Chetwode Crest Academy" },
      className: { type: String, default: "School" },
      year: { type: String, default: "2026-27" },
      position: { type: String, default: "Winner" },
      description: { type: String, default: "" },
      imageUrl: { type: String, default: "" },
      createdBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "achievements" },
  ),
);

export const SchoolInfo = model(
  "SchoolInfo",
  new Schema(
    {
      key: { type: String, unique: true, default: "main" },
      schoolName: { type: String, default: "Chetwode Crest Academy" },
      tagline: { type: String, default: "Where Curiosity Grows Into Lifelong Excellence" },
      board: { type: String, default: "CBSE (Central Board of Secondary Education)" },
      affiliationNo: { type: String, default: "430412 (Sample)" },
      schoolCode: { type: String, default: "10842 (Sample)" },
      udiseCode: { type: String, default: "05050108412" },
      affiliationStatus: { type: String, default: "Senior Secondary · Provisional" },
      validity: { type: String, default: "01 Apr 2024 – 31 Mar 2029" },
      trustName: { type: String, default: "Chetwode Crest Education & Welfare Trust" },
      medium: { type: String, default: "English" },
      streams: { type: [String], default: ["Science", "Commerce", "Arts"] },
      campusArea: { type: String, default: "4.5 Acres" },
      classrooms: { type: Number, default: 42 },
      labs: { type: [String], default: ["Physics Lab", "Chemistry Lab", "Biology Lab", "Computer Lab", "Robotics & STEM Lab"] },
      libraryBooksCount: { type: Number, default: 15000 },
      smartClasses: { type: Number, default: 28 },
      sportsGround: { type: String, default: "2.2 Acres Multi-Sport Complex" },
      admissionsOpen: { type: Boolean, default: true },
      admissionStartDate: { type: String, default: "" },
      admissionEndDate: { type: String, default: "" },
      admissionAcademicYear: { type: String, default: "2026–27" },
      admissionClosedMessage: {
        type: String,
        default: "Admissions for AY 2026–27 are currently closed. Next cycle opens soon.",
      },
      annualFeeHikePercent: { type: Number, default: 5, min: 0, max: 50 },
      principalName: { type: String, default: "Dr. Meera Patel" },
      principalMessage: {
        type: String,
        default: "At Chetwode Crest Academy, Dehradun, we believe every child carries unique potential. Our mission is to blend academic rigor with empathy, creativity, and real-world readiness — supported seamlessly by teachers, parents, and our connected SchoolSphere ERP.",
      },
      contactEmail: { type: String, default: "school@amardip.me" },
      contactPhone: { type: String, default: "+91 135 278 4500" },
      address: { type: String, default: "Chetwode Crest Academy, Sahastradhara Road, Near Kulhan, Dehradun, Uttarakhand – 248001, India" },
      documents: [
        {
          title: String,
          category: String,
          refNo: String,
          validTill: String,
          fileUrl: String,
        },
      ],
      bankDetails: {
        accountHolderName: { type: String, default: "Chetwode Crest Academy Education Trust" },
        bankName: { type: String, default: "State Bank of India (Sample)" },
        branchName: { type: String, default: "Sahastradhara Road Branch, Dehradun" },
        accountNumber: { type: String, default: "00001234567890" },
        ifscCode: { type: String, default: "SBIN0004500" },
        upiId: { type: String, default: "chetwodecrest.ddn@sbi" },
        accountType: { type: String, default: "Current Account" },
      },
      officialBranding: {
        showDigitalSignAndStamp: { type: Boolean, default: true },
        signatureUrl: { type: String, default: "" },
        stampUrl: { type: String, default: "" },
      },
    },
    { timestamps: true, collection: "schoolinfos" },
  ),
);

export const Quiz = model(
  "Quiz",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      className: { type: String, required: true, trim: true },
      subject: { type: String, required: true, trim: true },
      academicYear: { type: String, default: "2026-27" },
      term: { type: String, default: "Semester 1 / Term 1" },
      weekNumber: { type: Number, default: 1 },
      durationMinutes: { type: Number, default: 15, min: 1 },
      deadline: { type: String, default: "" },
      questions: [
        {
          questionText: { type: String, required: true },
          options: [{ type: String, required: true }],
          correctOptionIndex: { type: Number, required: true, min: 0, max: 3 },
          marks: { type: Number, default: 1, min: 1 },
        },
      ],
      totalMarks: { type: Number, default: 0 },
      isPublished: { type: Boolean, default: false },
      createdBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "quizzes" },
  ),
);

export const QuizAttempt = model(
  "QuizAttempt",
  new Schema(
    {
      quizId: { type: Schema.Types.ObjectId, ref: "Quiz", required: true },
      studentId: { type: Schema.Types.ObjectId, ref: "User", required: true },
      answers: [{ type: Number }],
      score: { type: Number, default: 0 },
      totalMarks: { type: Number, default: 0 },
      percentage: { type: Number, default: 0 },
      grade: { type: String, default: "C" },
      submittedAt: { type: Date, default: Date.now },
    },
    { timestamps: true, collection: "quizattempts" },
  ),
);

export const FinanceEntry = model(
  "FinanceEntry",
  new Schema(
    {
      type: { type: String, enum: ["Income", "Expense"], required: true },
      category: { type: String, required: true, trim: true },
      title: { type: String, required: true, trim: true },
      amount: { type: Number, required: true, min: 0 },
      date: { type: String, required: true },
      month: { type: String, required: true },
      year: { type: Number, required: true },
      paymentMode: { type: String, default: "Bank Transfer" },
      referenceNo: { type: String, default: "" },
      notes: { type: String, default: "" },
      createdBy: { type: Schema.Types.ObjectId },
    },
    { timestamps: true, collection: "financeentries" },
  ),
);

export const SalaryRecord = model(
  "SalaryRecord",
  new Schema(
    {
      staffId: { type: Schema.Types.ObjectId, ref: "User", required: true },
      month: { type: String, required: true },
      year: { type: Number, required: true },
      basicSalary: { type: Number, required: true, min: 0 },
      allowances: { type: Number, default: 0, min: 0 },
      deductions: { type: Number, default: 0, min: 0 },
      netSalary: { type: Number, required: true, min: 0 },
      status: { type: String, enum: ["Pending", "Paid"], default: "Pending" },
      paymentMode: { type: String, default: "Bank Transfer" },
      transactionRef: { type: String, default: "" },
      paidAt: { type: Date, default: null },
      notes: { type: String, default: "" },
    },
    { timestamps: true, collection: "salaryrecords" },
  ),
);

export const PaymentTransaction = model(
  "PaymentTransaction",
  new Schema(
    {
      feeId: { type: Schema.Types.ObjectId, ref: "Fee", required: true },
      student: { type: Schema.Types.ObjectId, ref: "User", required: true },
      paidBy: { type: Schema.Types.ObjectId, required: true },
      paidByRole: { type: String, default: "parent" },
      paidByName: { type: String, default: "" },
      amount: { type: Number, required: true, min: 0 },
      paymentMode: {
        type: String,
        enum: ["UPI", "Cash", "Bank Transfer", "Card", "Cheque", "Online / UPI", "Cash / Desk"],
        default: "UPI",
      },
      transactionRef: { type: String, default: "", trim: true },
      receiptNo: { type: String, required: true, trim: true },
      status: { type: String, enum: ["Completed", "Partial"], default: "Completed" },
      notes: { type: String, default: "" },
      paidAt: { type: Date, default: Date.now },
    },
    { timestamps: true, collection: "paymenttransactions" },
  ),
);

export const TcRequest = model(
  "TcRequest",
  new Schema(
    {
      student: { type: Schema.Types.ObjectId, ref: "User", required: true },
      requestedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
      requestedByName: { type: String, default: "" },
      reason: {
        type: String,
        enum: ["Relocation", "Higher Studies", "Personal", "Other"],
        default: "Relocation",
      },
      preferredLastDate: { type: String, default: "" },
      remarks: { type: String, default: "" },
      feeCleared: { type: Boolean, default: false },
      feeClearedByAccountant: { type: Schema.Types.ObjectId, default: null },
      feeClearedAt: { type: Date, default: null },
      feeWaiverReason: { type: String, default: "" },
      pendingFeeAmount: { type: Number, default: 0 },
      libraryCleared: { type: Boolean, default: false },
      libraryClearedByLibrarian: { type: Schema.Types.ObjectId, default: null },
      libraryClearedAt: { type: Date, default: null },
      unreturnedBooks: { type: Number, default: 0 },
      unpaidLibraryFines: { type: Number, default: 0 },
      inPersonVisitStatus: {
        type: String,
        enum: ["Pending", "Scheduled", "Completed"],
        default: "Pending",
      },
      visitDate: { type: String, default: "" },
      visitNotes: { type: String, default: "" },
      status: {
        type: String,
        enum: ["Requested", "Pending Visit & Clearance", "Approved & Issued", "Rejected"],
        default: "Requested",
      },
      tcRefNo: { type: String, default: "", trim: true },
      adminRemarks: { type: String, default: "" },
      issuedAt: { type: Date, default: null },
      processedBy: { type: Schema.Types.ObjectId, default: null },
    },
    { timestamps: true, collection: "tcrequests" },
  ),
);

export const AcademicEvent = model(
  "AcademicEvent",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      type: {
        type: String,
        enum: ["Term", "Exam", "Board", "Vacation", "Holiday", "Event", "PTM"],
        default: "Event",
      },
      startDate: { type: String, required: true },
      endDate: { type: String, default: "" },
      academicYear: { type: String, default: "2026-27" },
      classes: { type: String, default: "All Classes" },
      description: { type: String, default: "" },
    },
    { timestamps: true, collection: "academicevents" },
  ),
);

export const ScholarshipRule = model(
  "ScholarshipRule",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      minPct: { type: Number, required: true, min: 0, max: 100 },
      maxPct: { type: Number, required: true, min: 0, max: 100 },
      waiverPercent: { type: Number, required: true, min: 0, max: 100 },
      description: { type: String, default: "" },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true, collection: "scholarshiprules" },
  ),
);

export const TopperEntry = model(
  "TopperEntry",
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      photoUrl: { type: String, default: "" },
      year: { type: String, default: "2025-26" },
      category: {
        type: String,
        enum: [
          "Board Topper Class 10",
          "Board Topper Class 12",
          "School Academic Topper",
          "IIT-JEE",
          "NEET",
          "Olympiad",
          "Scholarship Achiever",
        ],
        default: "School Academic Topper",
      },
      className: { type: String, default: "10" },
      percentage: { type: Number, default: 0 },
      rank: { type: String, default: "" },
      achievementNote: { type: String, default: "" },
      isFeatured: { type: Boolean, default: false },
    },
    { timestamps: true, collection: "topperentries" },
  ),
);

export const SyllabusResource = model(
  "SyllabusResource",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      courseCode: { type: String, default: "", trim: true },
      className: { type: String, required: true, trim: true },
      wing: { type: String, default: "", trim: true },
      academicYear: { type: String, default: "2026-27", trim: true },
      subject: { type: String, required: true, trim: true },
      boardReference: {
        type: String,
        enum: ["CBSE", "ICSE", "Cambridge / IGCSE", "Combined Best Topics"],
        default: "Combined Best Topics",
      },
      type: {
        type: String,
        enum: ["Full Syllabus", "Top Revision PDF", "Formula Sheet", "Sample Paper"],
        default: "Full Syllabus",
      },
      weeklyPeriods: {
        lecture: { type: Number, default: 4 },
        tutorial: { type: Number, default: 1 },
        practical: { type: Number, default: 1 },
      },
      prerequisites: { type: String, default: "" },
      objectives: [{ type: String, trim: true }],
      outcomes: [
        {
          code: { type: String, trim: true },
          statement: { type: String, trim: true },
        },
      ],
      units: [
        {
          unitNo: { type: Number, required: true },
          title: { type: String, required: true, trim: true },
          subtopics: [{ type: String, trim: true }],
          term: { type: String, enum: ["Term 1", "Term 2", "Full Year"], default: "Term 1" },
          weightage: { type: Number, default: 20, min: 0, max: 100 },
        },
      ],
      coMapping: [{ type: Schema.Types.Mixed }],
      labEnvironment: { type: String, default: "" },
      textbooks: [{ type: String, trim: true }],
      references: [{ type: String, trim: true }],
      description: { type: String, default: "" },
      topicsCovered: [{ type: String, trim: true }],
      fileUrl: { type: String, default: "" },
      uploadedBy: { type: Schema.Types.ObjectId, default: null },
      uploadedByName: { type: String, default: "Academic Council" },
    },
    { timestamps: true, collection: "syllabusresources" },
  ),
);

export const VirtualClass = model(
  "VirtualClass",
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      className: { type: String, required: true, trim: true },
      section: { type: String, default: "" },
      subject: { type: String, required: true, trim: true },
      teacherId: { type: Schema.Types.ObjectId, ref: "User", required: true },
      teacherName: { type: String, default: "" },
      date: { type: String, required: true },
      startTime: { type: String, required: true },
      endTime: { type: String, required: true },
      platform: {
        type: String,
        enum: ["Google Meet", "Zoom", "Jitsi Meet", "Other"],
        default: "Google Meet",
      },
      meetingUrl: { type: String, required: true, trim: true },
      status: {
        type: String,
        enum: ["Scheduled", "Live Now", "Completed", "Cancelled"],
        default: "Scheduled",
      },
    },
    { timestamps: true, collection: "virtualclasses" },
  ),
);

export const BackdateRequest = model(
  "BackdateRequest",
  new Schema(
    {
      teacherId: { type: Schema.Types.ObjectId, ref: "User", required: true },
      teacherName: { type: String, default: "" },
      className: { type: String, required: true, trim: true },
      date: { type: String, required: true, trim: true },
      reason: { type: String, required: true, trim: true },
      status: {
        type: String,
        enum: ["pending", "approved", "rejected", "used"],
        default: "pending",
      },
      reviewedBy: { type: Schema.Types.ObjectId, default: null },
      reviewedAt: { type: Date, default: null },
      reviewNote: { type: String, default: "" },
    },
    { timestamps: true, collection: "backdaterequests" },
  ),
);

BookIssue.schema.index({ studentId: 1, status: 1 });
BackdateRequest.schema.index({ teacherId: 1, className: 1, date: 1, status: 1 });
BackdateRequest.schema.index({ status: 1, createdAt: -1 });
LibraryBook.schema.index({ isDeleted: 1, title: 1 });
BusRoute.schema.index({ isDeleted: 1, routeNumber: 1 });
Achievement.schema.index({ category: 1, year: -1 });
Quiz.schema.index({ className: 1, isPublished: 1 });
QuizAttempt.schema.index({ quizId: 1, studentId: 1 }, { unique: true });
SalaryRecord.schema.index({ staffId: 1, month: 1, year: 1 }, { unique: true });
FinanceEntry.schema.index({ type: 1, date: -1 });
PaymentTransaction.schema.index({ feeId: 1, createdAt: -1 });
PaymentTransaction.schema.index({ student: 1, createdAt: -1 });
TcRequest.schema.index({ student: 1, status: 1 });
AcademicEvent.schema.index({ academicYear: 1, startDate: 1 });
TopperEntry.schema.index({ year: -1, category: 1 });
SyllabusResource.schema.index({ className: 1, subject: 1, boardReference: 1 });
VirtualClass.schema.index({ className: 1, date: 1 });
