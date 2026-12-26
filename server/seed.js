import "dotenv/config";
import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/schoolsphere";
const client = new MongoClient(uri);
const dbName = "schoolsphere";
const demoPassword = "SchoolSphere@123";
const isFresh = process.argv.includes("--fresh");

const ALL_CLASSES = ["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
const SECTIONS = ["A", "B"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const BLOOD_GROUPS = ["A+", "B+", "O+", "AB+", "O-", "A-", "B-"];
const LOCALITIES = [
  "12, Rajpur Road, Dehradun, Uttarakhand",
  "45, Jakhan, Dehradun, Uttarakhand",
  "8, Clement Town, Dehradun, Uttarakhand",
  "23, Prem Nagar (Near IMA), Dehradun, Uttarakhand",
  "61, Ballupur Chowk, Dehradun, Uttarakhand",
  "19, Race Course, Dehradun, Uttarakhand",
  "77, Dalanwala, Dehradun, Uttarakhand",
  "34, Vasant Vihar, Dehradun, Uttarakhand",
  "52, EC Road, Dehradun, Uttarakhand",
  "14, Nehru Colony, Dehradun, Uttarakhand",
  "29, ISBT Dehradun, Uttarakhand",
  "41, GMS Road, Dehradun, Uttarakhand",
];

// Age-appropriate approximate birth year for AY 2026-27
const BIRTH_YEAR = {
  JKG: 2022, SKG: 2021, "1": 2020, "2": 2019, "3": 2018, "4": 2017, "5": 2016,
  "6": 2015, "7": 2014, "8": 2013, "9": 2012, "10": 2011, "11": 2010, "12": 2009,
};

const WING_SUBJECTS = {
  "Pre-Primary": ["Phonics", "Number Fun", "Story Time", "Art & Craft", "Music & Play"],
  Primary: ["English", "Mathematics", "EVS", "Hindi", "Sanskrit", "Art & Craft"],
  "Middle School": ["Mathematics", "Science", "English", "Social Studies", "Computer Science", "Sanskrit"],
  Secondary: ["Mathematics", "Science", "English", "Social Studies", "Computer Science"],
  "Senior Secondary": ["Physics", "Chemistry", "Mathematics", "Biology", "Accountancy", "Economics", "Computer Science", "English"],
};

const TEACHER_SPECS = [
  // Pre-Primary (JKG, SKG) — 4 teachers
  { name: "Neha Kapoor", wing: "Pre-Primary", classes: ["JKG", "SKG"], subjects: ["Phonics", "Story Time"], designation: "HOD - Pre-Primary", qual: "M.A., B.Ed (ECCEd)", exp: 11, gender: "Female" },
  { name: "Pooja Shah", wing: "Pre-Primary", classes: ["JKG"], subjects: ["Number Fun", "Art & Craft"], designation: "Teacher", qual: "B.A., Montessori Dip.", exp: 6, gender: "Female" },
  { name: "Ritika Mehta", wing: "Pre-Primary", classes: ["SKG"], subjects: ["Phonics", "Music & Play"], designation: "Teacher", qual: "B.Ed (ECCEd)", exp: 5, gender: "Female" },
  { name: "Komal Desai", wing: "Pre-Primary", classes: ["JKG", "SKG"], subjects: ["Art & Craft", "Story Time"], designation: "Teacher", qual: "B.A., ECCEd", exp: 4, gender: "Female" },
  // Primary (1–5) — 6 teachers
  { name: "Anjali Bhat", wing: "Primary", classes: ["1", "2", "3", "4", "5"], subjects: ["English", "Hindi"], designation: "HOD - Primary", qual: "M.A. English, B.Ed", exp: 14, gender: "Female" },
  { name: "Ramesh Parmar", wing: "Primary", classes: ["1", "2", "3"], subjects: ["Mathematics", "EVS"], designation: "Senior Teacher", qual: "B.Sc., B.Ed", exp: 9, gender: "Male" },
  { name: "Sunita Chauhan", wing: "Primary", classes: ["3", "4", "5"], subjects: ["Mathematics", "EVS"], designation: "Teacher", qual: "M.Sc., B.Ed", exp: 7, gender: "Female" },
  { name: "Dipak Trivedi", wing: "Primary", classes: ["1", "2", "3", "4", "5"], subjects: ["Sanskrit", "Hindi"], designation: "Teacher", qual: "M.A. Sanskrit, B.Ed", exp: 8, gender: "Male" },
  { name: "Bhavna Solanki", wing: "Primary", classes: ["1", "2", "3", "4", "5"], subjects: ["Art & Craft", "English"], designation: "Teacher", qual: "BFA, B.Ed", exp: 6, gender: "Female" },
  { name: "Kiran Malhotra", wing: "Primary", classes: ["4", "5"], subjects: ["English", "EVS"], designation: "Teacher", qual: "B.A., B.Ed", exp: 5, gender: "Female" },
  // Middle School (6–8) — 6 teachers
  { name: "Priya Nair", wing: "Middle School", classes: ["6", "7", "8"], subjects: ["Mathematics"], designation: "HOD - Middle School", qual: "M.Sc. Maths, B.Ed", exp: 13, gender: "Female" },
  { name: "Rajesh Kulkarni", wing: "Middle School", classes: ["6", "7", "8"], subjects: ["Science"], designation: "Senior Teacher", qual: "M.Sc. Physics, B.Ed", exp: 10, gender: "Male" },
  { name: "Sneha Joshi", wing: "Middle School", classes: ["6", "7", "8"], subjects: ["English"], designation: "Teacher", qual: "M.A. English, B.Ed", exp: 8, gender: "Female" },
  { name: "Vikramaditya Rao", wing: "Middle School", classes: ["6", "7", "8"], subjects: ["Social Studies"], designation: "Teacher", qual: "M.A. History, B.Ed", exp: 9, gender: "Male" },
  { name: "Neha Deshmukh", wing: "Middle School", classes: ["6", "7", "8"], subjects: ["Computer Science"], designation: "Teacher", qual: "MCA, B.Ed", exp: 7, gender: "Female" },
  { name: "Amitabh Trivedi", wing: "Middle School", classes: ["6", "7", "8"], subjects: ["Sanskrit"], designation: "Teacher", qual: "M.A. Sanskrit, B.Ed", exp: 12, gender: "Male" },
  // Secondary (9–10) — 5 teachers
  { name: "Kavita Iyer", wing: "Secondary", classes: ["9", "10"], subjects: ["Mathematics"], designation: "HOD - Secondary", qual: "M.Sc. Maths, B.Ed", exp: 15, gender: "Female" },
  { name: "Suresh Menon", wing: "Secondary", classes: ["9", "10"], subjects: ["Science"], designation: "Senior Teacher", qual: "M.Sc. Chemistry, B.Ed", exp: 11, gender: "Male" },
  { name: "Shruti Parekh", wing: "Secondary", classes: ["9", "10"], subjects: ["English"], designation: "Teacher", qual: "M.A. English, B.Ed", exp: 9, gender: "Female" },
  { name: "Manoj Gupta", wing: "Secondary", classes: ["9", "10"], subjects: ["Social Studies"], designation: "Teacher", qual: "M.A. Pol. Sci., B.Ed", exp: 10, gender: "Male" },
  { name: "Rohan Verma", wing: "Secondary", classes: ["9", "10"], subjects: ["Computer Science"], designation: "Teacher", qual: "M.Tech CS, B.Ed", exp: 6, gender: "Male" },
  // Senior Secondary (11–12) — 5 teachers
  { name: "Dr. Arvind Kulkarni", wing: "Senior Secondary", classes: ["11", "12"], subjects: ["Physics", "Mathematics"], designation: "HOD - Senior Secondary", qual: "Ph.D. Physics, B.Ed", exp: 18, gender: "Male" },
  { name: "Dr. Seema Reddy", wing: "Senior Secondary", classes: ["11", "12"], subjects: ["Chemistry", "Biology"], designation: "Senior Teacher", qual: "Ph.D. Chemistry, B.Ed", exp: 15, gender: "Female" },
  { name: "Harish Bansal", wing: "Senior Secondary", classes: ["11", "12"], subjects: ["Accountancy", "Economics"], designation: "Senior Teacher", qual: "M.Com, CA Inter, B.Ed", exp: 14, gender: "Male" },
  { name: "Divya Krishnan", wing: "Senior Secondary", classes: ["11", "12"], subjects: ["Computer Science", "Mathematics"], designation: "Teacher", qual: "M.Sc. CS, B.Ed", exp: 8, gender: "Female" },
  { name: "Sanjay Tiwari", wing: "Senior Secondary", classes: ["11", "12"], subjects: ["English"], designation: "Senior Teacher", qual: "M.A. English, M.Phil", exp: 16, gender: "Male" },
];

const FIRST_BOYS = [
  "Aarav", "Rohan", "Vivaan", "Kabir", "Arjun", "Aditya", "Reyansh", "Vihaan", "Krishna", "Ishaan",
  "Shaurya", "Dhruv", "Atharv", "Pranav", "Siddharth", "Rudra", "Harsh", "Yash", "Dev", "Om",
  "Karan", "Nikhil", "Varun", "Tushar", "Manav", "Parth", "Darsh", "Aryan", "Riaan", "Kian",
];
const FIRST_GIRLS = [
  "Diya", "Ananya", "Ishita", "Meera", "Saanvi", "Kavya", "Myra", "Aadhya", "Pari", "Riya",
  "Tara", "Nisha", "Pooja", "Shruti", "Kriti", "Tanvi", "Aditi", "Snehal", "Mansi", "Komal",
  "Bhavna", "Roshni", "Janhavi", "Esha", "Heena", "Siya", "Navya", "Anvi", "Prisha", "Zoya",
];
const LAST_NAMES = [
  "Patel", "Sharma", "Desai", "Verma", "Nair", "Mehta", "Shah", "Joshi", "Kulkarni", "Reddy",
  "Gupta", "Singh", "Iyer", "Chauhan", "Trivedi", "Solanki", "Parekh", "Bhatt", "Kapoor", "Malhotra",
  "Rathod", "Pandya", "Vyas", "Modi", "Gohil",
];
const PARENT_MALE = ["Ramesh", "Mahesh", "Suresh", "Dinesh", "Hitesh", "Rajeev", "Prakash", "Sanjay", "Manoj", "Deepak", "Nitin", "Chirag"];
const PARENT_FEMALE = ["Sunita", "Rekha", "Geeta", "Seema", "Nita", "Kiran", "Anita", "Poonam", "Shobha", "Usha", "Meena", "Asha"];

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "");
const pad2 = n => String(n).padStart(2, "0");
const wingForClass = cls => {
  if (cls === "JKG" || cls === "SKG") return "Pre-Primary";
  const n = Number(cls);
  if (n <= 5) return "Primary";
  if (n <= 8) return "Middle School";
  if (n <= 10) return "Secondary";
  return "Senior Secondary";
};

async function seed() {
  await client.connect();
  const db = client.db(dbName);
  console.log(`Connected to MongoDB database: ${db.databaseName}`);

  const collectionNames = [
    "admins", "users", "attendances", "marks", "notes", "timetables", "examschedules",
    "admissions", "fees", "announcements", "letterrecords", "busroutes", "librarybooks",
    "bookissues", "ptms", "grievances", "chatmessages", "activities", "notifications",
    "notificationlogs", "promotionhistories", "achievements", "schoolinfos", "quizzes", "quizattempts", "financeentries", "salaryrecords",
    "academicevents", "tcrequests", "scholarshiprules", "topperentries", "syllabusresources", "virtualclasses",
  ];

  if (isFresh) {
    console.log("Running --fresh reset on schoolsphere collections...");
    for (const name of collectionNames) {
      await db.collection(name).deleteMany({});
    }
  } else {
    const count = await db.collection("users").countDocuments();
    if (count > 0) {
      throw new Error(`Database already has ${count} users. Run: node seed.js --fresh`);
    }
  }

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const admin = {
    _id: new ObjectId(),
    name: "Dr. Meera Patel",
    email: "principal@amardip.me",
    password: passwordHash,
    lastLoginAt: null,
    isActive: true,
  };
  const admins = [admin];

  const teachers = TEACHER_SPECS.map((t, i) => ({
    _id: new ObjectId(),
    name: t.name,
    email: `${slug(t.name)}@school.amardip.me`,
    password: passwordHash,
    role: "teacher",
    phone: `98250${String(10101 + i).padStart(5, "0")}`,
    emergencyContact: `98259${String(10101 + i).padStart(5, "0")}`,
    dob: `${1978 + (i % 15)}-${pad2((i % 12) + 1)}-${pad2((i % 25) + 1)}`,
    gender: t.gender,
    bloodGroup: BLOOD_GROUPS[i % BLOOD_GROUPS.length],
    address: LOCALITIES[i % LOCALITIES.length],
    photoUrl: "",
    employeeId: `EMP-SA-${String(i + 1).padStart(3, "0")}`,
    cardCode: `SA-26-STF-${String(i + 1).padStart(3, "0")}`,
    designation: t.designation,
    department: t.wing,
    qualification: t.qual,
    experienceYears: t.exp,
    joiningDate: `${2026 - Math.min(t.exp, 14)}-06-${pad2((i % 20) + 1)}`,
    bio: `${t.designation} in the ${t.wing} wing specializing in ${t.subjects.join(" & ")} with ${t.exp} years of teaching experience.`,
    className: t.classes[0],
    section: "A",
    academicYear: "2026-27",
    status: "active",
    subjects: t.subjects,
    classTeacherOf: t.classes[0],
    assignedClasses: t.classes.map((cls, ci) => ({
      className: cls,
      subject: t.subjects[ci % t.subjects.length],
      isClassTeacher: ci === 0,
    })),
    emailVerified: true,
    isDeleted: false,
  }));

  const busroutes = [
    {
      _id: new ObjectId(),
      routeNumber: "Route 1 - Prem Nagar / IMA Corridor",
      busNumber: "UK-07-PA-1042",
      driverName: "Harish Rawat",
      driverPhone: "+91 94120 44001",
      attendantName: "Sunita Bisht",
      stops: [
        { stopName: "Prem Nagar (IMA Gate)", pickupTime: "07:10 AM", dropTime: "02:45 PM" },
        { stopName: "Panditwari", pickupTime: "07:22 AM", dropTime: "02:32 PM" },
        { stopName: "Ballupur Chowk", pickupTime: "07:34 AM", dropTime: "02:20 PM" },
        { stopName: "Clock Tower", pickupTime: "07:46 AM", dropTime: "02:08 PM" },
        { stopName: "Chetwode Crest Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1200, status: "active", isDeleted: false,
    },
    {
      _id: new ObjectId(),
      routeNumber: "Route 2 - Rajpur / Mussoorie Diversion",
      busNumber: "UK-07-PA-2088",
      driverName: "Devendra Negi",
      driverPhone: "+91 94120 44002",
      attendantName: "Ramesh Joshi",
      stops: [
        { stopName: "Rajpur Road", pickupTime: "07:15 AM", dropTime: "02:40 PM" },
        { stopName: "Jakhan", pickupTime: "07:28 AM", dropTime: "02:28 PM" },
        { stopName: "Kishanpur", pickupTime: "07:40 AM", dropTime: "02:16 PM" },
        { stopName: "IT Park", pickupTime: "07:50 AM", dropTime: "02:05 PM" },
        { stopName: "Chetwode Crest Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1350, status: "active", isDeleted: false,
    },
    {
      _id: new ObjectId(),
      routeNumber: "Route 3 - Clement Town / ISBT",
      busNumber: "UK-07-PA-3156",
      driverName: "Mahesh Chauhan",
      driverPhone: "+91 94120 44003",
      attendantName: "Kavita Gusain",
      stops: [
        { stopName: "Clement Town", pickupTime: "07:12 AM", dropTime: "02:42 PM" },
        { stopName: "ISBT Dehradun", pickupTime: "07:26 AM", dropTime: "02:28 PM" },
        { stopName: "GMS Road", pickupTime: "07:38 AM", dropTime: "02:16 PM" },
        { stopName: "Race Course", pickupTime: "07:49 AM", dropTime: "02:06 PM" },
        { stopName: "Chetwode Crest Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1150, status: "active", isDeleted: false,
    },
    {
      _id: new ObjectId(),
      routeNumber: "Route 4 - Dalanwala / Nehru Colony",
      busNumber: "UK-07-PA-4210",
      driverName: "Rajendra Nautiyal",
      driverPhone: "+91 94120 44004",
      attendantName: "Deepak Bhandari",
      stops: [
        { stopName: "Nehru Colony", pickupTime: "07:18 AM", dropTime: "02:38 PM" },
        { stopName: "EC Road", pickupTime: "07:30 AM", dropTime: "02:26 PM" },
        { stopName: "Dalanwala", pickupTime: "07:42 AM", dropTime: "02:14 PM" },
        { stopName: "Survey Chowk", pickupTime: "07:50 AM", dropTime: "02:05 PM" },
        { stopName: "Chetwode Crest Academy Campus", pickupTime: "08:00 AM", dropTime: "01:55 PM" },
      ],
      monthlyFee: 1500, status: "active", isDeleted: false,
    },
  ];

  const students = [];
  const parents = [];
  let globalIdx = 0;

  for (const cls of ALL_CLASSES) {
    for (let i = 0; i < 20; i++) {
      globalIdx++;
      const sec = i < 10 ? "A" : "B";
      const rollNum = pad2((i % 10) + 1);
      const isGirl = i % 2 === 1;
      const first = isGirl
        ? FIRST_GIRLS[(globalIdx + i) % FIRST_GIRLS.length]
        : FIRST_BOYS[(globalIdx + i) % FIRST_BOYS.length];
      const last = LAST_NAMES[(globalIdx * 3 + i) % LAST_NAMES.length];
      const name = `${first} ${last}`;
      const clsTag = cls.toUpperCase();
      const rollNo = `${clsTag}${sec}-${rollNum}`;
      const email = `${slug(first)}.${slug(last)}.${slug(clsTag)}${sec.toLowerCase()}${rollNum}@school.amardip.me`;
      const parentPhone = `98765${String(10000 + globalIdx).padStart(5, "0")}`;
      const emergencyPhone = `98980${String(10000 + globalIdx).padStart(5, "0")}`;
      const address = LOCALITIES[globalIdx % LOCALITIES.length];
      const dob = `${BIRTH_YEAR[cls]}-${pad2((globalIdx % 12) + 1)}-${pad2((globalIdx % 27) + 1)}`;
      const route = i % 5 === 0 ? busroutes[globalIdx % busroutes.length] : null;
      const stop = route ? route.stops[globalIdx % 3].stopName : "";
      const studentId = new ObjectId();

      students.push({
        _id: studentId,
        name,
        email,
        password: passwordHash,
        role: "student",
        phone: parentPhone,
        emergencyContact: emergencyPhone,
        dob,
        gender: isGirl ? "Female" : "Male",
        className: cls,
        section: sec,
        rollNo,
        admissionNo: `SA-2026-${String(globalIdx).padStart(4, "0")}`,
        bloodGroup: BLOOD_GROUPS[globalIdx % BLOOD_GROUPS.length],
        address,
        photoUrl: "",
        cardCode: `SA-26-${clsTag}${sec}-${rollNum}`,
        academicYear: "2026-27",
        status: "active",
        busRouteId: route ? route._id : null,
        busStop: stop,
        admitCardOverride: i === 2,
        emailVerified: true,
        isDeleted: false,
      });

      const pFirst = isGirl ? PARENT_FEMALE[globalIdx % PARENT_FEMALE.length] : PARENT_MALE[globalIdx % PARENT_MALE.length];
      parents.push({
        _id: new ObjectId(),
        name: `${pFirst} ${last}`,
        email: `parent.${slug(first)}.${slug(last)}.${slug(clsTag)}${sec.toLowerCase()}${rollNum}@school.amardip.me`,
        password: passwordHash,
        role: "parent",
        phone: emergencyPhone,
        emergencyContact: parentPhone,
        bloodGroup: BLOOD_GROUPS[(globalIdx + 3) % BLOOD_GROUPS.length],
        address,
        cardCode: `SA-26-PAR-${String(globalIdx).padStart(3, "0")}`,
        academicYear: "2026-27",
        status: "active",
        parentOf: [studentId],
        emailVerified: true,
        isDeleted: false,
      });
    }
  }

  const librarian = {
    _id: new ObjectId(),
    name: "Sunita Deshmukh",
    email: "librarian@amardip.me",
    password: passwordHash,
    role: "librarian",
    phone: "9825099001",
    emergencyContact: "9825999001",
    dob: "1986-04-18",
    gender: "Female",
    bloodGroup: "O+",
    address: "19, Rajpur Road, Dehradun, Uttarakhand",
    employeeId: "EMP-SA-LIB1",
    cardCode: "SA-26-LIB-001",
    designation: "Chief Librarian",
    department: "Library",
    qualification: "M.Lib.Sc",
    experienceYears: 9,
    joiningDate: "2018-06-15",
    bio: "Manages Chetwode Crest Academy's 15,000+ book catalog, digital resources, and reading programs.",
    academicYear: "2026-27",
    status: "active",
    emailVerified: true,
    isDeleted: false,
  };

  const accountant = {
    _id: new ObjectId(),
    name: "Meenakshi Iyer",
    email: "accountant@amardip.me",
    password: passwordHash,
    role: "accountant",
    phone: "9825099002",
    emergencyContact: "9825999002",
    dob: "1984-09-11",
    gender: "Female",
    bloodGroup: "B+",
    address: "45, Jakhan, Dehradun, Uttarakhand",
    employeeId: "EMP-SA-ACC1",
    cardCode: "SA-26-ACC-001",
    designation: "Senior Accountant",
    department: "Accounts & Finance",
    qualification: "M.Com, Tally/ERP Specialist",
    experienceYears: 12,
    joiningDate: "2016-04-10",
    bio: "Manages school fee collections, revenue ledger, staff payroll, bank reconciliations, and TC fee clearance.",
    academicYear: "2026-27",
    status: "active",
    emailVerified: true,
    isDeleted: false,
  };

  const users = [...teachers, librarian, accountant, ...students, ...parents];

  // Wing-respecting timetable (no KG-to-12 mismatch!)
  const slots = [
    ["09:00", "09:50"],
    ["10:00", "10:50"],
    ["11:00", "11:50"],
    ["12:00", "12:50"],
    ["14:00", "14:50"],
  ];
  const timetables = [];
  for (const cls of ALL_CLASSES) {
    const wing = wingForClass(cls);
    const wingTeachers = teachers.filter(t => t.department === wing);
    const wingSubjects = WING_SUBJECTS[wing];
    for (let d = 0; d < DAYS.length; d++) {
      for (let s = 0; s < slots.length; s++) {
        const teacher = wingTeachers[(d + s + ALL_CLASSES.indexOf(cls)) % wingTeachers.length];
        const subject = wingSubjects[(d + s) % wingSubjects.length];
        timetables.push({
          _id: new ObjectId(),
          className: cls,
          day: DAYS[d],
          startTime: slots[s][0],
          endTime: slots[s][1],
          subject,
          room: `Room ${101 + ALL_CLASSES.indexOf(cls)}`,
          teacher: teacher._id,
        });
      }
    }
  }

  // Full 1-Year Exam Schedules: Term 1, Term 2 & Board-Style Pre-Board (Class 10 & 12)
  const examschedules = [];
  const examBlueprints = [
    { examName: "Unit Test 1", start: "2026-07-13", startTime: "09:30", endTime: "11:00", gap: 1 },
    { examName: "Mid-Term / Semester 1 Exam", start: "2026-10-12", startTime: "09:30", endTime: "12:30", gap: 2 },
    { examName: "Unit Test 2", start: "2026-12-07", startTime: "09:30", endTime: "11:00", gap: 1 },
    { examName: "Final / Annual Exam", start: "2027-03-08", startTime: "09:30", endTime: "12:30", gap: 2 },
  ];
  for (const cls of ALL_CLASSES.slice(2)) {
    const wing = wingForClass(cls);
    const examSubs = WING_SUBJECTS[wing].slice(0, 5);
    const plans = [...examBlueprints];
    if (cls === "10" || cls === "12") {
      plans.push({ examName: "Pre-Board Exam", start: "2027-01-18", startTime: "09:30", endTime: "12:30", gap: 2 });
    }
    for (const plan of plans) {
      for (let i = 0; i < examSubs.length; i++) {
        const dateObj = new Date(plan.start);
        dateObj.setDate(dateObj.getDate() + i * plan.gap);
        examschedules.push({
          _id: new ObjectId(),
          examName: plan.examName,
          className: cls,
          academicYear: "2026-27",
          subject: examSubs[i],
          date: dateObj.toISOString().slice(0, 10),
          startTime: plan.startTime,
          endTime: plan.endTime,
          room: `Hall ${cls}`,
          seatPrefix: `C${cls}`,
          createdBy: admin._id,
        });
      }
    }
  }

  // Multi-Month Attendance (April 2026 – December 2026, realistic school days for EVERY student)
  const attendanceDates = [
    "2026-04-08", "2026-04-21",
    "2026-05-06", "2026-05-19",
    "2026-06-15", "2026-06-25",
    "2026-07-09", "2026-07-22",
    "2026-08-11", "2026-08-24",
    "2026-09-08", "2026-09-21",
    "2026-10-06", "2026-10-20",
    "2026-11-12", "2026-11-24",
    "2026-12-08", "2026-12-18",
  ];
  const attendances = [];
  for (let sIdx = 0; sIdx < students.length; sIdx++) {
    const student = students[sIdx];
    const wing = wingForClass(student.className);
    const marker = teachers.find(t => t.department === wing && t.classTeacherOf === student.className)?._id
      || teachers.find(t => t.department === wing)?._id
      || teachers[0]._id;
    for (let dIdx = 0; dIdx < attendanceDates.length; dIdx++) {
      const roll = (sIdx * 7 + dIdx * 13) % 100;
      const status = roll < 82 ? "present" : roll < 90 ? "absent" : roll < 96 ? "late" : "leave";
      attendances.push({
        _id: new ObjectId(),
        student: student._id,
        date: attendanceDates[dIdx],
        status,
        className: student.className,
        markedBy: marker,
        note: status === "absent" ? "Parent informed" : status === "leave" ? "Medical / Family leave" : status === "late" ? "Traffic delay" : "",
      });
    }
  }

  // Full-Year Marks: Term 1 (UT1, Mid-Term), Term 2 (UT2, Final/Annual), plus Pre-Board for Class 10 & 12
  // Keep ~8% students below 33% in Final Exam so Auto-Promote (Pass vs Detain) works out of the box!
  const marks = [];
  const PRACTICAL_SUBJECTS = new Set(["Physics", "Chemistry", "Biology", "Computer Science", "Science"]);
  for (let sIdx = 0; sIdx < students.length; sIdx++) {
    const student = students[sIdx];
    const wing = wingForClass(student.className);
    const subs = WING_SUBJECTS[wing].slice(0, 4);
    const teacherId = teachers.find(t => t.department === wing)?._id || teachers[0]._id;
    const isBoardClass = student.className === "10" || student.className === "12";
    const isStruggling = sIdx % 13 === 11; // ~8% below 33% for realistic auto-promotion demo

    const termConfigs = [
      { exam: "Unit Test 1", term: "Term 1", maxScore: 25, practicalSplit: false },
      { exam: "Mid-Term / Semester 1 Exam", term: "Term 1", maxScore: 100, practicalSplit: isBoardClass },
      { exam: "Unit Test 2", term: "Term 2", maxScore: 25, practicalSplit: false },
      { exam: "Final / Annual Exam", term: "Term 2", maxScore: 100, practicalSplit: isBoardClass },
    ];
    if (isBoardClass) {
      termConfigs.push({ exam: "Pre-Board Exam", term: "Pre-Board", maxScore: 100, practicalSplit: true });
    }

    for (let tIdx = 0; tIdx < termConfigs.length; tIdx++) {
      const cfg = termConfigs[tIdx];
      for (let subIdx = 0; subIdx < subs.length; subIdx++) {
        const subject = subs[subIdx];
        const basePct = isStruggling
          ? 20 + ((sIdx + tIdx * 3 + subIdx * 2) % 11) // 20–30%
          : 54 + ((sIdx * 5 + tIdx * 7 + subIdx * 11) % 43); // 54–96%
        const totalScore = Math.min(cfg.maxScore, Math.max(0, Math.round((cfg.maxScore * basePct) / 100)));
        const hasSplit = cfg.practicalSplit && PRACTICAL_SUBJECTS.has(subject);
        const maxTheory = hasSplit ? 70 : null;
        const maxPractical = hasSplit ? 30 : null;
        const practicalScore = hasSplit ? Math.min(30, Math.max(isStruggling ? 6 : 18, Math.round(totalScore * 0.32))) : null;
        const theoryScore = hasSplit ? Math.min(70, Math.max(0, totalScore - practicalScore)) : null;
        const finalScore = hasSplit ? theoryScore + practicalScore : totalScore;

        marks.push({
          _id: new ObjectId(),
          student: student._id,
          subject,
          exam: cfg.exam,
          term: cfg.term,
          academicYear: "2026-27",
          score: finalScore,
          maxScore: cfg.maxScore,
          theoryScore,
          practicalScore,
          maxTheory,
          maxPractical,
          published: true,
          enteredBy: teacherId,
        });
      }
    }
  }

  const notes = ALL_CLASSES.slice(2).map((cls) => {
    const wing = wingForClass(cls);
    const subject = WING_SUBJECTS[wing][0];
    return {
      _id: new ObjectId(),
      title: `Class ${cls} ${subject} — Revision Notes`,
      body: `Chapter summary, key concepts, and solved practice problems for Class ${cls} (${wing}).`,
      className: cls,
      subject,
      fileUrl: "",
      createdBy: teachers.find(t => t.department === wing)?._id || teachers[0]._id,
    };
  });

  // Quarterly / Term-Wise Fees across AY 2026–27
  const PAYMENT_MODES = ["UPI", "Bank Transfer", "Card"];
  const fees = [];
  let rcpCounter = 1;
  const termFeeSpecs = [
    { title: "Term 1 Tuition Fee (Apr–Jul)", amount: 8500, dueDate: "2026-04-15", paidDate: "2026-04-12" },
    { title: "Term 2 Tuition Fee (Aug–Nov)", amount: 8500, dueDate: "2026-08-15", paidDate: "2026-08-11" },
    { title: "Term 3 Tuition Fee (Dec–Mar)", amount: 8500, dueDate: "2026-12-15", paidDate: "2026-12-10" },
    { title: "Exam & Transport Fee (AY 2026-27)", amount: 3600, dueDate: "2027-01-15", paidDate: "2026-12-20" },
  ];
  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    termFeeSpecs.forEach((spec, termIdx) => {
      let status = "paid";
      if (termIdx === 1 && i % 7 === 0) status = "partial";
      else if (termIdx === 2) status = ["paid", "paid", "partial", "due", "overdue"][i % 5];
      else if (termIdx === 3) status = ["paid", "due", "partial", "due", "overdue"][(i + 1) % 5];
      const hasPayment = status === "paid" || status === "partial";
      const paidAmount = status === "paid" ? spec.amount : status === "partial" ? Math.round(spec.amount / 2) : 0;
      const receiptNo = hasPayment ? `SA/RCP/2026-27/${String(rcpCounter++).padStart(4, "0")}` : "";
      fees.push({
        _id: new ObjectId(),
        student: student._id,
        title: spec.title,
        amount: spec.amount,
        dueDate: spec.dueDate,
        status,
        receiptNo,
        paidAmount,
        paidAt: hasPayment ? new Date(spec.paidDate) : null,
        paymentMode: hasPayment ? PAYMENT_MODES[(i + termIdx) % PAYMENT_MODES.length] : "",
        transactionRef: hasPayment ? `TXN26${termIdx}${String(10000 + i).padStart(5, "0")}` : "",
        recordedBy: admin._id,
        isDeleted: false,
      });
    });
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
    ["Kabir Bhatt", "Siddharth Bhatt", "siddharth.bhatt@example.com", "9824011012", "11", "accepted"],
  ].map(([studentName, parentName, email, phone, applyingClass, status]) => ({
    _id: new ObjectId(), studentName, parentName, email, phone, applyingClass, status, notes: "Follow-up scheduled.",
  }));

  const announcements = [
    ["SA/2026-27/N-001", "Annual Sports Day 2026 — Registration Open", "Event", "All Classes", true, true],
    ["SA/2026-27/N-002", "Mid-Term Exam Schedule Released (Classes 1–12)", "Exam", "All Classes", true, true],
    ["SA/2026-27/N-003", "Parent–Teacher Meeting Invitation — Term 1", "Academic", "All Classes", true, false],
    ["SA/2026-27/N-004", "Winter Vacation Notice (24 Dec – 1 Jan)", "Holiday", "All Classes", true, false],
    ["SA/2026-27/N-005", "Fee Payment Reminder — Quarter 2 Dues", "Fee Notice", "All Classes", true, false],
    ["SA/2026-27/N-006", "Inter-School Science & Robotics Exhibition", "Event", "9", true, false],
    ["SA/2026-27/N-007", "Updated Morning Bus Route Timings", "General", "All Classes", true, false],
    ["SA/2026-27/N-008", "Admissions Open for Academic Year 2027–28", "Admission", "All Classes", true, false],
  ].map(([refNo, title, category, className, isPublic, pinned]) => ({
    _id: new ObjectId(),
    refNo, title,
    summary: `${title}. Please review details inside the official circular.`,
    message: `Dear Students and Parents,\n\n${title}. All concerned are requested to follow the schedule shared by Chetwode Crest Academy.\n\nFor assistance, contact school@amardip.me.\n\nWarm regards,\nDr. Meera Patel\nPrincipal, Chetwode Crest Academy`,
    category, academicYear: "2026-27", className, audience: "all",
    isPublic, pinned, published: true, publishedAt: now,
    attachmentUrl: "", attachmentName: "", createdBy: admin._id, isDeleted: false,
  }));

  const librarybooks = [
    ["NCERT Mathematics Class 10", "NCERT", "978-8174506344", "Mathematics", 12],
    ["NCERT Science Class 10", "NCERT", "978-8174506368", "Science", 10],
    ["Concepts of Physics Vol. 1", "H.C. Verma", "978-8177091878", "Physics", 6],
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
    ["Elementary Sanskrit Grammar", "Dr. V.K. Sharma", "978-9380001122", "Language", 8],
  ].map(([title, author, isbn, category, totalCopies]) => ({
    _id: new ObjectId(), title, author, isbn, category, totalCopies, availableCopies: Math.max(1, totalCopies - 1), isDeleted: false,
  }));

  const bookissues = [
    { _id: new ObjectId(), bookId: librarybooks[0]._id, studentId: students[160]._id, issueDate: new Date(Date.now() - 24 * 86400000).toISOString().slice(0, 10), dueDate: new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10), returnDate: null, status: "overdue", condition: "Good", renewCount: 0, renewHistory: [], lateFine: 50, fineAmount: 50, extraCharges: 0, totalDue: 50, fineStatus: "Unpaid", notes: "10 days overdue", issuedBy: librarian._id },
    { _id: new ObjectId(), bookId: librarybooks[1]._id, studentId: students[161]._id, issueDate: new Date(Date.now() - 12 * 86400000).toISOString().slice(0, 10), dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), returnDate: null, status: "due_soon", condition: "Good", renewCount: 0, renewHistory: [], lateFine: 0, fineAmount: 0, extraCharges: 0, totalDue: 0, fineStatus: "None", notes: "", issuedBy: librarian._id },
    { _id: new ObjectId(), bookId: librarybooks[2]._id, studentId: students[162]._id, issueDate: new Date(Date.now() - 20 * 86400000).toISOString().slice(0, 10), dueDate: new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10), returnDate: null, status: "renewed", condition: "Good", renewCount: 1, renewHistory: [today], lateFine: 0, fineAmount: 0, extraCharges: 0, totalDue: 0, fineStatus: "None", notes: "Renewed once for +14 days", issuedBy: librarian._id },
    { _id: new ObjectId(), bookId: librarybooks[3]._id, studentId: students[163]._id, issueDate: new Date(Date.now() - 15 * 86400000).toISOString().slice(0, 10), dueDate: new Date(Date.now() - 1 * 86400000).toISOString().slice(0, 10), returnDate: today, status: "damaged", condition: "Damaged", renewCount: 0, renewHistory: [], lateFine: 5, fineAmount: 5, extraCharges: 150, totalDue: 155, fineStatus: "Unpaid", notes: "Cover torn during return", issuedBy: librarian._id },
    { _id: new ObjectId(), bookId: librarybooks[4]._id, studentId: students[164]._id, issueDate: new Date(Date.now() - 5 * 86400000).toISOString().slice(0, 10), dueDate: new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10), returnDate: null, status: "issued", condition: "Good", renewCount: 0, renewHistory: [], lateFine: 0, fineAmount: 0, extraCharges: 0, totalDue: 0, fineStatus: "None", notes: "", issuedBy: librarian._id },
    { _id: new ObjectId(), bookId: librarybooks[5]._id, studentId: students[165]._id, issueDate: new Date(Date.now() - 18 * 86400000).toISOString().slice(0, 10), dueDate: new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10), returnDate: today, status: "returned", condition: "Good", renewCount: 0, renewHistory: [], lateFine: 0, fineAmount: 0, extraCharges: 0, totalDue: 0, fineStatus: "Paid", notes: "Returned in good condition", issuedBy: librarian._id },
  ];

  const class6Student = students.find(s => s.className === "6");
  const quizzes = [
    {
      _id: new ObjectId(),
      title: "Week 1 — Fractions & Decimals Check",
      className: "6",
      subject: "Mathematics",
      academicYear: "2026-27",
      term: "Semester 1 / Term 1",
      weekNumber: 1,
      durationMinutes: 15,
      deadline: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      questions: [
        { questionText: "What is 3/4 as a decimal?", options: ["0.25", "0.50", "0.75", "0.80"], correctOptionIndex: 2, marks: 2 },
        { questionText: "Which fraction is equivalent to 1/2?", options: ["2/6", "3/6", "4/6", "5/6"], correctOptionIndex: 1, marks: 2 },
        { questionText: "What is 0.4 + 0.35?", options: ["0.39", "0.75", "0.85", "1.05"], correctOptionIndex: 1, marks: 2 },
      ],
      totalMarks: 6,
      isPublished: true,
      createdBy: teachers[10]._id,
    },
    {
      _id: new ObjectId(),
      title: "Week 2 — Basic Geometry Quiz",
      className: "6",
      subject: "Mathematics",
      academicYear: "2026-27",
      term: "Semester 2 / Term 2",
      weekNumber: 2,
      durationMinutes: 10,
      deadline: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10),
      questions: [
        { questionText: "Sum of angles in a triangle is:", options: ["90°", "180°", "270°", "360°"], correctOptionIndex: 1, marks: 2 },
        { questionText: "A polygon with 6 sides is called a:", options: ["Pentagon", "Hexagon", "Heptagon", "Octagon"], correctOptionIndex: 1, marks: 2 },
      ],
      totalMarks: 4,
      isPublished: true,
      createdBy: teachers[10]._id,
    },
  ];
  const quizattempts = class6Student
    ? [{
        _id: new ObjectId(),
        quizId: quizzes[0]._id,
        studentId: class6Student._id,
        answers: [2, 1, 1],
        score: 6,
        totalMarks: 6,
        percentage: 100,
        grade: "A+",
        submittedAt: now,
      }]
    : [];

  const ptms = [
    { _id: new ObjectId(), title: "Pre-Primary Fun & Progress PTM", className: "JKG", date: "2026-10-24", startTime: "09:30", endTime: "12:00", roomOrLink: "KG Activity Hall", agenda: "Early learning milestones and habits.", createdBy: teachers[0]._id },
    { _id: new ObjectId(), title: "Primary Term 1 PTM", className: "3", date: "2026-10-25", startTime: "09:30", endTime: "12:30", roomOrLink: "Primary Block", agenda: "Reading fluency, maths basics & attendance.", createdBy: teachers[4]._id },
    { _id: new ObjectId(), title: "Middle School PTM", className: "7", date: "2026-10-26", startTime: "10:00", endTime: "13:00", roomOrLink: "Room 108", agenda: "Mid-Term review and science projects.", createdBy: teachers[10]._id },
    { _id: new ObjectId(), title: "Board Readiness PTM — Class 10", className: "10", date: "2026-10-28", startTime: "09:00", endTime: "13:00", roomOrLink: "Conference Hall", agenda: "Board exam roadmap and mock tests.", createdBy: teachers[16]._id },
    { _id: new ObjectId(), title: "Senior Secondary Career PTM", className: "12", date: "2026-10-30", startTime: "10:00", endTime: "13:00", roomOrLink: "Auditorium", agenda: "Competitive exam guidance & stream mentoring.", createdBy: teachers[21]._id },
  ];

  const grievances = [
    { _id: new ObjectId(), submittedBy: parents[0]._id, submitterName: parents[0].name, submitterRole: "parent", category: "Transport", subject: "Bus pickup slightly late at Income Tax Circle", description: "Route 1 arrived 10 mins late twice this week.", status: "In Progress", remarks: "Driver advised to depart earlier.", handledBy: admin._id },
    { _id: new ObjectId(), submittedBy: parents[120]._id, submitterName: parents[120].name, submitterRole: "parent", category: "Academic", subject: "Extra Maths revision sheet request", description: "Please share additional geometry practice before Mid Term.", status: "Resolved", remarks: "Uploaded under Notes & Resources.", handledBy: teachers[10]._id },
    { _id: new ObjectId(), submittedBy: students[200]._id, submitterName: students[200].name, submitterRole: "student", category: "Facility", subject: "Projector dim in Room 111", description: "Back row cannot clearly see slides.", status: "Open", remarks: "", handledBy: null },
    { _id: new ObjectId(), submittedBy: parents[240]._id, submitterName: parents[240].name, submitterRole: "parent", category: "Fee", subject: "Fee receipt confirmation", description: "Paid Q1 fee online; kindly update status.", status: "Resolved", remarks: "Receipt issued.", handledBy: admin._id },
    { _id: new ObjectId(), submittedBy: parents[80]._id, submitterName: parents[80].name, submitterRole: "parent", category: "Other", subject: "Suggestion for Saturday chess club", description: "Can chess club meet on Saturday mornings?", status: "Open", remarks: "", handledBy: null },
  ];

  const letterrecords = [
    { _id: new ObjectId(), refNo: "SA/2026-27/001", date: today, type: "Official Circular", recipient: "All Teaching & Non-Teaching Staff", subject: "Mid-Term Exam Duty Roster 2026", body: "All faculty members are requested to review their invigilation duties for Mid Term 2026 and report 20 minutes prior to the examination bell.", signatoryName: "Dr. Meera Patel", signatoryTitle: "Principal, Chetwode Crest Academy", academicYear: "2026-27", createdBy: admin._id },
    { _id: new ObjectId(), refNo: "SA/2026-27/002", date: today, type: "General Notice", recipient: "All Students & Parents", subject: "Annual Sports Day Celebration", body: "Chetwode Crest Academy is pleased to announce Annual Sports Day 2026. Students wishing to participate may register with their PE teacher.", signatoryName: "Dr. Meera Patel", signatoryTitle: "Principal, Chetwode Crest Academy", academicYear: "2026-27", createdBy: admin._id },
  ];

  const chatmessages = [
    { _id: new ObjectId(), room: "campus-general", sender: admin._id, senderName: admin.name, message: "Welcome to Chetwode Crest Academy AY 2026–27! Mid-Term schedules are now live." },
    { _id: new ObjectId(), room: "teachers-room", sender: teachers[10]._id, senderName: teachers[10].name, message: "Middle school Maths worksheets are ready." },
  ];

  const activities = [
    { _id: new ObjectId(), actor: admin._id, actorName: admin.name, scope: "admin", action: "seeded", entity: "System", details: "Full 14-class (JKG–12) Chetwode Crest Academy dataset loaded", ip: "127.0.0.1" },
  ];

  const notifications = students.slice(0, 10).map(s => ({
    _id: new ObjectId(), user: s._id, title: "Welcome to Chetwode Crest Academy",
    message: `Hello ${s.name}, your portal (Class ${s.className}-${s.section}, Roll ${s.rollNo}) is ready.`, read: false,
  }));

  const achievements = [
    { _id: new ObjectId(), title: "District Science Exhibition — First Prize", category: "Academic", studentOrTeamName: "Solar Water Purifier Team", className: "9", year: "2026-27", position: "1st Place", description: "Won top honors among 48 participating schools for an affordable solar filtration prototype." },
    { _id: new ObjectId(), title: "State Under-17 Football Championship", category: "Sports", studentOrTeamName: "Chetwode Strikers U-17", className: "10", year: "2026-27", position: "State Champions", description: "Undefeated streak through the state finals with 3–1 victory." },
    { _id: new ObjectId(), title: "100% Board Result — Class 10 & 12", category: "Academic", studentOrTeamName: "Batch 2025–26", className: "10", year: "2025-26", position: "98.4% Avg Distinction", description: "All students passed with flying colors; 38 students scored above 95%." },
    { _id: new ObjectId(), title: "National Robotics & Coding Olympiad", category: "Olympiad", studentOrTeamName: "Aarav Patel & Kabir Mehta", className: "8", year: "2026-27", position: "Gold Medalist", description: "Built an autonomous line-following rescue bot completing the arena in record time." },
    { _id: new ObjectId(), title: "Best Green & Eco-Friendly Campus Award", category: "Award", studentOrTeamName: "Chetwode Crest Academy", className: "School", year: "2025-26", position: "State Recognition", description: "Awarded for solar rooftop power, rainwater harvesting, and zero-plastic campus policy." },
    { _id: new ObjectId(), title: "Inter-School Classical Dance Trophy", category: "Cultural", studentOrTeamName: "Nritya Ensemble", className: "7", year: "2026-27", position: "1st Runner-Up", description: "Captivating Bharatanatyam & Kathak fusion performance at the zonal cultural fest." },
    { _id: new ObjectId(), title: "State-Level Kho-Kho Girls Trophy", category: "Sports", studentOrTeamName: "Chetwode Girls Team", className: "9", year: "2025-26", position: "Gold Trophy", description: "Demonstrated exceptional agility, teamwork, and sportsmanship." },
    { _id: new ObjectId(), title: "Regional Spelling Bee Champion", category: "Academic", studentOrTeamName: "Diya Sharma", className: "6", year: "2026-27", position: "Champion", description: "Cleared 14 tie-breaker rounds among 200+ regional finalists." },
    { _id: new ObjectId(), title: "Smart Digital Campus Excellence", category: "Infrastructure", studentOrTeamName: "SchoolSphere ERP Rollout", className: "School", year: "2026-27", position: "Excellence Award", description: "Recognized for paperless attendance, digital ID cards, and transparent parent connect." },
  ];

  const schoolinfos = [
    {
      _id: new ObjectId(),
      key: "main",
      schoolName: "Chetwode Crest Academy",
      tagline: "Where Curiosity Grows Into Lifelong Excellence",
      board: "CBSE (Central Board of Secondary Education)",
      affiliationNo: "430412 (Sample)",
      schoolCode: "10842 (Sample)",
      udiseCode: "05050108412",
      affiliationStatus: "Senior Secondary · Affiliated",
      validity: "01 Apr 2024 – 31 Mar 2029",
      trustName: "Chetwode Crest Education & Welfare Trust",
      medium: "English",
      streams: ["Science", "Commerce", "Arts"],
      campusArea: "4.5 Acres",
      classrooms: 42,
      labs: ["Physics Lab", "Chemistry Lab", "Biology Lab", "Computer Lab", "Robotics & STEM Lab"],
      libraryBooksCount: 15000,
      smartClasses: 28,
      sportsGround: "2.2 Acres Multi-Sport Complex",
      admissionsOpen: true,
      annualFeeHikePercent: 5,
      principalName: "Dr. Meera Patel",
      principalMessage: "Nestled along the peaceful foothills of Sahastradhara Road, Dehradun, Chetwode Crest Academy nurtures every child with academic rigor, discipline, and compassion. Together with our dedicated faculty and connected parents through SchoolSphere ERP, we shape learners ready for tomorrow.",
      contactEmail: "school@amardip.me",
      contactPhone: "+91 135 278 4500",
      address: "Chetwode Crest Academy, Sahastradhara Road, Near Kulhan, Dehradun, Uttarakhand – 248001, India",
      documents: [
        { title: "CBSE Affiliation Letter", category: "Affiliation", refNo: "CBSE/AFF/430412", validTill: "31 Mar 2029", fileUrl: "/notices" },
        { title: "Trust / Society Registration Certificate", category: "Legal", refNo: "TRUST/UK/2001/114", validTill: "Permanent", fileUrl: "/notices" },
        { title: "Fire Safety Compliance Certificate", category: "Safety", refNo: "FS/DDN/2026/089", validTill: "31 Mar 2027", fileUrl: "/notices" },
        { title: "Building Safety Certificate", category: "Safety", refNo: "PWD/BLD/2026/210", validTill: "31 Mar 2028", fileUrl: "/notices" },
        { title: "Safe Drinking Water & Sanitation Certificate", category: "Health", refNo: "PHED/2026/441", validTill: "31 Mar 2027", fileUrl: "/notices" },
        { title: "Fee Structure (AY 2026–27)", category: "Finance", refNo: "SA/FEE/2026-27", validTill: "31 Mar 2027", fileUrl: "/notices" },
        { title: "Annual Academic Calendar 2026–27", category: "Academic", refNo: "SA/CAL/2026-27", validTill: "31 Mar 2027", fileUrl: "/notices" },
        { title: "Annual School Report 2025–26", category: "Report", refNo: "SA/RPT/2025-26", validTill: "Archived", fileUrl: "/notices" },
      ],
      bankDetails: {
        accountHolderName: "Chetwode Crest Academy Education Trust",
        bankName: "State Bank of India (Sample)",
        branchName: "Sahastradhara Road Branch, Dehradun",
        accountNumber: "00001234567890",
        ifscCode: "SBIN0004500",
        upiId: "chetwodecrest.ddn@sbi",
        accountType: "Current Account",
      },
      officialBranding: {
        showDigitalSignAndStamp: true,
        signatureUrl: "",
        stampUrl: "",
      },
    },
  ];

  const baseSalaryFor = s => {
    if (s.role === "accountant") return 35000;
    if (s.role === "librarian") return 28000;
    if (s.department === "Pre-Primary") return 24000;
    if (s.department === "Primary") return 30000;
    if (s.department === "Middle School") return 36000;
    if (s.department === "Secondary") return 42000;
    if (s.department === "Senior Secondary") return 50000;
    return 32000;
  };
  const staffForPayroll = [...teachers, librarian, accountant];
  const salaryrecords = [];
  for (const [mIdx, [month, year]] of [["November 2026", 2026], ["December 2026", 2026]].entries()) {
    staffForPayroll.forEach((st, idx) => {
      const basicSalary = baseSalaryFor(st);
      const allowances = Math.round(basicSalary * 0.15);
      const deductions = Math.round(basicSalary * 0.05);
      const paid = mIdx === 0 || idx % 2 === 0;
      salaryrecords.push({
        _id: new ObjectId(),
        staffId: st._id,
        month,
        year,
        basicSalary,
        allowances,
        deductions,
        netSalary: basicSalary + allowances - deductions,
        status: paid ? "Paid" : "Pending",
        paymentMode: paid ? "Bank Transfer" : "Bank Transfer",
        transactionRef: paid ? `SAL26${mIdx}${String(1000 + idx)}` : "",
        paidAt: paid ? new Date(mIdx === 0 ? "2026-11-30" : "2026-12-20") : null,
        notes: "",
      });
    });
  }

  const financeentries = [
    { _id: new ObjectId(), type: "Expense", category: "Electricity", title: "Campus Electricity Bill — Nov 2026", amount: 48500, date: "2026-11-18", month: "November 2026", year: 2026, paymentMode: "Bank Transfer", referenceNo: "EB-NOV-26", notes: "", createdBy: admin._id },
    { _id: new ObjectId(), type: "Expense", category: "Bus Fuel & Maintenance", title: "Diesel & Servicing (Routes 1–4)", amount: 62000, date: "2026-11-22", month: "November 2026", year: 2026, paymentMode: "Bank Transfer", referenceNo: "TRN-NOV-26", notes: "", createdBy: admin._id },
    { _id: new ObjectId(), type: "Expense", category: "Stationery", title: "Exam Papers, Registers & Chalk", amount: 18400, date: "2026-12-04", month: "December 2026", year: 2026, paymentMode: "UPI", referenceNo: "STN-DEC-04", notes: "", createdBy: admin._id },
    { _id: new ObjectId(), type: "Expense", category: "Campus Maintenance", title: "Smart Board & Projector Repairs", amount: 24000, date: "2026-12-10", month: "December 2026", year: 2026, paymentMode: "Bank Transfer", referenceNo: "MNT-DEC-10", notes: "", createdBy: admin._id },
    { _id: new ObjectId(), type: "Income", category: "Events & Sponsorship", title: "Annual Sports Day Sponsorship", amount: 75000, date: "2026-12-02", month: "December 2026", year: 2026, paymentMode: "Bank Transfer", referenceNo: "EVT-SP-26", notes: "", createdBy: admin._id },
    { _id: new ObjectId(), type: "Income", category: "Uniform & Books", title: "School Uniform & Diary Sales", amount: 42000, date: "2026-11-15", month: "November 2026", year: 2026, paymentMode: "UPI", referenceNo: "UNI-NOV-26", notes: "", createdBy: admin._id },
  ];

  const academicevents = [
    { _id: new ObjectId(), title: "Academic Year 2026–27 Begins (Term 1)", type: "Term", startDate: "2026-04-06", endDate: "2026-10-25", academicYear: "2026-27", classes: "All Classes", description: "First day of school for JKG – Class 12." },
    { _id: new ObjectId(), title: "Summer Vacation", type: "Vacation", startDate: "2026-05-04", endDate: "2026-06-07", academicYear: "2026-27", classes: "All Classes", description: "School closed for summer break; holiday homework posted in Notes." },
    { _id: new ObjectId(), title: "Unit Test 1 (Term 1)", type: "Exam", startDate: "2026-07-13", endDate: "2026-07-18", academicYear: "2026-27", classes: "Class 1–12", description: "First periodic assessment of Term 1." },
    { _id: new ObjectId(), title: "Independence Day Celebration", type: "Event", startDate: "2026-08-15", endDate: "2026-08-15", academicYear: "2026-27", classes: "All Classes", description: "Flag hoisting and cultural programme on campus ground." },
    { _id: new ObjectId(), title: "Mid-Term / Semester 1 Examinations", type: "Exam", startDate: "2026-10-12", endDate: "2026-10-22", academicYear: "2026-27", classes: "Class 1–12", description: "Half-yearly examinations across all wings." },
    { _id: new ObjectId(), title: "Term 1 Parent–Teacher Meeting (PTM)", type: "PTM", startDate: "2026-10-24", endDate: "2026-10-30", academicYear: "2026-27", classes: "All Classes", description: "Report card discussion and Term 2 roadmap." },
    { _id: new ObjectId(), title: "Diwali Vacation", type: "Vacation", startDate: "2026-11-04", endDate: "2026-11-18", academicYear: "2026-27", classes: "All Classes", description: "Festive break for students and faculty." },
    { _id: new ObjectId(), title: "Term 2 / Semester 2 Begins", type: "Term", startDate: "2026-11-19", endDate: "2027-03-31", academicYear: "2026-27", classes: "All Classes", description: "Second semester academic sessions." },
    { _id: new ObjectId(), title: "Unit Test 2 (Term 2)", type: "Exam", startDate: "2026-12-07", endDate: "2026-12-12", academicYear: "2026-27", classes: "Class 1–12", description: "Second periodic assessment of Term 2." },
    { _id: new ObjectId(), title: "Annual Sports Day", type: "Event", startDate: "2026-12-19", endDate: "2026-12-19", academicYear: "2026-27", classes: "All Classes", description: "Track, field, and inter-house championship finals." },
    { _id: new ObjectId(), title: "Winter Vacation", type: "Vacation", startDate: "2026-12-24", endDate: "2027-01-01", academicYear: "2026-27", classes: "All Classes", description: "School closed for winter break." },
    { _id: new ObjectId(), title: "Pre-Board Examinations (Board Classes)", type: "Board", startDate: "2027-01-18", endDate: "2027-01-29", academicYear: "2026-27", classes: "Class 10 & 12", description: "Board-pattern mock exams including theory & practicals." },
    { _id: new ObjectId(), title: "Annual Cultural Day", type: "Event", startDate: "2027-02-06", endDate: "2027-02-06", academicYear: "2026-27", classes: "All Classes", description: "Music, drama, dance, and prize distribution ceremony." },
    { _id: new ObjectId(), title: "Board Practical & Theory Window", type: "Board", startDate: "2027-02-15", endDate: "2027-03-20", academicYear: "2026-27", classes: "Class 10 & 12", description: "CBSE Board examination window." },
    { _id: new ObjectId(), title: "Final / Annual Examinations", type: "Exam", startDate: "2027-03-08", endDate: "2027-03-19", academicYear: "2026-27", classes: "JKG – Class 11", description: "Year-end examinations for promotion to AY 2027–28." },
    { _id: new ObjectId(), title: "Final Result Declaration & Promotion Day", type: "PTM", startDate: "2027-03-28", endDate: "2027-03-28", academicYear: "2026-27", classes: "All Classes", description: "Annual report cards and automatic Pass-based promotion." },
  ];

  const scholarshiprules = [
    { _id: new ObjectId(), title: "Chetwode Gold Scholar", minPct: 95, maxPct: 100, waiverPercent: 50, description: "Awarded to exceptional scholars scoring 95% – 100% in Final/Annual exams.", isActive: true },
    { _id: new ObjectId(), title: "Academic Excellence", minPct: 90, maxPct: 94.99, waiverPercent: 25, description: "Merit tuition waiver for students scoring 90% – 94.99%.", isActive: true },
    { _id: new ObjectId(), title: "Merit Scholar", minPct: 85, maxPct: 89.99, waiverPercent: 15, description: "Merit recognition for students scoring 85% – 89.99%.", isActive: true },
    { _id: new ObjectId(), title: "Appreciation Grant", minPct: 75, maxPct: 84.99, waiverPercent: 5, description: "Encouragement grant for consistent achievers scoring 75% – 84.99%.", isActive: true },
  ];

  const topperentries = [
    { _id: new ObjectId(), name: "Aanya Rawat", photoUrl: "", year: "2025-26", category: "Board Topper Class 12", className: "12", percentage: 98.6, rank: "School Rank 1", achievementNote: "99 in Physics, 99 in Mathematics, 98 in Chemistry — Science Stream.", isFeatured: true },
    { _id: new ObjectId(), name: "Rohan Bisht", photoUrl: "", year: "2025-26", category: "Board Topper Class 10", className: "10", percentage: 98.4, rank: "School Rank 1", achievementNote: "Centum (100/100) in Mathematics & Science.", isFeatured: true },
    { _id: new ObjectId(), name: "Siddharth Negi", photoUrl: "", year: "2025-26", category: "IIT-JEE", className: "12", percentage: 99.72, rank: "AIR 1,482", achievementNote: "Cleared JEE Advanced 2026 — admitted to IIT Roorkee.", isFeatured: true },
    { _id: new ObjectId(), name: "Ishita Joshi", photoUrl: "", year: "2025-26", category: "Board Topper Class 12", className: "12", percentage: 97.8, rank: "Commerce Topper", achievementNote: "99 in Accountancy & 98 in Economics.", isFeatured: false },
    { _id: new ObjectId(), name: "Kabir Malhotra", photoUrl: "", year: "2025-26", category: "Board Topper Class 10", className: "10", percentage: 97.2, rank: "School Rank 2", achievementNote: "Distinction in all 6 subjects with 99 in Computer Science.", isFeatured: false },
    { _id: new ObjectId(), name: "Meera Nautiyal", photoUrl: "", year: "2025-26", category: "NEET", className: "12", percentage: 99.1, rank: "690 / 720", achievementNote: "Secured MBBS seat in Government Medical College, Dehradun.", isFeatured: false },
    { _id: new ObjectId(), name: "Pranav Chauhan", photoUrl: "", year: "2025-26", category: "IIT-JEE", className: "12", percentage: 99.15, rank: "AIR 3,210", achievementNote: "99.15 percentile in JEE Main Session 2.", isFeatured: false },
    { _id: new ObjectId(), name: "Anvi Kulkarni", photoUrl: "", year: "2025-26", category: "NEET", className: "12", percentage: 98.5, rank: "672 / 720", achievementNote: "355/360 in Biology — State Merit List.", isFeatured: false },
    { _id: new ObjectId(), name: "Aarav Gusain", photoUrl: "", year: "2025-26", category: "School Academic Topper", className: "9", percentage: 96.4, rank: "Class 9 Topper", achievementNote: "Chetwode Gold Scholar recipient (50% tuition waiver).", isFeatured: false },
    { _id: new ObjectId(), name: "Diya Bhandari", photoUrl: "", year: "2025-26", category: "School Academic Topper", className: "8", percentage: 95.8, rank: "Class 8 Topper", achievementNote: "Consistent Rank 1 across Term 1 & Term 2.", isFeatured: false },
    { _id: new ObjectId(), name: "Reyansh Verma", photoUrl: "", year: "2025-26", category: "Olympiad", className: "10", percentage: 98.0, rank: "IMO Gold Medalist", achievementNote: "Zonal Rank 1 in SOF International Mathematics Olympiad.", isFeatured: false },
    { _id: new ObjectId(), name: "Kavya Pant", photoUrl: "", year: "2024-25", category: "Board Topper Class 12", className: "12", percentage: 97.4, rank: "Batch 2024-25 Topper", achievementNote: "Honored by District Education Officer, Dehradun.", isFeatured: false },
    { _id: new ObjectId(), name: "Arjun Semwal", photoUrl: "", year: "2024-25", category: "Board Topper Class 10", className: "10", percentage: 96.9, rank: "Batch 2024-25 Topper", achievementNote: "Top scorer in Mathematics & English Literature.", isFeatured: false },
    { _id: new ObjectId(), name: "Saanvi Dobhal", photoUrl: "", year: "2025-26", category: "Scholarship Achiever", className: "11", percentage: 95.2, rank: "Gold Scholar", achievementNote: "Awarded 50% Merit Tuition Fee Waiver for AY 2026-27.", isFeatured: false },
  ];

  const syllabusresources = [
    { _id: new ObjectId(), title: "Class 12 Physics — Combined Mastery Syllabus", className: "12", subject: "Physics", boardReference: "Combined Best Topics", type: "Full Syllabus", description: "Synthesizes CBSE NCERT depth, ICSE problem solving, and Cambridge IGCSE experimental design.", topicsCovered: ["Electrostatics & Gauss Law", "Current Electricity & Kirchhoff", "Magnetism & EMI", "Optics (Ray & Wave)", "Dual Nature & Semiconductors"], fileUrl: "", uploadedByName: "Dr. Arvind Kulkarni" },
    { _id: new ObjectId(), title: "Class 12 Mathematics — Board & JEE Formula Sheet", className: "12", subject: "Mathematics", boardReference: "CBSE", type: "Formula Sheet", description: "Complete calculus, vectors, 3D geometry, and probability rapid-revision sheet.", topicsCovered: ["Relations & Matrices", "Differentiation & Applications", "Integration & Differential Eq.", "Vectors & 3D Geometry", "Bayes Theorem & Probability"], fileUrl: "", uploadedByName: "Divya Krishnan" },
    { _id: new ObjectId(), title: "Class 12 Chemistry — Organic Reactions Revision PDF", className: "12", subject: "Chemistry", boardReference: "Combined Best Topics", type: "Top Revision PDF", description: "Named reactions, conversions, and distinguishing tests compiled from CBSE & ISC benchmarks.", topicsCovered: ["Electrochemistry & Kinetics", "Coordination Compounds", "Aldehydes, Ketones & Acids", "Amines & Biomolecules"], fileUrl: "", uploadedByName: "Dr. Seema Reddy" },
    { _id: new ObjectId(), title: "Class 11 Accountancy — Core Fundamentals Guide", className: "11", subject: "Accountancy", boardReference: "ICSE", type: "Full Syllabus", description: "Double-entry principles, BRS, depreciation, and financial statements aligned to national commerce standards.", topicsCovered: ["Accounting Equation & Journal", "Ledger & Trial Balance", "Bank Reconciliation Statement", "Depreciation Methods", "Final Accounts with Adjustments"], fileUrl: "", uploadedByName: "Harish Bansal" },
    { _id: new ObjectId(), title: "Class 10 Mathematics — High-Yield Sample Paper", className: "10", subject: "Mathematics", boardReference: "CBSE", type: "Sample Paper", description: "Full 80-mark board-pattern paper with case-study and assertion-reasoning questions.", topicsCovered: ["Real Numbers & Polynomials", "Quadratic Equations & AP", "Trigonometry & Heights", "Triangles & Circles", "Surface Areas & Statistics"], fileUrl: "", uploadedByName: "Kavita Iyer" },
    { _id: new ObjectId(), title: "Class 10 Science — Top Revision Mind-Maps", className: "10", subject: "Science", boardReference: "Combined Best Topics", type: "Top Revision PDF", description: "Visual diagrams and quick laws blending CBSE, ICSE, and Cambridge concept clarity.", topicsCovered: ["Chemical Reactions & Acids", "Carbon Compounds", "Life Processes & Heredity", "Light Reflection & Refraction", "Electricity & Magnetic Effects"], fileUrl: "", uploadedByName: "Suresh Menon" },
    { _id: new ObjectId(), title: "Class 9 English — Grammar & Literature Pack", className: "9", subject: "English", boardReference: "Cambridge / IGCSE", type: "Top Revision PDF", description: "Analytical writing rubrics, comprehension strategies, and poetic device checklists.", topicsCovered: ["Formal Letters & Analytical Para", "Tenses, Modals & Reported Speech", "Prose & Poetry Critical Analysis", "Listening & Speaking Skills"], fileUrl: "", uploadedByName: "Shruti Parekh" },
    { _id: new ObjectId(), title: "Class 8 Mathematics — Olympiad Bridge Syllabus", className: "8", subject: "Mathematics", boardReference: "Combined Best Topics", type: "Full Syllabus", description: "Builds strong foundations in algebra, mensuration, and logical reasoning for Middle School.", topicsCovered: ["Rational Numbers & Exponents", "Linear Equations", "Quadrilaterals & Mensuration", "Factorisation & Algebraic Identities"], fileUrl: "", uploadedByName: "Priya Nair" },
    { _id: new ObjectId(), title: "Class 7 Science — Lab & Theory Workbook", className: "7", subject: "Science", boardReference: "ICSE", type: "Full Syllabus", description: "Hands-on inquiry concepts spanning heat, nutrition, electricity, and ecosystems.", topicsCovered: ["Nutrition in Plants & Animals", "Heat & Temperature", "Acids, Bases & Salts", "Respiration & Transportation", "Electric Current & Light"], fileUrl: "", uploadedByName: "Rajesh Kulkarni" },
    { _id: new ObjectId(), title: "Class 6 Computer Science — Coding Foundations", className: "6", subject: "Computer Science", boardReference: "Cambridge / IGCSE", type: "Full Syllabus", description: "Flowcharts, Scratch logic, Python basics, and digital citizenship for beginners.", topicsCovered: ["Algorithms & Flowcharts", "HTML Basics", "Scratch Animation Logic", "Intro to Python Variables", "Cyber Safety"], fileUrl: "", uploadedByName: "Neha Deshmukh" },
    { _id: new ObjectId(), title: "Class 5 Mathematics — Core Concept Booklet", className: "5", subject: "Mathematics", boardReference: "CBSE", type: "Formula Sheet", description: "Fractions, decimals, perimeter/area, and word-problem shortcuts for Primary exit.", topicsCovered: ["Large Numbers & Operations", "Factors, Multiples & HCF/LCM", "Fractions & Decimals", "Perimeter, Area & Volume"], fileUrl: "", uploadedByName: "Sunita Chauhan" },
    { _id: new ObjectId(), title: "Class 3 EVS — Nature & Neighbourhood Explorer", className: "3", subject: "EVS", boardReference: "Combined Best Topics", type: "Full Syllabus", description: "Joyful discovery topics connecting Dehradun's Himalayan ecology with everyday science.", topicsCovered: ["Plants & Local Trees", "Water Cycle & Conservation", "Food, Shelter & Community", "Weather & Seasons"], fileUrl: "", uploadedByName: "Ramesh Parmar" },
    { _id: new ObjectId(), title: "Class 1 English — Phonics & Early Reading", className: "1", subject: "English", boardReference: "Cambridge / IGCSE", type: "Top Revision PDF", description: "Sight words, vowel blends, and guided picture storytelling.", topicsCovered: ["CVC Words & Blends", "Sight Word Lists", "Simple Sentences", "Story Sequencing"], fileUrl: "", uploadedByName: "Anjali Bhat" },
  ];

  const virtualclasses = [
    { _id: new ObjectId(), title: "Linear Equations Doubt Clearing", className: "7", section: "A", subject: "Mathematics", teacherId: teachers[10]._id, teacherName: teachers[10].name, date: new Date(Date.now() + 86400000).toISOString().slice(0, 10), startTime: "16:00", endTime: "16:45", platform: "Google Meet", meetingUrl: "https://meet.google.com/sa-math-7a", status: "Scheduled" },
    { _id: new ObjectId(), title: "Board Revision: Trigonometry & Heights", className: "10", section: "A", subject: "Mathematics", teacherId: teachers[16]._id, teacherName: teachers[16].name, date: today, startTime: "17:00", endTime: "18:00", platform: "Zoom", meetingUrl: "https://zoom.us/j/10002000300", status: "Live Now" },
    { _id: new ObjectId(), title: "Electrostatics Numericals Workshop", className: "12", section: "A", subject: "Physics", teacherId: teachers[21]._id, teacherName: teachers[21].name, date: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), startTime: "15:30", endTime: "16:30", platform: "Google Meet", meetingUrl: "https://meet.google.com/sa-phy-12a", status: "Scheduled" },
    { _id: new ObjectId(), title: "Light, Shadows & Reflections Lab Demo", className: "6", section: "A", subject: "Science", teacherId: teachers[11]._id, teacherName: teachers[11].name, date: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10), startTime: "16:00", endTime: "16:45", platform: "Jitsi Meet", meetingUrl: "https://meet.jit.si/ChetwodeCrestAcademy-6A-Science", status: "Scheduled" },
    { _id: new ObjectId(), title: "Python Functions & Lists Practice", className: "10", section: "B", subject: "Computer Science", teacherId: teachers[20]._id, teacherName: teachers[20].name, date: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10), startTime: "14:30", endTime: "15:15", platform: "Google Meet", meetingUrl: "https://meet.google.com/sa-cs-10b", status: "Scheduled" },
    { _id: new ObjectId(), title: "Organic Chemistry Mechanisms Recap", className: "12", section: "B", subject: "Chemistry", teacherId: teachers[22]._id, teacherName: teachers[22].name, date: new Date(Date.now() - 86400000).toISOString().slice(0, 10), startTime: "17:00", endTime: "18:00", platform: "Zoom", meetingUrl: "https://zoom.us/j/10002000399", status: "Completed" },
  ];

  const collections = {
    admins, users, busroutes, attendances, marks, notes, timetables, examschedules,
    admissions, fees, announcements, letterrecords, librarybooks, bookissues, ptms,
    grievances, chatmessages, activities, notifications, achievements, schoolinfos, quizzes, quizattempts,
    salaryrecords, financeentries, academicevents,
    scholarshiprules, topperentries, syllabusresources, virtualclasses,
  };

  for (const [name, records] of Object.entries(collections)) {
    if (!records.length) continue;
    await db.collection(name).insertMany(records.map(r => ({ ...r, createdAt: now, updatedAt: now })));
    console.log(`${name}: ${records.length} records inserted`);
  }

  console.log(`\nSeed completed in database "${dbName}".`);
  console.log(`Password for all accounts: ${demoPassword}`);
  console.log(`Admin login:      ${admin.email}`);
  console.log(`Accountant login: ${accountant.email}`);
  console.log(`Librarian login:  ${librarian.email}`);
  console.log(`Teacher login:    ${teachers[10].email}`);
  console.log(`Student login:    ${students[0].email}`);
  console.log(`Parent login:     ${parents[0].email}`);
}

try {
  await seed();
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
