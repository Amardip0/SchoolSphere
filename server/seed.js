import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/schoolsphere";
const client = new MongoClient(uri);
const dbName = "schoolsphere";
const demoPassword = "SchoolSphere@123";
const isFresh = process.argv.includes("--fresh");

const classes = ["6", "7", "8", "9", "10"];
const sections = ["A", "B"];
const subjects = ["Mathematics", "English", "Science", "Social Studies", "Computer Science", "Gujarati"];
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const bloodGroups = ["A+", "B+", "O+", "AB+", "O-", "A-", "B-"];
const localities = [
  "12, Satellite Road, Ahmedabad",
  "45, Navrangpura, Ahmedabad",
  "8, Prahlad Nagar, Ahmedabad",
  "23, Maninagar East, Ahmedabad",
  "61, Bopal Lake Road, Ahmedabad",
  "19, Vastrapur Circle, Ahmedabad",
  "77, SG Highway Enclave, Ahmedabad",
  "34, Memnagar Cross Road, Ahmedabad",
];

const teacherSpecs = [
  ["Priya Nair", "Mathematics", "Science"],
  ["Rajesh Kulkarni", "Science", "Mathematics"],
  ["Sneha Joshi", "English", "Social Studies"],
  ["Vikramaditya Rao", "Social Studies", "English"],
  ["Neha Deshmukh", "Computer Science", "Mathematics"],
  ["Amitabh Trivedi", "Gujarati", "English"],
  ["Kavita Iyer", "Mathematics", "Computer Science"],
  ["Suresh Menon", "Science", "Computer Science"],
  ["Anjali Bhat", "English", "Gujarati"],
];

const firstNames = [
  "Aarav", "Diya", "Rohan", "Ananya", "Vivaan", "Ishita", "Kabir", "Meera", "Arjun", "Saanvi",
  "Aditya", "Kavya", "Reyansh", "Myra", "Vihaan", "Aadhya", "Krishna", "Pari", "Ishaan", "Riya",
  "Shaurya", "Tara", "Dhruv", "Nisha", "Atharv", "Pooja", "Pranav", "Shruti", "Siddharth", "Kriti",
  "Rudra", "Tanvi", "Harsh", "Aditi", "Yash", "Snehal", "Dev", "Mansi", "Om", "Komal",
  "Karan", "Bhavna", "Nikhil", "Roshni", "Varun", "Janhavi", "Tushar", "Esha", "Manav", "Heena",
];
const lastNames = [
  "Patel", "Sharma", "Desai", "Verma", "Nair", "Mehta", "Shah", "Joshi", "Kulkarni", "Reddy",
  "Gupta", "Singh", "Iyer", "Chauhan", "Trivedi", "Solanki", "Parekh", "Bhatt", "Kapoor", "Malhotra",
];
const parentMale = ["Ramesh", "Mahesh", "Suresh", "Dinesh", "Hitesh", "Rajeev", "Prakash", "Sanjay", "Manoj", "Deepak"];
const parentFemale = ["Sunita", "Rekha", "Geeta", "Seema", "Nita", "Kiran", "Anita", "Poonam", "Shobha", "Usha"];

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");

async function seed() {
  await client.connect();
  const db = client.db(dbName);
  console.log(`Connected to MongoDB database: ${db.databaseName}`);

  const collectionNames = [
    "admins",
    "users",
    "attendances",
    "marks",
    "notes",
    "timetables",
    "examschedules",
    "admissions",
    "fees",
    "announcements",
    "letterrecords",
    "busroutes",
    "librarybooks",
    "bookissues",
    "ptms",
    "grievances",
    "chatmessages",
    "activities",
    "notifications",
    "notificationlogs",
    "promotionhistories",
  ];

  if (isFresh) {
    console.log("Running --fresh reset on schoolsphere collections...");
    for (const name of collectionNames) {
      await db.collection(name).deleteMany({});
    }
  } else {
    for (const name of ["admins", "users"]) {
      const count = await db.collection(name).countDocuments();
      if (count > 0) {
        throw new Error(
          `Collection "${name}" already has ${count} documents. Run with "--fresh" to replace dummy data cleanly: node seed.js --fresh`,
        );
      }
    }
  }

  const now = new Date();
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const admin = {
    _id: new ObjectId(),
    name: "Dr. Meera Patel",
    email: "principal@sunriseacademy.edu.in",
    password: passwordHash,
    lastLoginAt: null,
    isActive: true,
  };
  const admins = [admin];

  const teachers = teacherSpecs.map(([name, mainSub, secSub], i) => {
    const primaryClass = classes[i % classes.length];
    const secondaryClass = classes[(i + 2) % classes.length];
    return {
      _id: new ObjectId(),
      name,
      email: `${slug(name)}@sunriseacademy.edu.in`,
      password: passwordHash,
      role: "teacher",
      phone: `98250${String(10101 + i).padStart(5, "0")}`,
      className: primaryClass,
      section: sections[i % sections.length],
      bloodGroup: bloodGroups[i % bloodGroups.length],
      address: localities[i % localities.length],
      cardCode: `SA-26-STF-${String(i + 1).padStart(3, "0")}`,
      academicYear: "2026-27",
      status: "active",
      subjects: [mainSub, secSub],
      assignedClasses: [
        { className: primaryClass, subject: mainSub, isClassTeacher: true },
        { className: secondaryClass, subject: secSub, isClassTeacher: false },
      ],
      emailVerified: true,
      isDeleted: false,
    };
  });

  const busroutes = [
    {
      _id: new ObjectId(),
      routeNumber: "Route 1 - City Center",
      busNumber: "GJ-01-S-1042",
      driverName: "Maheshbhai Solanki",
      driverPhone: "+91 98251 44001",
      attendantName: "Geetaben Parmar",
      stops: [
        { stopName: "Income Tax Circle", pickupTime: "07:20 AM", dropTime: "02:35 PM" },
        { stopName: "Navrangpura Bus Stop", pickupTime: "07:32 AM", dropTime: "02:25 PM" },
        { stopName: "Law Garden Gate", pickupTime: "07:45 AM", dropTime: "02:12 PM" },
        { stopName: "Sunrise Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1200,
      status: "active",
      isDeleted: false,
    },
    {
      _id: new ObjectId(),
      routeNumber: "Route 2 - Station Road",
      busNumber: "GJ-01-S-2088",
      driverName: "Kishorbhai Gohil",
      driverPhone: "+91 98251 44002",
      attendantName: "Rameshbhai Chauhan",
      stops: [
        { stopName: "Railway Station East", pickupTime: "07:15 AM", dropTime: "02:40 PM" },
        { stopName: "Kalupur Circle", pickupTime: "07:28 AM", dropTime: "02:28 PM" },
        { stopName: "Maninagar Cross Road", pickupTime: "07:42 AM", dropTime: "02:14 PM" },
        { stopName: "Sunrise Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1350,
      status: "active",
      isDeleted: false,
    },
    {
      _id: new ObjectId(),
      routeNumber: "Route 3 - University Area",
      busNumber: "GJ-01-S-3156",
      driverName: "Bharatsinh Jadeja",
      driverPhone: "+91 98251 44003",
      attendantName: "Kavitaben Patel",
      stops: [
        { stopName: "University Gate 1", pickupTime: "07:25 AM", dropTime: "02:30 PM" },
        { stopName: "Vastrapur Lake", pickupTime: "07:38 AM", dropTime: "02:18 PM" },
        { stopName: "Drive-In Cinema", pickupTime: "07:48 AM", dropTime: "02:08 PM" },
        { stopName: "Sunrise Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1150,
      status: "active",
      isDeleted: false,
    },
    {
      _id: new ObjectId(),
      routeNumber: "Route 4 - Highway Enclave",
      busNumber: "GJ-01-S-4210",
      driverName: "Nareshbhai Rathod",
      driverPhone: "+91 98251 44004",
      attendantName: "Sunilbhai Makwana",
      stops: [
        { stopName: "Bopal Circle", pickupTime: "07:10 AM", dropTime: "02:45 PM" },
        { stopName: "Prahlad Nagar Garden", pickupTime: "07:26 AM", dropTime: "02:30 PM" },
        { stopName: "SG Highway Junction", pickupTime: "07:40 AM", dropTime: "02:15 PM" },
        { stopName: "Sunrise Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1500,
      status: "active",
      isDeleted: false,
    },
  ];

  const rollCounters = {};
  const students = Array.from({ length: 50 }, (_, i) => {
    const first = firstNames[i % firstNames.length];
    const last = lastNames[i % lastNames.length];
    const name = `${first} ${last}`;
    const cls = classes[i % classes.length];
    const sec = sections[Math.floor(i / classes.length) % sections.length];
    const key = `${cls}${sec}`;
    rollCounters[key] = (rollCounters[key] || 0) + 1;
    const rollSeq = String(rollCounters[key]).padStart(2, "0");
    const route = i < 20 ? busroutes[i % busroutes.length] : null;
    const stop = route ? route.stops[i % 3].stopName : "";
    return {
      _id: new ObjectId(),
      name,
      email: `${slug(first)}.${slug(last)}${rollSeq}@sunriseacademy.edu.in`,
      password: passwordHash,
      role: "student",
      phone: `98765${String(20100 + i).padStart(5, "0")}`,
      className: cls,
      section: sec,
      rollNo: `${cls}${sec}-${rollSeq}`,
      admissionNo: `SA-2026-${String(i + 1).padStart(4, "0")}`,
      bloodGroup: bloodGroups[i % bloodGroups.length],
      address: localities[i % localities.length],
      cardCode: `SA-26-${cls}${sec}-${rollSeq}`,
      academicYear: "2026-27",
      status: "active",
      busRouteId: route ? route._id : null,
      busStop: stop,
      admitCardOverride: i === 2,
      emailVerified: true,
      isDeleted: false,
    };
  });

  const parents = students.map((student, i) => {
    const surname = student.name.split(" ").slice(-1)[0];
    const pFirst = i % 2 === 0 ? parentMale[i % parentMale.length] : parentFemale[i % parentFemale.length];
    const name = `${pFirst} ${surname}`;
    return {
      _id: new ObjectId(),
      name,
      email: `parent.${slug(student.name)}${String(i + 1).padStart(2, "0")}@sunriseacademy.edu.in`,
      password: passwordHash,
      role: "parent",
      phone: `98980${String(30100 + i).padStart(5, "0")}`,
      bloodGroup: bloodGroups[(i + 2) % bloodGroups.length],
      address: student.address,
      cardCode: `SA-26-PAR-${String(i + 1).padStart(3, "0")}`,
      academicYear: "2026-27",
      status: "active",
      parentOf: [student._id],
      emailVerified: true,
      isDeleted: false,
    };
  });

  const users = [...teachers, ...students, ...parents];

  const today = new Date().toISOString().slice(0, 10);
  const attendances = students.map((student, i) => ({
    _id: new ObjectId(),
    student: student._id,
    date: today,
    status: i % 10 === 3 ? "absent" : i % 12 === 5 ? "late" : "present",
    className: student.className,
    markedBy: teachers[i % teachers.length]._id,
    note: i % 10 === 3 ? "Parent informed via phone" : "",
  }));

  const marks = students.map((student, i) => ({
    _id: new ObjectId(),
    student: student._id,
    subject: subjects[i % subjects.length],
    exam: ["Unit Test 1", "Mid Term", "Final Exam"][i % 3],
    score: 58 + (i % 41),
    maxScore: 100,
    published: true,
    enteredBy: teachers[i % teachers.length]._id,
  }));

  const notes = Array.from({ length: 25 }, (_, i) => ({
    _id: new ObjectId(),
    title: `${subjects[i % subjects.length]} — Chapter ${(i % 8) + 1} Study Notes`,
    body: `Complete revision notes, key formulas, and practice questions for Class ${classes[i % classes.length]} ${subjects[i % subjects.length]}.`,
    className: classes[i % classes.length],
    subject: subjects[i % subjects.length],
    fileUrl: "",
    createdBy: teachers[i % teachers.length]._id,
  }));

  const slots = [
    ["09:00", "09:50"],
    ["10:00", "10:50"],
    ["11:00", "11:50"],
    ["12:00", "12:50"],
    ["14:00", "14:50"],
  ];
  const timetables = [];
  for (let d = 0; d < days.length; d++) {
    for (let s = 0; s < slots.length; s++) {
      for (let c = 0; c < classes.length; c++) {
        const teacherIdx = (c + s + d) % teachers.length;
        const subjectIdx = (c + s * 2 + d) % subjects.length;
        timetables.push({
          _id: new ObjectId(),
          className: classes[c],
          day: days[d],
          startTime: slots[s][0],
          endTime: slots[s][1],
          subject: subjects[subjectIdx],
          room: `Room ${101 + c}`,
          teacher: teachers[teacherIdx]._id,
        });
      }
    }
  }

  const examschedules = [];
  for (let c = 0; c < classes.length; c++) {
    for (let sub = 0; sub < 5; sub++) {
      const dateObj = new Date("2026-10-12");
      dateObj.setDate(dateObj.getDate() + sub * 2);
      examschedules.push({
        _id: new ObjectId(),
        examName: "Mid Term 2026",
        className: classes[c],
        academicYear: "2026-27",
        subject: subjects[sub],
        date: dateObj.toISOString().slice(0, 10),
        startTime: "09:30",
        endTime: "12:30",
        room: `Hall ${String.fromCharCode(65 + c)}`,
        seatPrefix: `C${classes[c]}`,
        createdBy: admin._id,
      });
    }
  }

  const admissions = [
    ["Aarush Mehta", "Nitin Mehta", "nitin.mehta@example.com", "9824011001", "JKG", "new"],
    ["Siya Patel", "Kunal Patel", "kunal.patel@example.com", "9824011002", "SKG", "contacted"],
    ["Riaan Sharma", "Amit Sharma", "amit.sharma@example.com", "9824011003", "1", "documents"],
    ["Navya Desai", "Chirag Desai", "chirag.desai@example.com", "9824011004", "3", "accepted"],
    ["Kian Verma", "Sandeep Verma", "sandeep.verma@example.com", "9824011005", "5", "new"],
    ["Aisha Khan", "Imran Khan", "imran.khan@example.com", "9824011006", "6", "contacted"],
    ["Devansh Joshi", "Vivek Joshi", "vivek.joshi@example.com", "9824011007", "7", "accepted"],
    ["Anvi Nair", "Raghav Nair", "raghav.nair@example.com", "9824011008", "8", "documents"],
    ["Zoya Shaikh", "Farhan Shaikh", "farhan.shaikh@example.com", "9824011009", "9", "new"],
    ["Moksh Shah", "Parag Shah", "parag.shah@example.com", "9824011010", "10", "rejected"],
    ["Prisha Kulkarni", "Anand Kulkarni", "anand.kulkarni@example.com", "9824011011", "4", "new"],
    ["Kabir Bhatt", "Siddharth Bhatt", "siddharth.bhatt@example.com", "9824011012", "2", "accepted"],
  ].map(([studentName, parentName, email, phone, applyingClass, status]) => ({
    _id: new ObjectId(),
    studentName,
    parentName,
    email,
    phone,
    applyingClass,
    status,
    notes: "Follow-up scheduled with admissions office.",
  }));

  const fees = students.map((student, i) => {
    const status = ["paid", "paid", "due", "partial", "overdue"][i % 5];
    return {
      _id: new ObjectId(),
      student: student._id,
      title: ["Term 1 Tuition Fee", "Annual Lab & Library Fee", "Transport Fee (Q1)"][i % 3],
      amount: [8500, 3200, 3600][i % 3],
      dueDate: new Date(Date.now() + (i % 2 === 0 ? 14 : -5) * 86400000).toISOString().slice(0, 10),
      status,
      receiptNo: status === "paid" ? `SA-RCP-26-${String(i + 1).padStart(4, "0")}` : "",
      recordedBy: admin._id,
      isDeleted: false,
    };
  });

  const announcements = [
    ["SA/2026-27/N-001", "Annual Sports Day 2026 — Registration Open", "Event", "All Classes", true, true],
    ["SA/2026-27/N-002", "Mid-Term Exam Schedule Released (Classes 6–10)", "Exam", "All Classes", true, true],
    ["SA/2026-27/N-003", "Parent–Teacher Meeting Invitation — Term 1", "Academic", "All Classes", true, false],
    ["SA/2026-27/N-004", "Winter Vacation Notice (24 Dec – 1 Jan)", "Holiday", "All Classes", true, false],
    ["SA/2026-27/N-005", "Fee Payment Reminder — Quarter 2 Dues", "Fee Notice", "All Classes", true, false],
    ["SA/2026-27/N-006", "Inter-School Science & Robotics Exhibition", "Event", "9", true, false],
    ["SA/2026-27/N-007", "Updated Morning Bus Route Timings", "General", "All Classes", true, false],
    ["SA/2026-27/N-008", "Admissions Open for Academic Year 2027–28", "Admission", "All Classes", true, false],
  ].map(([refNo, title, category, className, isPublic, pinned]) => ({
    _id: new ObjectId(),
    refNo,
    title,
    summary: `${title}. Please review details inside the official circular.`,
    message: `Dear Students and Parents,\n\n${title}. All concerned are requested to take note and follow the schedule shared by the school office.\n\nFor assistance, contact the Sunrise Academy administrative desk at admissions@amardip.me.\n\nWarm regards,\nDr. Meera Patel\nPrincipal, Sunrise Academy`,
    category,
    academicYear: "2026-27",
    className,
    audience: "all",
    isPublic,
    pinned,
    published: true,
    publishedAt: now,
    attachmentUrl: "",
    attachmentName: "",
    createdBy: admin._id,
    isDeleted: false,
  }));

  const librarybooks = [
    ["NCERT Mathematics Class 10", "NCERT", "978-8174506344", "Mathematics", 12],
    ["NCERT Science Class 10", "NCERT", "978-8174506368", "Science", 10],
    ["Concepts of Physics Vol. 1", "H.C. Verma", "978-8177091878", "Science", 6],
    ["Wren & Martin English Grammar", "P.C. Wren", "978-9352530144", "English", 8],
    ["Computer Science with Python", "Sumita Arora", "978-8177002225", "Computer", 7],
    ["India's Ancient Past", "R.S. Sharma", "978-0195687859", "History", 5],
    ["The Discovery of India", "Jawaharlal Nehru", "978-0143031031", "History", 4],
    ["Wings of Fire", "A.P.J. Abdul Kalam", "978-8173711466", "Biography", 9],
    ["Malgudi Days", "R.K. Narayan", "978-8185986173", "Literature", 10],
    ["The Story of My Experiments with Truth", "M.K. Gandhi", "978-8172290085", "Biography", 6],
    ["RS Aggarwal Quantitative Aptitude", "R.S. Aggarwal", "978-9352534029", "Mathematics", 5],
    ["Oxford Illustrated Atlas", "Oxford Press", "978-0198090960", "Reference", 4],
    ["Brief History of Time", "Stephen Hawking", "978-0553380163", "Science", 4],
    ["Panchatantra Stories", "Vishnu Sharma", "978-8172345174", "Storybook", 12],
    ["Harry Potter and the Philosopher's Stone", "J.K. Rowling", "978-1408855652", "Fiction", 6],
    ["Elementary Gujarati Grammar", "G.J. Patel", "978-9380001122", "Language", 8],
  ].map(([title, author, isbn, category, totalCopies]) => ({
    _id: new ObjectId(),
    title,
    author,
    isbn,
    category,
    totalCopies,
    availableCopies: Math.max(1, totalCopies - 1),
    isDeleted: false,
  }));

  const bookissues = Array.from({ length: 10 }, (_, i) => {
    const overdue = i === 0 || i === 1;
    const returned = i >= 7;
    const issueDate = new Date(Date.now() - (overdue ? 24 : 5) * 86400000).toISOString().slice(0, 10);
    const dueDate = new Date(Date.now() + (overdue ? -10 : 9) * 86400000).toISOString().slice(0, 10);
    return {
      _id: new ObjectId(),
      bookId: librarybooks[i]._id,
      studentId: students[i]._id,
      issueDate,
      dueDate,
      returnDate: returned ? today : null,
      status: returned ? "returned" : overdue ? "overdue" : "issued",
      lateFine: overdue ? 50 : 0,
      issuedBy: admin._id,
    };
  });

  const ptms = [
    { _id: new ObjectId(), title: "Term 1 PTM — Class 6 & 7", className: "6", date: "2026-10-25", startTime: "09:30", endTime: "12:30", roomOrLink: "School Auditorium", agenda: "Discuss Mid-Term performance, attendance, and lab work.", createdBy: admin._id },
    { _id: new ObjectId(), title: "Term 1 PTM — Class 8", className: "8", date: "2026-10-26", startTime: "10:00", endTime: "13:00", roomOrLink: "Room 103", agenda: "Subject-wise mentor interaction and Olympiad prep.", createdBy: teachers[2]._id },
    { _id: new ObjectId(), title: "Board Readiness PTM — Class 10", className: "10", date: "2026-10-28", startTime: "09:00", endTime: "13:00", roomOrLink: "Conference Hall", agenda: "Board exam roadmap, mock test schedule, and doubt clearing.", createdBy: admin._id },
    { _id: new ObjectId(), title: "All-School Open House", className: "All Classes", date: "2026-11-05", startTime: "10:00", endTime: "12:00", roomOrLink: "Main Campus Lawn", agenda: "Annual Sports Day briefing and parent feedback session.", createdBy: admin._id },
  ];

  const grievances = [
    { _id: new ObjectId(), submittedBy: parents[0]._id, submitterName: parents[0].name, submitterRole: "parent", category: "Transport", subject: "Bus pickup 10 minutes late at Income Tax Circle", description: "Route 1 bus arrived slightly delayed twice this week.", status: "In Progress", remarks: "Driver advised to depart 10 minutes early.", handledBy: admin._id },
    { _id: new ObjectId(), submittedBy: parents[1]._id, submitterName: parents[1].name, submitterRole: "parent", category: "Academic", subject: "Request extra Maths revision sheet", description: "Students would benefit from extra geometry practice before Mid Term.", status: "Resolved", remarks: "Worksheet uploaded under Notes & Resources.", handledBy: teachers[0]._id },
    { _id: new ObjectId(), submittedBy: students[2]._id, submitterName: students[2].name, submitterRole: "student", category: "Facility", subject: "Projector bulb dim in Room 103", description: "Back row students cannot clearly read slides during Science class.", status: "Open", remarks: "", handledBy: null },
    { _id: new ObjectId(), submittedBy: parents[4]._id, submitterName: parents[4].name, submitterRole: "parent", category: "Fee", subject: "Fee receipt download confirmation", description: "Paid Q1 fee online; kindly update status to Paid.", status: "Resolved", remarks: "Receipt SA-RCP-26-0005 issued.", handledBy: admin._id },
    { _id: new ObjectId(), submittedBy: parents[5]._id, submitterName: parents[5].name, submitterRole: "parent", category: "Other", subject: "Suggestion for chess club timing", description: "Could chess club meet on Saturdays instead of Wednesdays?", status: "Open", remarks: "", handledBy: null },
  ];

  const letterrecords = [
    { _id: new ObjectId(), refNo: "SA/2026-27/001", date: today, type: "Official Circular", recipient: "All Teaching & Non-Teaching Staff", subject: "Mid-Term Exam Duty Roster 2026", body: "All faculty members are requested to review their invigilation duties for Mid Term 2026 and report 20 minutes prior to the examination bell.", signatoryName: "Dr. Meera Patel", signatoryTitle: "Principal, Sunrise Academy", academicYear: "2026-27", createdBy: admin._id },
    { _id: new ObjectId(), refNo: "SA/2026-27/002", date: today, type: "General Notice", recipient: "All Students & Parents", subject: "Annual Sports Day Celebration", body: "Sunrise Academy is pleased to announce Annual Sports Day 2026. Students wishing to participate in track and field events may register with their PE teacher.", signatoryName: "Dr. Meera Patel", signatoryTitle: "Principal, Sunrise Academy", academicYear: "2026-27", createdBy: admin._id },
  ];

  const chatmessages = [
    { _id: new ObjectId(), room: "campus-general", sender: admin._id, senderName: admin.name, message: "Welcome to Sunrise Academy AY 2026–27! Mid-Term schedules are now live." },
    { _id: new ObjectId(), room: "campus-general", sender: teachers[0]._id, senderName: teachers[0].name, message: "Maths revision worksheets have been uploaded under Notes & Resources." },
    { _id: new ObjectId(), room: "teachers-room", sender: teachers[1]._id, senderName: teachers[1].name, message: "Science lab practical batches for Class 10 are finalized." },
  ];

  const activities = [
    { _id: new ObjectId(), actor: admin._id, actorName: admin.name, scope: "admin", action: "seeded", entity: "System", details: "Initial realistic Sunrise Academy AY 2026-27 data loaded", ip: "127.0.0.1" },
  ];

  const notifications = students.slice(0, 10).map(student => ({
    _id: new ObjectId(),
    user: student._id,
    title: "Welcome to Sunrise Academy",
    message: `Hello ${student.name}, your AY 2026–27 portal (Class ${student.className}-${student.section}, Roll ${student.rollNo}) is ready.`,
    read: false,
  }));

  const collections = {
    admins,
    users,
    busroutes,
    attendances,
    marks,
    notes,
    timetables,
    examschedules,
    admissions,
    fees,
    announcements,
    letterrecords,
    librarybooks,
    bookissues,
    ptms,
    grievances,
    chatmessages,
    activities,
    notifications,
  };

  for (const [name, records] of Object.entries(collections)) {
    if (!records.length) continue;
    await db.collection(name).insertMany(records.map(r => ({ ...r, createdAt: now, updatedAt: now })));
    console.log(`${name}: ${records.length} records inserted`);
  }

  console.log(`\nSeed completed in database "${dbName}".`);
  console.log(`Password for all accounts: ${demoPassword}`);
  console.log(`Admin login:   ${admin.email}`);
  console.log(`Teacher login: ${teachers[0].email}`);
  console.log(`Student login: ${students[0].email}`);
  console.log(`Parent login:  ${parents[0].email}`);
}

try {
  await seed();
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
