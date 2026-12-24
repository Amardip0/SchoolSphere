import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/schoolsphere";
const client = new MongoClient(uri);
const dbName = "schoolsphere";
const demoPassword = "SchoolSphere@123";

const classes = ["6", "7", "8", "9", "10"];
const sections = ["A", "B"];
const subjects = [
  "Mathematics",
  "English",
  "Science",
  "Social Studies",
  "Computer Science",
  "Gujarati",
];
const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

async function seed() {
  await client.connect();
  const db = client.db(dbName);
  console.log(`Connected to MongoDB database: ${db.databaseName}`);
  const now = new Date();
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const admins = [
    {
      _id: new ObjectId(),
      name: "Demo Admin",
      email: "admin@schoolsphere.demo",
      password: passwordHash,
      lastLoginAt: null,
      isActive: true,
    },
  ];
  const admin = admins[0];

  const teachers = Array.from({ length: 9 }, (_, i) => ({
    _id: new ObjectId(),
    name: `Teacher ${i + 1}`,
    email: `teacher${i + 1}@schoolsphere.demo`,
    password: passwordHash,
    role: "teacher",
    phone: `910000${String(i + 1).padStart(4, "0")}`,
    className: classes[i % classes.length],
    section: sections[i % sections.length],
    emailVerified: true,
  }));

  const students = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    name: `Student ${i + 1}`,
    email: `student${i + 1}@schoolsphere.demo`,
    password: passwordHash,
    role: "student",
    phone: `920000${String(i + 1).padStart(4, "0")}`,
    className: classes[i % classes.length],
    section: sections[i % sections.length],
    admissionNo: `SS-2026-${String(i + 1).padStart(4, "0")}`,
    emailVerified: true,
  }));

  const parents = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    name: `Parent ${i + 1}`,
    email: `parent${i + 1}@schoolsphere.demo`,
    password: passwordHash,
    role: "parent",
    phone: `930000${String(i + 1).padStart(4, "0")}`,
    parentOf: [students[i]._id],
    emailVerified: true,
  }));

  const users = [...teachers, ...students, ...parents];

  const attendances = students.map((student, i) => ({
    _id: new ObjectId(),
    student: student._id,
    date: new Date(Date.now() - (i % 30) * 86400000).toISOString().slice(0, 10),
    status: ["present", "absent", "late", "leave"][i % 4],
    className: student.className,
    markedBy: teachers[i % teachers.length]._id,
    note: "",
  }));

  const marks = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    student: students[i]._id,
    subject: subjects[i % subjects.length],
    exam: ["Unit Test 1", "Mid Term", "Final Exam"][i % 3],
    score: 50 + (i % 51),
    maxScore: 100,
    published: true,
    enteredBy: teachers[i % teachers.length]._id,
  }));

  const notes = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    title: `${subjects[i % subjects.length]} Chapter ${(i % 10) + 1}`,
    body: `Demo study notes for ${subjects[i % subjects.length]}.`,
    className: classes[i % classes.length],
    subject: subjects[i % subjects.length],
    fileUrl: "",
    createdBy: teachers[i % teachers.length]._id,
  }));

  const timetables = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    className: classes[i % classes.length],
    day: days[i % days.length],
    startTime: ["09:00", "10:00", "11:00", "12:00", "14:00"][i % 5],
    endTime: ["09:50", "10:50", "11:50", "12:50", "14:50"][i % 5],
    subject: subjects[i % subjects.length],
    room: `Room ${101 + (i % 10)}`,
    teacher: teachers[i % teachers.length]._id,
  }));

  const admissions = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    studentName: `Applicant ${i + 1}`,
    parentName: `Applicant Parent ${i + 1}`,
    email: `applicant${i + 1}@example.com`,
    phone: `940000${String(i + 1).padStart(4, "0")}`,
    applyingClass: classes[i % classes.length],
    status: ["new", "contacted", "documents", "accepted", "rejected"][i % 5],
    notes: "Demo admission record",
  }));

  const fees = students.map((student, i) => ({
    _id: new ObjectId(),
    student: student._id,
    title: ["Tuition Fee", "Transport Fee", "Exam Fee"][i % 3],
    amount: 3000 + (i % 8) * 500,
    dueDate: new Date(Date.now() + (i + 1) * 86400000).toISOString().slice(0, 10),
    status: ["due", "paid", "partial"][i % 3],
    receiptNo: i % 3 === 1 ? `SS-RCP-${i + 1}` : "",
    recordedBy: admin._id,
  }));

  const announcements = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    title: `School Announcement ${i + 1}`,
    message: `Demo announcement ${i + 1}.`,
    audience: ["all", "student", "teacher", "parent"][i % 4],
    createdBy: admin._id,
  }));

  const chatmessages = Array.from({ length: 50 }, (_, i) => {
    const sender = users[i % users.length];
    const room = ["campus-general", "teachers-room", `class-${classes[i % classes.length]}`][i % 3];
    return {
      _id: new ObjectId(),
      room,
      sender: sender._id,
      senderName: sender.name,
      message: `Demo message ${i + 1}`,
    };
  });

  const activities = Array.from({ length: 50 }, (_, i) => {
    const actor = users[i % users.length];
    return {
      _id: new ObjectId(),
      actor: actor._id,
      actorName: actor.name,
      scope: actor.role,
      action: ["created", "updated", "viewed", "published", "marked"][i % 5],
      entity: ["Attendance", "Mark", "Note", "Fee", "Announcement"][i % 5],
      details: `Demo activity ${i + 1}`,
      ip: "127.0.0.1",
    };
  });

  const notifications = Array.from({ length: 50 }, (_, i) => ({
    _id: new ObjectId(),
    user: users[i % users.length]._id,
    title: ["Welcome", "Attendance Updated", "New Notes", "Fee Reminder"][i % 4],
    message: `Demo notification ${i + 1}`,
    read: i % 2 === 0,
  }));

  const collections = {
    admins,
    users,
    attendances,
    marks,
    notes,
    timetables,
    admissions,
    fees,
    announcements,
    chatmessages,
    activities,
    notifications,
  };

  for (const [name, records] of Object.entries(collections)) {
    const count = await db.collection(name).countDocuments();
    if (count > 0) {
      throw new Error(
        `Collection "${name}" already has ${count} documents. Seed stopped to avoid overwriting data.`,
      );
    }
  }

  for (const [name, records] of Object.entries(collections)) {
    await db.collection(name).insertMany(
      records.map(record => ({ ...record, createdAt: now, updatedAt: now })),
    );
    console.log(`${name}: ${records.length} records inserted`);
  }

  console.log(`Seed completed in database "${dbName}".`);
  console.log(`Demo password for all seeded accounts: ${demoPassword}`);
  console.log(
    "Total records:",
    Object.values(collections).reduce((sum, records) => sum + records.length, 0),
  );
}

try {
  await seed();
} catch (error) {
  console.error("Seed failed:", error);
  process.exitCode = 1;
} finally {
  await client.close();
}
