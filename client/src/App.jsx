import React, { Suspense, lazy, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { io } from "socket.io-client";
import { api, socketUrl, portalPath, adminPortalPath, fileUrl } from "./api";
import LetterheadTemplate from "./components/LetterheadTemplate";
import { ErrorBoundary, ForbiddenPage, NotFoundPage } from "./components/ErrorBoundary";
const LetterheadPage = lazy(() => import("./components/LetterheadPage"));
const NoticeBoardPage = lazy(() => import("./components/NoticeBoardPage"));
const FacultyPage = lazy(() => import("./components/FacultyPage"));
const AchievementsPage = lazy(() => import("./components/AchievementsPage"));
const DisclosurePage = lazy(() => import("./components/DisclosurePage"));
const SyllabusPage = lazy(() => import("./components/SyllabusPage"));
const IdCardPage = lazy(() => import("./components/IdCardPage"));
const VerifyIdPage = lazy(() => import("./components/IdCardPage").then(m => ({ default: m.VerifyIdPage })));
const TransportPage = lazy(() => import("./components/TransportPage"));
const PtmGrievancePage = lazy(() => import("./components/PtmGrievancePage"));
const ExamsPage = lazy(() => import("./components/ExamsPage"));
const LibraryPage = lazy(() => import("./components/LibraryPage"));
const QuizzesPage = lazy(() => import("./components/QuizzesPage"));
const FinancePage = lazy(() => import("./components/FinancePage"));
import { BankDetailsCard } from "./components/FinancePage";
const AdminToolsPage = lazy(() => import("./components/AdminToolsPage"));
const ChildOverviewPage = lazy(() => import("./components/ChildOverviewPage"));
const AccountantPage = lazy(() => import("./components/AccountantPage"));
const ToppersPage = lazy(() => import("./components/ToppersPage"));
const VirtualClassesPage = lazy(() => import("./components/VirtualClassesPage"));
import SchoolLogo from "./components/SchoolLogo";
import ThemeToggle, { initSavedTheme } from "./components/ThemeToggle";
import { TableFilterBar, PaginationFooter, WeeklyTimetableGrid, classRank, naturalCompare } from "./components/TableFilterBar";

initSavedTheme();
import {
  GraduationCap, LayoutDashboard, Users, CalendarDays, ClipboardCheck, BookOpen,
  Wallet, MessageCircle, Settings, Bell, Search, Menu, X, LogOut, Plus, ArrowUpRight,
  ArrowLeft, TrendingUp, ShieldCheck, FileText, Megaphone, Activity,
  CheckCircle2, CircleHelp, Send, MailCheck, LockKeyhole, Eye, EyeOff, RefreshCw, Printer,
  FlaskConical, Library, Trophy, Bus, HeartPulse, MapPin, Phone, Mail, Clock, Award, Building2, Sparkles, Video,
} from "lucide-react";

const roles = ["student", "teacher", "parent"];

const navByRole = {
  admin: [
    ["Overview", "dashboard"],
    ["People", "people"],
    ["Attendance", "attendance"],
    ["Results", "marks"],
    ["Notes & resources", "notes"],
    ["Timetable", "timetable"],
    ["Admissions", "admissions"],
    ["Fees", "fees"],
    ["Finance & Payroll", "finance"],
    ["Letterhead", "letterhead"],
    ["ID Cards", "idcards"],
    ["Transport", "transport"],
    ["PTM & Feedback", "ptm"],
    ["Exams & Admit", "exams"],
    ["Weekly Quizzes", "quizzes"],
    ["Virtual Classes", "virtual-classes"],
    ["Admin Tools", "admintools"],
    ["Live chat", "chat"],
    ["Announcements", "announcements"],
    ["Activity logs", "activity"],
    ["Profile", "profile"],
  ],
  teacher: [
    ["Overview", "dashboard"],
    ["Attendance", "attendance"],
    ["Results", "marks"],
    ["Notes & resources", "notes"],
    ["Timetable", "timetable"],
    ["ID Cards", "idcards"],
    ["Exams & Admit", "exams"],
    ["Weekly Quizzes", "quizzes"],
    ["Virtual Classes", "virtual-classes"],
    ["Library", "library"],
    ["My Salary Slips", "finance"],
    ["PTM & Feedback", "ptm"],
    ["Live chat", "chat"],
    ["Announcements", "announcements"],
    ["Profile", "profile"],
  ],
  student: [
    ["Overview", "dashboard"],
    ["My attendance", "attendance"],
    ["Class Timetable", "timetable"],
    ["Exams & Admit", "exams"],
    ["My results", "marks"],
    ["Weekly Quizzes", "quizzes"],
    ["Virtual Classes", "virtual-classes"],
    ["Notes & resources", "notes"],
    ["Fees & Receipts", "fees"],
    ["Library", "library"],
    ["Transport", "transport"],
    ["Announcements", "announcements"],
    ["Live chat", "chat"],
    ["Profile", "profile"],
  ],
  parent: [
    ["Overview", "dashboard"],
    ["Child Performance & Teachers", "child-overview"],
    ["Attendance", "attendance"],
    ["Class Timetable", "timetable"],
    ["Exams & Admit", "exams"],
    ["Results", "marks"],
    ["Weekly Quizzes", "quizzes"],
    ["Virtual Classes", "virtual-classes"],
    ["Fees & Payments", "fees"],
    ["Transport", "transport"],
    ["PTM & Feedback", "ptm"],
    ["TC / Withdrawal Request", "child-overview"],
    ["Announcements", "announcements"],
    ["Live chat", "chat"],
    ["Profile", "profile"],
  ],
  accountant: [
    ["Overview", "dashboard"],
    ["Fee Counter & Receipts", "fees-counter"],
    ["Pending Dues", "dues"],
    ["Finance & Ledger", "ledger"],
    ["Staff Payroll", "payroll"],
    ["TC Fee Clearance", "tc-clearance"],
    ["Bank Details", "bank"],
    ["My Salary Slips", "finance"],
    ["Announcements", "announcements"],
    ["Live chat", "chat"],
    ["Profile", "profile"],
  ],
  librarian: [
    ["Overview", "dashboard"],
    ["Library", "library"],
    ["My Salary Slips", "finance"],
    ["Announcements", "announcements"],
    ["Live chat", "chat"],
    ["Profile", "profile"],
  ],
};

const icons = {
  Overview: LayoutDashboard,
  "Child Performance & Teachers": GraduationCap,
  People: Users,
  Attendance: ClipboardCheck,
  "My attendance": ClipboardCheck,
  Results: TrendingUp,
  "My results": TrendingUp,
  "Notes & resources": BookOpen,
  Timetable: CalendarDays,
  "Class Timetable": CalendarDays,
  Admissions: FileText,
  Fees: Wallet,
  "Fees & Payments": Wallet,
  "Fees & Receipts": Wallet,
  "Fee Counter & Receipts": Wallet,
  "Pending Dues": Wallet,
  "Finance & Ledger": TrendingUp,
  "Staff Payroll": Wallet,
  "TC Fee Clearance": FileText,
  "TC / Withdrawal Request": FileText,
  "Bank Details": Building2,
  "Finance & Payroll": Wallet,
  "My Salary Slips": Wallet,
  Letterhead: Printer,
  "ID Cards": ShieldCheck,
  Transport: Bus,
  "PTM & Feedback": MessageCircle,
  "Exams & Admit": FileText,
  "Weekly Quizzes": ClipboardCheck,
  "Virtual Classes": Video,
  Library: Library,
  "Admin Tools": Settings,
  "Live chat": MessageCircle,
  Announcements: Megaphone,
  "Activity logs": Activity,
  Profile: Settings,
};

const emptyImageByPage = {
  marks: "/images/empty-marks.svg",
  notes: "/images/empty-notes.svg",
  fees: "/images/empty-fees.svg",
  announcements: "/images/empty-announcements.svg",
};

const portals = {
  admin: {
    icon: ShieldCheck,
    image: "/images/portal-admin.png",
    imageAlt: "Admin security shield and campus analytics dashboard illustration",
    title: "SchoolSphere Command Center — Restricted Administrative Access",
    subtitle: "Enterprise-grade control for authorized administrators. School-wide operations, access and audit.",
    eyebrow: "RESTRICTED ADMINISTRATIVE ACCESS",
    endpoint: "/auth/admin/login",
    register: false,
    forgot: false,
    badge: "ADMIN CONSOLE",
    backLabel: "Back to home",
    backFallback: "/login",
  },
  teacher: {
    icon: BookOpen,
    image: "/images/portal-teacher.png",
    imageAlt: "Teacher laptop with attendance register and lesson notes illustration",
    title: "Faculty & Educator Portal — Attendance, Grading & Notes",
    subtitle: "Plan lessons, mark registers and publish learning resources from one focused faculty workspace.",
    eyebrow: "FACULTY & EDUCATOR PORTAL",
    endpoint: "/auth/login/teacher",
    register: false,
    forgot: false,
    badge: "FACULTY WORKSPACE",
    backLabel: "Back to portals",
    backFallback: "/login",
  },
  student: {
    icon: GraduationCap,
    image: "/images/portal-student.png",
    imageAlt: "Student tablet showing weekly timetable, open book, and progress chart illustration",
    title: "Student Hub — Timetables, Results, Notes & Fees",
    subtitle: "Your classes, results and resources in one calm, energetic place built for every school day.",
    eyebrow: "STUDENT HUB",
    endpoint: "/auth/login/student",
    register: true,
    forgot: true,
    badge: "STUDENT ACCESS",
    backLabel: "Back to portals",
    backFallback: "/login",
  },
  accountant: {
    icon: Wallet,
    image: "/images/portal-admin.png",
    imageAlt: "Accountant finance ledger and fee counter illustration",
    title: "Accounts & Finance Desk — Fee Counter, Ledger & Payroll",
    subtitle: "Manage fee collections, receipts, pending dues, unified ledger, staff payroll, and TC fee clearance.",
    eyebrow: "ACCOUNTS & FINANCE DESK",
    endpoint: "/auth/login/accountant",
    register: false,
    forgot: false,
    badge: "ACCOUNTS WORKSPACE",
    backLabel: "Back to login",
    backFallback: "/login",
  },
  parent: {
    icon: Users,
    image: "/images/portal-parent.png",
    imageAlt: "Parent mobile dashboard showing child progress rings and family shield illustration",
    title: "Parent Connect — Track Your Child's Progress, Attendance & Fees",
    subtitle: "Stay close to your child's learning with clear attendance, results and fee updates.",
    eyebrow: "PARENT CONNECT",
    endpoint: "/auth/login/parent",
    register: false,
    forgot: true,
    badge: "FAMILY ACCESS",
    backLabel: "Back to portals",
    backFallback: "/login",
  },
  librarian: {
    icon: Library,
    image: "/images/portal-teacher.png",
    imageAlt: "Librarian workspace illustration",
    title: "Librarian Desk — Catalog, Issue, Renew & Fine Management",
    subtitle: "Manage Chetwode Crest Academy's book inventory, active issues, renewals, damage charges, and overdue fines.",
    eyebrow: "LIBRARY WORKSPACE",
    endpoint: "/auth/login/librarian",
    register: false,
    forgot: false,
    badge: "LIBRARIAN ACCESS",
    backLabel: "Back to portals",
    backFallback: "/login",
  },
};

function getToken() {
  return localStorage.getItem("ss_token");
}

function getId(item) {
  return item?.id || item?._id || "";
}

function BrandLogo({ size = 39, variant = "crest", className = "", style = {} }) {
  return <SchoolLogo size={size} variant={variant} className={className} style={style} />;
}

function BackButton({ label = "Back", fallback = "/", onClick, className = "" }) {
  const navigate = useNavigate();
  const handleClick = () => {
    if (onClick) {
      onClick();
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallback, { replace: true });
    }
  };
  return (
    <button type="button" className={`back-btn ${className}`.trim()} onClick={handleClick}>
      <ArrowLeft size={15} />
      <span>{label}</span>
    </button>
  );
}

function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ss_user")); } catch { return null; }
  });
  const [scope, setScope] = useState(() => localStorage.getItem("ss_scope") || "user");
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api.get("/auth/me")
      .then(response => {
        setUser(response.data.user);
        setScope(response.data.scope || "user");
        localStorage.setItem("ss_user", JSON.stringify(response.data.user));
        localStorage.setItem("ss_scope", response.data.scope || "user");
      })
      .catch(() => {
        const portal = portalPath(localStorage.getItem("ss_portal"));
        localStorage.removeItem("ss_token");
        localStorage.removeItem("ss_user");
        localStorage.removeItem("ss_scope");
        localStorage.removeItem("ss_portal");
        setUser(null);
        navigate(portal, { replace: true });
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  useEffect(() => {
    const handler = () => {
      const portal = portalPath(localStorage.getItem("ss_portal"));
      localStorage.removeItem("ss_token");
      localStorage.removeItem("ss_user");
      localStorage.removeItem("ss_scope");
      localStorage.removeItem("ss_portal");
      setUser(null);
      navigate(portal, { replace: true });
    };
    window.addEventListener("ss-unauthorized", handler);
    return () => window.removeEventListener("ss-unauthorized", handler);
  }, [navigate]);

  const login = data => {
    localStorage.setItem("ss_token", data.token);
    localStorage.setItem("ss_user", JSON.stringify(data.user));
    localStorage.setItem("ss_scope", data.scope || "user");
    localStorage.setItem("ss_portal", data.user?.role || "student");
    setUser(data.user);
    setScope(data.scope || "user");
    navigate("/dashboard", { replace: true });
  };

  const logout = () => {
    const portal = portalPath(user?.role);
    localStorage.removeItem("ss_token");
    localStorage.removeItem("ss_user");
    localStorage.removeItem("ss_scope");
    localStorage.removeItem("ss_portal");
    setUser(null);
    setScope("user");
    navigate(portal, { replace: true });
  };

  if (loading) {
    return (
      <div className="loader-screen">
        <BrandLogo size={56} />
        <div className="spinner" />
        <span>Preparing your campus…</span>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="loader-screen"><BrandLogo size={48} /><div className="spinner" /><span>Loading module…</span></div>}>
        <Routes>
          <Route path="/" element={user ? <Workspace user={user} scope={scope} onLogout={logout} setUser={setUser} /> : <SchoolHomePage />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <PortalSelector />} />
          <Route path="/login/admin" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="admin" portal="admin" onLogin={login} />} />
          <Route path="/login/accountant" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="accountant" portal="accountant" onLogin={login} />} />
          <Route path="/login/librarian" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="librarian" portal="librarian" onLogin={login} />} />
          <Route path="/login/teacher" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="teacher" portal="teacher" onLogin={login} />} />
          <Route path="/login/student" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="student" portal="student" onLogin={login} />} />
          <Route path="/login/parent" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="parent" portal="parent" onLogin={login} />} />
          <Route path="/admin/login" element={<Navigate to="/login/admin" replace />} />
          <Route path={adminPortalPath} element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="admin-gate" portal="admin" onLogin={login} />} />
          <Route path="/teacher/login" element={<Navigate to="/login/teacher" replace />} />
          <Route path="/student/login" element={<Navigate to="/login/student" replace />} />
          <Route path="/student/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage key="student-register" portal="student" initialMode="register" onLogin={login} />} />
          <Route path="/parent/login" element={<Navigate to="/login/parent" replace />} />
          <Route path="/librarian/login" element={<Navigate to="/login/librarian" replace />} />
          <Route path="/accountant/login" element={<Navigate to="/login/accountant" replace />} />
          <Route path="/accountant/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage portal="accountant" onLogin={login} />} />
          <Route path="/syllabus" element={<SyllabusPage BrandLogo={BrandLogo} />} />
          <Route path="/toppers" element={<AchievementsPage BrandLogo={BrandLogo} />} />
          <Route path="/notices" element={<NoticeBoardPage BrandLogo={BrandLogo} />} />
          <Route path="/notices/:id" element={<NoticeBoardPage BrandLogo={BrandLogo} />} />
          <Route path="/faculty" element={<FacultyPage BrandLogo={BrandLogo} />} />
          <Route path="/achievements" element={<AchievementsPage BrandLogo={BrandLogo} />} />
          <Route path="/toppers" element={<ToppersPage BrandLogo={BrandLogo} user={user} />} />
          <Route path="/syllabus" element={<SyllabusPage BrandLogo={BrandLogo} user={user} />} />
          <Route path="/disclosure" element={<DisclosurePage BrandLogo={BrandLogo} />} />
          <Route path="/verify-id/:cardCode" element={<VerifyIdPage BrandLogo={BrandLogo} />} />
          <Route path="/admission" element={<AdmissionPage />} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/dashboard/*" element={user ? <Workspace user={user} scope={scope} onLogout={logout} setUser={setUser} /> : <Navigate to="/login" replace />} />
          <Route path="*" element={user ? <Workspace user={user} scope={scope} onLogout={logout} setUser={setUser} /> : <NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

function SchoolHomePage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState(null);
  const [publicNotices, setPublicNotices] = useState([]);
  useEffect(() => {
    api.get("/home/summary")
      .then(res => {
        setSummary(res.data);
        setPublicNotices(Array.isArray(res.data?.publicNotices) ? res.data.publicNotices : []);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    const onKeyDown = event => {
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        navigate(adminPortalPath);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  const liveCounts = summary?.counts || {};
  const info = summary?.schoolInfo || {};
  const tickerNotices = summary?.tickerNotices || [];
  const homeAchievements = summary?.achievements || [];
  const upcomingEvents = summary?.upcomingEvents || [];

  const stats = [
    [liveCounts.students ?? "280+", "Enrolled Students"],
    [liveCounts.teachers ?? "26+", "Qualified Faculty"],
    [liveCounts.classes ?? "14", "Classes (JKG–12)"],
    [liveCounts.busRoutes ?? "4", "Active Bus Routes"],
    [liveCounts.libraryBooks ?? "16+", "Library Titles"],
    [liveCounts.achievements ?? "9+", "Awards Won"],
  ];

  const facilities = [
    [Sparkles, "Smart Classrooms", "Interactive digital boards, high-speed campus Wi-Fi, and spacious climate-controlled learning spaces."],
    [FlaskConical, "Science & Robotics Labs", "Fully equipped Physics, Chemistry, Biology, Computer Science, and STEM robotics laboratories."],
    [Library, "Digital Library", "Over 15,000 curated books, journals, e-learning stations, and quiet reading rooms for every grade."],
    [Trophy, "Sports Complex", "Dedicated grounds for cricket, football, basketball, badminton, athletics, and indoor games."],
    [Bus, "GPS School Transport", "Safe, route-tracked school buses covering major city zones with trained attendants."],
    [HeartPulse, "Health & Safety", "On-campus medical room, full CCTV surveillance, fire-safety compliance, and secure entry gates."],
  ];

  const programs = [
    ["PRE-PRIMARY", "JKG – SKG", "Play-based foundational literacy, numeracy, art, music, and early social habits."],
    ["PRIMARY WING", "Grades 1 – 5", "Activity-based foundational learning across English, Maths, EVS, Hindi/Sanskrit, and Art."],
    ["MIDDLE SCHOOL", "Grades 6 – 8", "Concept mastery across Sciences, Mathematics, Languages, Computing, and clubs."],
    ["SECONDARY", "Grades 9 – 10", "Board-exam readiness with lab practicals, weekly assessments, and mentoring."],
    ["SENIOR SECONDARY", "Grades 11 – 12", "Specialized Science, Commerce, and Arts streams for university & career readiness."],
  ];

  const faculty = [
    ["Dr. Meera Patel", "Principal · Ph.D. Education", "22+ years leading academic excellence and holistic school culture."],
    ["Prof. Rohan Deshmukh", "Head of Sciences", "M.Sc. Physics · Mentors Olympiad & STEM innovation programs."],
    ["Mrs. Kavita Nair", "Senior Mathematics Lead", "M.Sc. Mathematics · Known for practical, stress-free problem solving."],
    ["Mr. Arjun Verma", "Dean of Student Life", "Oversees sports, student councils, discipline, and parent connect."],
  ];

  return (
    <div className="school-site">
      {tickerNotices.length > 0 && (
        <div className="site-ticker">
          <div className="site-container site-ticker-inner">
            <span className="ticker-pill">LIVE</span>
            <div className="ticker-items">
              {tickerNotices.map(n => (
                <Link key={n._id} to={`/notices/${n._id}`}>{n.title}</Link>
              ))}
            </div>
          </div>
        </div>
      )}
      <header className="site-nav">
        <Link to="/" className="brand-lockup brand-link" title="Chetwode Crest Academy Home">
          <img src="/logo-horizontal.png" alt="Chetwode Crest Academy" className="nav-h-logo" />
          <span className="nav-brand-name">Chetwode Crest <em className="brand-dot" style={{ fontStyle: "normal" }}>Academy</em></span>
        </Link>
        <nav className="site-links">
          <a href="#about">About</a>
          <a href="#academics">Academics</a>
          <Link to="/syllabus">Syllabus</Link>
          <Link to="/faculty">Faculty</Link>
          <Link to="/achievements">Achievements</Link>
          <Link to="/toppers">Toppers</Link>
          <Link to="/syllabus">Syllabus</Link>
          <Link to="/disclosure">Disclosure</Link>
          <Link to="/notices">Notices</Link>
          <a href="#contact">Contact</a>
        </nav>
        <div className="site-nav-actions">
          <ThemeToggle />
          <Link to="/admission" className="outline-btn">Admissions</Link>
          <Link to="/login" className="primary-btn">Portal Sign In <ArrowUpRight size={15} /></Link>
        </div>
      </header>

      <section className="site-hero">
        <div className="site-hero-inner">
          <div className="site-hero-copy">
            <div className="site-badge"><Award size={14} /> {info.admissionsOpen === false ? "ADMISSIONS CLOSED" : "ADMISSIONS OPEN 2026–27"} · CHETWODE CREST ACADEMY</div>
            <h1>Where curiosity grows into <em>lifelong excellence.</em></h1>
            <p>
              A modern K–12 campus powered by SchoolSphere ERP — blending strong academics, world-class facilities,
              and real-time connection between teachers, students, and parents.
            </p>
            <div className="site-hero-ctas">
              <Link to="/admission" className="primary-btn site-btn-lg">Apply for Admission <ArrowUpRight size={16} /></Link>
              <Link to="/login" className="outline-btn site-btn-lg">Open Campus Portals</Link>
            </div>
            <div className="site-stats">
              {stats.map(([num, label]) => (
                <div key={label}>
                  <strong>{num}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="site-hero-card">
            <img src="/images/portal-teacher.png" alt="Chetwode Crest Academy campus" loading="lazy" />
            <div className="site-hero-float">
              <div className="site-float-icon"><ShieldCheck size={18} /></div>
              <div>
                <b>Admissions Open 2026–27</b>
                <small>Grades 1–12 · Limited seats available</small>
              </div>
              <span className="live-dot" />
            </div>
          </div>
        </div>
      </section>

      <div className="site-trust-strip">
        <div className="site-container site-trust-inner">
          <span><ShieldCheck size={14} /> Affiliated to {info.board?.split(" ")[0] || "CBSE"}</span>
          <span><GraduationCap size={14} /> JKG to Class 12</span>
          <span><BookOpen size={14} /> {info.medium || "English"} Medium</span>
          <span><Award size={14} /> Safe CCTV Campus</span>
          <Link to="/disclosure" style={{ color: "#4338ca", fontWeight: 800 }}>Code: {info.schoolCode || "10842"} · Disclosure →</Link>
        </div>
      </div>

      <section id="about" className="site-section site-section-alt">
        <div className="site-container">
          <div className="site-sec-head">
            <div className="eyebrow">ABOUT OUR SCHOOL</div>
            <h2>Built for confident learners and caring families.</h2>
            <p>Chetwode Crest Academy provides a safe, inclusive, and future-ready environment where every child is known, challenged, and supported.</p>
          </div>
          <div className="site-about-grid">
            <div className="site-about-card">
              <div className="site-card-icon"><Building2 size={21} /></div>
              <h3>Our Vision</h3>
              <p>To nurture compassionate, critical-thinking citizens equipped with knowledge, integrity, and creativity for a changing world.</p>
            </div>
            <div className="site-about-card">
              <div className="site-card-icon"><BookOpen size={21} /></div>
              <h3>Our Mission</h3>
              <p>Deliver balanced academics, experiential learning, athletics, and digital transparency through our connected SchoolSphere ERP.</p>
            </div>
            <div className="site-about-card">
              <div className="site-card-icon"><Users size={21} /></div>
              <h3>Parent Partnership</h3>
              <p>Real-time attendance alerts, published report cards, study resources, and transparent fee receipts keep families informed every day.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="facilities" className="site-section">
        <div className="site-container">
          <div className="site-sec-head">
            <div className="eyebrow">CAMPUS FACILITIES</div>
            <h2>Everything students need to thrive.</h2>
            <p>Thoughtfully designed infrastructure supporting academics, innovation, sports, and student wellbeing.</p>
          </div>
          <div className="site-facilities-grid">
            {facilities.map(([Icon, title, desc]) => (
              <div key={title} className="site-facility-card">
                <div className="site-card-icon"><Icon size={21} /></div>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="academics" className="site-section site-section-alt">
        <div className="site-container">
          <div className="site-sec-head">
            <div className="eyebrow">ACADEMIC PROGRAMS</div>
            <h2>Structured growth from Grade 1 to Grade 12.</h2>
            <p>A progressive curriculum blending strong conceptual foundations with practical skills and personal mentorship.</p>
          </div>
          <div className="site-programs-grid">
            {programs.map(([tag, grade, desc]) => (
              <div key={tag} className="site-program-card">
                <span className="site-program-tag">{tag}</span>
                <h3>{grade}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="faculty" className="site-section">
        <div className="site-container">
          <div className="site-sec-head">
            <div className="eyebrow">LEADERSHIP & FACULTY</div>
            <h2>Guided by dedicated educators.</h2>
            <p>Experienced mentors committed to academic rigor, curiosity, and personal care for every student.</p>
          </div>
          <div className="site-faculty-grid">
            {faculty.map(([name, role, bio]) => (
              <div key={name} className="site-faculty-card">
                <div className="site-faculty-avatar">{name.split(" ").slice(-1)[0][0]}</div>
                <h3>{name}</h3>
                <span className="site-faculty-role">{role}</span>
                <p>{bio}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section" id="hall-of-fame">
        <div className="site-container">
          <div className="site-sec-head" style={{ marginBottom: 28 }}>
            <div className="eyebrow">HALL OF FAME</div>
            <h2>Achievements & Milestones</h2>
            <p>Celebrating excellence in academics, Olympiads, sports, culture, and campus innovation.</p>
          </div>
          {homeAchievements.length > 0 && (
            <div className="site-facilities-grid">
              {homeAchievements.map(a => (
                <article key={a._id} className="site-facility-card">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
                    <span className="nbc-cat">{a.category}</span>
                    <span className="nbc-aud">{a.year}</span>
                  </div>
                  <h3>{a.title}</h3>
                  <p style={{ fontWeight: 700, color: "#4338ca", marginBottom: 6 }}>{a.position} · {a.studentOrTeamName}</p>
                  <p>{a.description}</p>
                </article>
              ))}
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap", marginTop: 22 }}>
            <Link to="/toppers" className="primary-btn site-btn-lg"><Trophy size={15} /> Our Toppers &amp; Hall of Fame</Link>
            <Link to="/syllabus" className="outline-btn site-btn-lg"><BookOpen size={15} /> Syllabus &amp; Revision PDFs</Link>
            <Link to="/achievements" className="outline-btn site-btn-lg">View All Achievements <ArrowUpRight size={15} /></Link>
          </div>
        </div>
      </section>

      <section className="site-section site-section-alt" id="notices-preview">
        <div className="site-container">
          <div className="lh-builder-grid">
            <div>
              <div style={{ marginBottom: 18 }}>
                <div className="eyebrow">OFFICIAL BULLETIN</div>
                <h2 style={{ margin: "6px 0 6px" }}>Latest Public Notices</h2>
              </div>
              {publicNotices.length ? (
                <div className="home-notices-list" style={{ margin: 0, maxWidth: "none" }}>
                  {publicNotices.map(item => (
                    <Link key={item._id} to={`/notices/${item._id}`} className="home-notice-row">
                      <span className="nbc-cat">{item.category || "General"}</span>
                      <div className="hnr-main">
                        <b>{item.title}</b>
                        <small>{item.refNo || "SA/NOTICE"} · {new Date(item.publishedAt || item.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</small>
                      </div>
                      <ArrowUpRight size={16} />
                    </Link>
                  ))}
                </div>
              ) : (
                <p style={{ color: "#64748b", fontSize: 13 }}>No public notices published yet.</p>
              )}
              <div style={{ marginTop: 16 }}>
                <Link to="/notices" className="outline-btn">View All Notices <ArrowUpRight size={14} /></Link>
              </div>
            </div>
            <div>
              <div style={{ marginBottom: 18 }}>
                <div className="eyebrow">CAMPUS CALENDAR</div>
                <h2 style={{ margin: "6px 0 6px" }}>Upcoming PTMs & Events</h2>
              </div>
              <div className="home-notices-list" style={{ margin: 0, maxWidth: "none" }}>
                {upcomingEvents.length ? upcomingEvents.map(ev => (
                  <div key={ev._id} className="home-notice-row">
                    <span className="nbc-pin">{ev.date}</span>
                    <div className="hnr-main">
                      <b>{ev.title}</b>
                      <small>Class {ev.className} · {ev.startTime} · {ev.roomOrLink}</small>
                    </div>
                  </div>
                )) : <p style={{ color: "#64748b", fontSize: 13 }}>Upcoming events will appear here.</p>}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="site-cta">
        <div className="site-container site-cta-inner">
          <div>
            <div className="eyebrow" style={{ color: "#c4b5fd" }}>ADMISSIONS 2026–27</div>
            <h2>Ready to join Chetwode Crest Academy?</h2>
            <p>Submit a quick enquiry online and our admissions desk will reach out with campus tour dates and fee details.</p>
          </div>
          <div className="site-hero-ctas">
            <Link to="/admission" className="banner-btn site-btn-lg">Start Admission Enquiry <ArrowUpRight size={16} /></Link>
            <Link to="/student/login" className="site-ghost-btn site-btn-lg">Student Hub</Link>
          </div>
        </div>
      </section>

      <footer id="contact" className="site-footer">
        <div className="site-container site-footer-grid">
          <div>
            <div className="brand-lockup" style={{ color: "#fff" }}>
              <BrandLogo size={36} />
              <span>SchoolSphere<span className="brand-dot">.</span></span>
            </div>
            <p className="site-footer-desc">
              Chetwode Crest Academy — powered by SchoolSphere ERP. A unified digital campus for students, faculty, and parents.
            </p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <Link to="/syllabus">Syllabus PDFs</Link>
            <Link to="/faculty">Faculty Directory</Link>
            <Link to="/achievements">Achievements</Link>
            <Link to="/toppers">Toppers &amp; Hall of Fame</Link>
            <Link to="/syllabus">Syllabus &amp; Revision PDFs</Link>
            <Link to="/disclosure">Public Disclosure</Link>
            <Link to="/notices">Notice Board</Link>
            <Link to="/admission">Admissions</Link>
            <Link to="/login">Portal Sign In</Link>
          </div>
          <div>
            <h4>Contact Us</h4>
            <p><MapPin size={14} /> Sahastradhara Road, Near Kulhan, Dehradun, Uttarakhand – 248001</p>
            <p><Phone size={14} /> +91 135 278 4500</p>
            <p><Mail size={14} /> school@amardip.me</p>
            <p><Clock size={14} /> Mon – Sat · 8:00 AM – 3:30 PM</p>
          </div>
        </div>
        <div className="site-footer-bottom">
          © {new Date().getFullYear()} Chetwode Crest Academy · SchoolSphere ERP · One connected <Link to={adminPortalPath} style={{ color: "inherit", textDecoration: "none" }}>campus</Link>
        </div>
      </footer>
    </div>
  );
}

function PortalSelector() {
  const roleCards = [
    { key: "admin", to: "/login/admin", label: "Admin / Principal", desc: "Executive oversight, approvals & school settings", icon: ShieldCheck, accent: "navy" },
    { key: "accountant", to: "/login/accountant", label: "Accountant", desc: "Fee counter, receipts, ledger & staff payroll", icon: Wallet, accent: "gold" },
    { key: "librarian", to: "/login/librarian", label: "Librarian", desc: "Catalog, issue/return, renewals & overdue fines", icon: Library, accent: "maroon" },
    { key: "teacher", to: "/login/teacher", label: "Teacher", desc: "Attendance, grading, timetable & live classes", icon: BookOpen, accent: "navy" },
    { key: "student", to: "/login/student", label: "Student", desc: "Timetable, results, quizzes, notes & fees", icon: GraduationCap, accent: "gold" },
    { key: "parent", to: "/login/parent", label: "Parent", desc: "Child progress, teachers, fees & TC requests", icon: Users, accent: "maroon" },
  ];

  return (
    <div className="login-split-shell">
      <aside className="login-brand-panel">
        <div className="login-brand-top">
          <Link to="/" className="brand-lockup brand-link login-logo-link" title="Back to Chetwode Crest Academy Home">
            <img
              src="/logo-horizontal.png"
              alt="Chetwode Crest Academy — Vidya · Anushasan · Seva"
              className="portal-h-logo"
            />
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ThemeToggle />
            <Link to="/" className="login-home-back">
            <ArrowLeft size={14} /> Back to Home
          </Link>
          </div>
        </div>

        <div className="login-brand-hero">
          <span className="login-ay-badge">Academic Year 2026–27 · Dehradun</span>
          <h1>Chetwode Crest Academy<br /><em>Vidya · Anushasan · Seva</em></h1>
          <p>Select your dedicated campus portal to sign in securely with strict role-based isolation.</p>

          <div className="login-highlights">
            <div><CheckCircle2 size={15} /><span>6 Isolated Portals</span></div>
            <div><CheckCircle2 size={15} /><span>CBSE Aligned</span></div>
            <div><CheckCircle2 size={15} /><span>KG–12 Full ERP</span></div>
          </div>
        </div>

        <div className="login-brand-foot">
          <span>© {new Date().getFullYear()} Chetwode Crest Academy · SchoolSphere ERP</span>
          <Link to="/admission">Admission Enquiry →</Link>
        </div>
      </aside>

      <main className="login-form-panel">
        <div className="login-card portal-selector-card">
          <div className="login-mobile-nav">
            <Link to="/" className="login-mobile-brand" title="Back to Chetwode Crest Academy Home">
              <img
                src="/logo-horizontal.png"
                alt="Chetwode Crest Academy"
                className="portal-h-logo-sm"
              />
            </Link>
            <Link to="/" className="login-mobile-home"><ArrowLeft size={13} /> Home</Link>
          </div>

          <div className="eyebrow">CAMPUS PORTALS</div>
          <h2>Choose your portal</h2>
          <p className="muted" style={{ marginBottom: 18 }}>
            Each role has its own dedicated sign-in page for clean, secure access.
          </p>

          <div className="role-portal-grid">
            {roleCards.map(item => {
              const Icon = item.icon;
              return (
                <Link key={item.key} to={item.to} className={`role-portal-card accent-${item.accent}`}>
                  <span className="role-portal-icon"><Icon size={20} /></span>
                  <b>{item.label}</b>
                  <small>{item.desc}</small>
                  <span className="role-portal-cta">Sign in <ArrowUpRight size={13} /></span>
                </Link>
              );
            })}
          </div>

          <div className="portal-selector-foot">
            <Link to="/" className="portal-back-link"><ArrowLeft size={14} /> Back to Home</Link>
            <Link to="/student/register" className="login-reg-link">New student registration →</Link>
          </div>
          <div className="security-note"><ShieldCheck size={14} /> Strict 6-role isolation · Dedicated portal per role</div>
        </div>
      </main>
    </div>
  );
}

function PortalArt({ config, portal }) {
  const Icon = config.icon;
  return (
    <div className="auth-art cca-auth-art">
      <div className="orb orb-one" /><div className="orb orb-two" />
      <img src="/logo-crest.png" alt="" className="cca-art-watermark" aria-hidden="true" />
      <div className="art-content">
        <Link to="/" className="brand-lockup brand-link cca-art-brand" style={{ color: "inherit", textDecoration: "none" }} title="Back to Chetwode Crest Academy Home">
          <img
            src="/logo-horizontal.png"
            alt="Chetwode Crest Academy — Vidya · Anushasan · Seva"
            className="portal-h-logo"
          />
          <div className="cca-art-brand-text">
            <strong>Chetwode Crest Academy</strong>
            <span>Vidya · Anushasan · Seva</span>
          </div>
        </Link>
        <div className="cca-art-highlights">
          <span className="cca-pill">AY 2026–27 · Dehradun</span>
          <span className="cca-pill">CBSE · ICSE · Cambridge</span>
        </div>
        <div className="eyebrow">{config.eyebrow}</div>
        <h1>{config.title}</h1>
        <p>{config.subtitle}</p>
        <div className="art-stats">
          <div><strong>{portal === "admin" ? "01" : "JKG–12"}</strong><span>{portal === "admin" ? "Command Control" : "Academic Wings"}</span></div>
          <div><strong>{portal === "accountant" ? "100%" : "24/7"}</strong><span>{portal === "accountant" ? "Ledger Synced" : "Campus Connected"}</span></div>
          <div><strong>Live</strong><span>Real-Time ERP</span></div>
        </div>
        <div className={`floating-card floating-${portal}`}>
          <div className="floating-icon">{portal === "admin" ? <LockKeyhole size={17} /> : <Icon size={17} />}</div>
          <div><b>{config.badge}</b><small>{portal === "admin" ? "Verified access only" : "Role-isolated sign-in"}</small></div>
          <span className="live-dot" />
        </div>
      </div>
    </div>
  );
}

function AuthPage({ portal, onLogin, initialMode = "login" }) {
  const navigate = useNavigate();
  const config = portals[portal];
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: "", email: "", password: "", otp: "", accessKey: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setForm({ name: "", email: "", password: "", otp: "", accessKey: "" });
    setNotice("");
    setError("");
    setShow(false);
  }, [initialMode, portal]);

  const change = event => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (mode === "login") {
        const body = portal === "admin"
          ? { email: form.email.trim(), password: form.password, accessKey: form.accessKey }
          : { email: form.email.trim(), password: form.password };
        const response = await api.post(config.endpoint, body);
        const loggedRole = response.data?.scope === "admin" ? "admin" : response.data?.user?.role;
        if (loggedRole && loggedRole !== portal) {
          setError(`This account belongs to the ${loggedRole.toUpperCase()} role. Please sign in through the ${loggedRole} portal instead.`);
          setBusy(false);
          return;
        }
        onLogin(response.data);
      }
      if (mode === "register") {
        const response = await api.post("/auth/register", {
          name: form.name,
          email: form.email.trim(),
          password: form.password,
        });
        onLogin(response.data);
      }
      if (mode === "forgot") {
        const response = await api.post("/auth/forgot-password", { email: form.email.trim() });
        setNotice(response.data.message);
        setMode("reset");
      }
      if (mode === "reset") {
        const response = await api.post("/auth/reset-password", {
          email: form.email.trim(),
          otp: form.otp,
          password: form.password,
        });
        setNotice(response.data.message);
        setForm(previous => ({ ...previous, password: "", otp: "" }));
        setMode("login");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password for this role portal.");
    } finally {
      setBusy(false);
    }
  }

  const modeLabel = mode === "login" ? "WELCOME BACK" : mode === "register" ? "YOUR NEXT CHAPTER" : "ACCOUNT RECOVERY";
  const heading = mode === "login" ? config.title : mode === "register" ? "Create your student account" : mode === "forgot" ? "Reset your password" : "Choose a new password";
  const description = mode === "login" ? config.subtitle : mode === "register" ? "Student accounts can be created here. Verification can wait until you are ready." : "We will guide you through a secure reset.";

  const handleBack = () => {
    if (mode === "forgot" || mode === "reset") {
      setMode("login");
      setNotice("");
      setError("");
      return;
    }
    if (mode === "register" && portal === "student") {
      navigate("/login/student");
      return;
    }
    navigate("/login");
  };

  const backLabel = mode === "forgot" || mode === "reset"
    ? "Back to sign in"
    : mode === "register"
      ? "Back to student sign in"
      : "Choose another role";

  return (
    <div className={`auth-shell portal-${portal}`}>
      <PortalArt config={config} portal={portal} />
      <div className="auth-panel">
        <div className="auth-top-bar">
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <BackButton label={backLabel} fallback="/login" onClick={handleBack} />
            <Link to="/" className="back-btn" style={{ textDecoration: "none" }}>
              <ArrowLeft size={14} /> Back to Home
            </Link>
          </div>
          <Link to="/" className="mobile-brand brand-lockup" style={{ textDecoration: "none" }} title="Back to Chetwode Crest Academy Home">
            <img
              src="/logo-horizontal.png"
              alt="Chetwode Crest Academy"
              className="portal-h-logo-sm"
            />
          </Link>
        </div>
        <div className="mobile-portal-banner">
          <img src={config.image} alt={config.imageAlt} />
        </div>
        <div className="auth-card">
          <div className="eyebrow">{modeLabel}</div>
          <h2>{heading}</h2>
          <p className="muted">{description}</p>
          {notice && <div className="notice success" role="status">{notice}</div>}
          {error && <div className="notice error" role="alert">{error}</div>}
          <form onSubmit={submit} className="auth-form" autoComplete="off">
            {mode === "register" && (
              <Field
                label="Full name"
                name="name"
                value={form.name}
                onChange={change}
                placeholder="Your full name"
                autoComplete="name"
                required
              />
            )}
            <Field
              label="Email address"
              name="email"
              type="email"
              value={form.email}
              onChange={change}
              placeholder="name@amardip.me"
              autoComplete="email"
              required
            />
            {["login", "register"].includes(mode) && (
              <PasswordField
                label="Password"
                name="password"
                value={form.password}
                onChange={change}
                show={show}
                toggle={() => setShow(previous => !previous)}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
              />
            )}
            {portal === "admin" && mode === "login" && (
              <Field
                label="Admin security key (if configured)"
                name="accessKey"
                type="password"
                value={form.accessKey}
                onChange={change}
                placeholder="Leave blank if not set on server"
                autoComplete="off"
              />
            )}
            {mode === "reset" && (
              <>
                <Field
                  label="Email OTP"
                  name="otp"
                  value={form.otp}
                  onChange={change}
                  placeholder="6-digit code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
                <PasswordField
                  label="New password"
                  name="password"
                  value={form.password}
                  onChange={change}
                  show={show}
                  toggle={() => setShow(previous => !previous)}
                  autoComplete="new-password"
                />
              </>
            )}
            <button type="submit" className="primary-btn full" disabled={busy}>
              {busy ? (
                <><span className="tiny-spinner" /> Please wait…</>
              ) : (
                <>
                  {mode === "login" ? "Sign in" : mode === "register" ? "Create account" : mode === "forgot" ? "Send reset code" : "Reset password"}
                  <ArrowUpRight size={17} />
                </>
              )}
            </button>
          </form>
          {config.forgot && mode === "login" && (
            <button type="button" className="text-btn centered" onClick={() => { setMode("forgot"); setNotice(""); setError(""); }}>
              Forgot password?
            </button>
          )}
          {config.forgot && mode === "forgot" && (
            <button type="button" className="text-btn centered" onClick={() => { setMode("reset"); setError(""); }}>
              I already have a code
            </button>
          )}
          {config.register && mode !== "forgot" && mode !== "reset" && (
            <div className="auth-switch">
              {mode === "register" ? "Already have an account?" : "New to SchoolSphere?"}
              <button
                type="button"
                onClick={() => {
                  const next = mode === "register" ? "/student/login" : "/student/register";
                  navigate(next);
                }}
              >
                {mode === "register" ? "Sign in" : "Create student account"}
              </button>
            </div>
          )}
          <div className="security-note"><ShieldCheck size={15} /> Protected sign-in · Role-based access</div>
        </div>
        <div className="auth-footer">© {new Date().getFullYear()} SchoolSphere ERP <span>{config.badge.toLowerCase()}</span></div>
      </div>
    </div>
  );
}

function Workspace({ user, scope, onLogout, setUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const [socketReady, setSocketReady] = useState(false);
  const [toast, setToast] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const commandInputRef = useRef(null);
  const bellRef = useRef(null);

  const nav = navByRole[user.role] || navByRole.student;
  const socket = useMemo(() => io(socketUrl, { auth: { token: getToken() }, autoConnect: true }), []);

  const segments = location.pathname.replace(/^\/+/, "").split("/").filter(Boolean);
  const rawPath = segments[0] === "dashboard" ? (segments[1] || "dashboard") : (segments[0] || "dashboard");
  const allowedKeys = new Set(nav.map(([, key]) => key));
  const current = allowedKeys.has(rawPath) ? rawPath : "dashboard";
  const currentNavEntry = nav.find(([, key]) => key === current) || nav[0];
  const page = currentNavEntry ? currentNavEntry[0] : "Overview";

  const goToKey = useCallback(key => {
    setMobileNav(false);
    setBellOpen(false);
    navigate(key === "dashboard" ? "/dashboard" : `/${key}`);
  }, [navigate]);

  const goToLabel = useCallback(label => {
    const entry = nav.find(([entryLabel]) => entryLabel === label);
    goToKey(entry ? entry[1] : "dashboard");
  }, [goToKey, nav]);

  const loadNotifications = useCallback(() => {
    api.get("/notifications")
      .then(response => {
        const list = Array.isArray(response.data) ? response.data : [];
        setNotifications(list);
        setUnread(list.filter(notification => !notification.read).length);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadNotifications();
    const refreshHandler = () => loadNotifications();
    socket.on("connect", () => setSocketReady(true));
    socket.on("disconnect", () => setSocketReady(false));
    socket.on("data:changed", payload => window.dispatchEvent(new CustomEvent("ss-refresh", { detail: payload })));
    socket.on("notification:new", loadNotifications);
    socket.on("announcement:new", announcement => {
      setToast(`New announcement: ${announcement.title}`);
      loadNotifications();
      setTimeout(() => setToast(""), 4500);
    });
    window.addEventListener("ss-refresh", refreshHandler);
    return () => {
      window.removeEventListener("ss-refresh", refreshHandler);
      socket.disconnect();
    };
  }, [loadNotifications, socket]);

  useEffect(() => {
    const onKeyDown = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
        setTimeout(() => commandInputRef.current?.focus(), 0);
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setBellOpen(false);
        setPreviewDoc(null);
      }
    };
    const onClickOutside = event => {
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setBellOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const markRead = async id => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(previous => previous.map(notification => notification._id === id ? { ...notification, read: true } : notification));
      setUnread(previous => Math.max(0, previous - 1));
    } catch { return; }
  };

  const markAllRead = async () => {
    await Promise.all(
      notifications
        .filter(notification => !notification.read)
        .map(notification => api.patch(`/notifications/${notification._id}/read`).catch(() => null)),
    );
    setNotifications(previous => previous.map(notification => ({ ...notification, read: true })));
    setUnread(0);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`} aria-label="Workspace navigation">
        <div className="side-brand">
          <Link to="/" className="brand-home-btn" style={{ textDecoration: "none", color: "inherit" }} title="Go to Home Page">
            <img src="/logo-horizontal.png" alt="Chetwode Crest Academy" className="side-h-logo" />
            <div><b>Chetwode Crest</b><small>VIDYA · ANUSHASAN · SEVA</small></div>
          </Link>
          <button type="button" className="mobile-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={20} /></button>
        </div>
        <div className="school-switch">
          <div className="school-avatar" style={{ background: "#0f2140", color: "#d4af37", border: "1px solid #d4af37" }}>CCA</div>
          <div><b>Chetwode Crest Academy</b><small>Vidya · Anushasan · Seva</small></div>
          <span className="switch-caret" aria-hidden="true">⌄</span>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="side-nav">
          {nav.map(([label, key]) => {
            const Icon = icons[label] || LayoutDashboard;
            return (
              <button
                type="button"
                key={key}
                className={`nav-item ${current === key ? "active" : ""}`}
                aria-current={current === key ? "page" : undefined}
                onClick={() => goToKey(key)}
              >
                <Icon size={18} />
                <span>{label}</span>
                {key === "chat" && <span className="nav-live" />}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={17} /></div>
            <b>Need a hand?</b>
            <p>Explore your workspace and make the most of your day.</p>
            <button type="button" onClick={() => goToKey("profile")}>Account settings <ArrowUpRight size={14} /></button>
          </div>
          <button type="button" className="nav-item logout" onClick={() => setConfirmLogout(true)}><LogOut size={18} /><span>Sign out</span></button>
          <button type="button" className="user-mini" onClick={() => goToKey("profile")}>
            <div className="avatar">{user.name?.slice(0, 1).toUpperCase() || "U"}</div>
            <div className="user-mini-info">
              <b>{user.name}</b>
              <small>{user.role}{scope === "admin" ? " · admin" : ""}</small>
            </div>
            <span className="online-dot" />
          </button>
        </div>
      </aside>
      {mobileNav && <div className="nav-backdrop" onClick={() => setMobileNav(false)} />}
      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button type="button" className="menu-button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={21} /></button>
            <div className="breadcrumb">
              <button type="button" className="breadcrumb-home" onClick={() => goToKey("dashboard")}>Dashboard</button>
              {current !== "dashboard" && <><span>/</span><b>{page}</b></>}
            </div>
          </div>
          <div className="top-actions">
            <ThemeToggle />
            <div className="search-box">
              <Search size={17} />
              <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search workspace…" aria-label="Search workspace" />
              <kbd>⌘ K</kbd>
            </div>
            <div className="notification-wrap" ref={bellRef}>
              <button
                type="button"
                className="icon-button notification-button"
                title="Notifications"
                aria-label="Notifications"
                aria-expanded={bellOpen}
                onClick={() => setBellOpen(open => !open)}
              >
                <Bell size={19} />
                {unread > 0 && <span className="notification-badge">{unread}</span>}
              </button>
              {bellOpen && (
                <div className="notification-panel">
                  <div className="notification-head">
                    <b>Notifications</b>
                    <button type="button" className="text-btn" onClick={markAllRead} disabled={!unread}>Mark all read</button>
                  </div>
                  {notifications.length ? notifications.slice(0, 8).map(notification => (
                    <button type="button" key={notification._id} className={`notification-row ${notification.read ? "read" : ""}`} onClick={() => markRead(notification._id)}>
                      <span className="notification-dot" />
                      <div>
                        <b>{notification.title}</b>
                        <p>{notification.message}</p>
                        <small>{new Date(notification.createdAt).toLocaleString()}</small>
                      </div>
                    </button>
                  )) : (
                    <div className="notification-empty">No notifications yet.</div>
                  )}
                  <button type="button" className="notification-footer" onClick={() => goToKey("announcements")}>
                    View announcements <ArrowUpRight size={13} />
                  </button>
                </div>
              )}
            </div>
            <div className="top-divider" />
            <button type="button" className="top-profile" onClick={() => goToKey("profile")} title="Open Profile">
              <div className="avatar small">{user.name?.slice(0, 1).toUpperCase() || "U"}</div>
              <div><b>{user.name}</b><small>{user.role}</small></div>
            </button>
            <button type="button" className="icon-button" onClick={() => setConfirmLogout(true)} title="Sign out" aria-label="Sign out">
              <LogOut size={16} />
            </button>
          </div>
        </header>
        <div className="page-scroll">
          <AnimatePresence mode="wait">
            <motion.div key={current} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.2 }}>
              {current === "dashboard" && user.role === "librarian" ? (
                <LibraryPage user={user} />
              ) : user.role === "accountant" && ["dashboard", "fees-counter", "dues", "ledger", "payroll", "tc-clearance", "bank"].includes(current) ? (
                <AccountantPage
                  user={user}
                  initialTab={
                    current === "fees-counter"
                      ? "fees"
                      : current === "tc-clearance"
                        ? "tc"
                        : current === "dashboard"
                          ? "overview"
                          : current
                  }
                />
              ) : current === "dashboard" ? (
                <Dashboard user={user} setPage={goToLabel} goToKey={goToKey} />
              ) : current === "child-overview" ? (
                <ChildOverviewPage user={user} goToKey={goToKey} />
              ) : current === "quizzes" ? (
                <QuizzesPage user={user} />
              ) : current === "virtual-classes" ? (
                <VirtualClassesPage user={user} />
              ) : current === "finance" ? (
                <FinancePage user={user} />
              ) : current === "letterhead" ? (
                <LetterheadPage user={user} />
              ) : current === "idcards" ? (
                <IdCardPage user={user} />
              ) : current === "transport" ? (
                <TransportPage user={user} />
              ) : current === "ptm" ? (
                <PtmGrievancePage user={user} />
              ) : current === "exams" ? (
                <ExamsPage user={user} />
              ) : current === "library" ? (
                <LibraryPage user={user} />
              ) : current === "admintools" ? (
                <AdminToolsPage user={user} />
              ) : (
                <ModulePage
                  page={current}
                  user={user}
                  scope={scope}
                  setUser={setUser}
                  socket={socket}
                  search={search}
                  goToKey={goToKey}
                  onPreview={setPreviewDoc}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <footer className="statusbar">
          <span><i className={socketReady ? "status-live" : "status-off"} />{socketReady ? "Real-time connection active" : "Connecting to real-time service"}</span>
          <span>SchoolSphere <b>v1.0</b></span>
        </footer>
      </main>

      {commandOpen && (
        <div className="command-backdrop" onMouseDown={() => setCommandOpen(false)}>
          <div className="command-palette" role="dialog" aria-modal="true" aria-label="Quick navigation" onMouseDown={event => event.stopPropagation()}>
            <div className="command-search">
              <Search size={17} />
              <input ref={commandInputRef} value={commandQuery} onChange={event => setCommandQuery(event.target.value)} placeholder="Jump to a page or filter records…" />
              <button type="button" className="icon-button" onClick={() => setCommandOpen(false)} aria-label="Close search"><X size={16} /></button>
            </div>
            <div className="command-section">PAGES</div>
            <div className="command-list">
              {nav.filter(([label]) => label.toLowerCase().includes(commandQuery.toLowerCase())).map(([label, key]) => {
                const Icon = icons[label] || LayoutDashboard;
                return (
                  <button type="button" key={key} onClick={() => { goToKey(key); setCommandOpen(false); setCommandQuery(""); }}>
                    <Icon size={15} /><span>{label}</span><kbd>↵</kbd>
                  </button>
                );
              })}
            </div>
            <button type="button" className="command-filter" onClick={() => { setSearch(commandQuery); setCommandOpen(false); }}>
              <Search size={15} /> Filter visible records by “{commandQuery || "…"}”
            </button>
            <div className="command-hint">Esc to close · ⌘K / Ctrl+K to open</div>
          </div>
        </div>
      )}

      {previewDoc && <PrintPreviewModal doc={previewDoc} onClose={() => setPreviewDoc(null)} />}

      {confirmLogout && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="logout-modal-title" onClick={() => setConfirmLogout(false)}>
          <div className="confirm-modal" onClick={e => e.stopPropagation()}>
            <h3 id="logout-modal-title">Confirm Sign Out</h3>
            <p>Are you sure you want to log out of your Chetwode Crest Academy account?</p>
            <div className="confirm-modal-actions">
              <button type="button" className="outline-btn" onClick={() => setConfirmLogout(false)}>Cancel</button>
              <button type="button" className="btn-maroon" onClick={() => { setConfirmLogout(false); onLogout(); }}>
                <LogOut size={15} /> Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="toast" role="status">
          <Bell size={17} />{toast}
        </motion.div>
      )}
    </div>
  );
}

function PrintPreviewModal({ doc, onClose }) {
  const handlePrint = () => {
    window.print();
  };
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="print-modal print-modal-lh panel" role="dialog" aria-modal="true" aria-label={doc.title} onMouseDown={event => event.stopPropagation()}>
        <div className="print-modal-head no-print">
          <BackButton label="Back" onClick={onClose} />
          <div className="print-modal-actions">
            <button type="button" className="primary-btn" onClick={handlePrint}>
              <Printer size={15} /> Print / Download PDF
            </button>
          </div>
        </div>
        <LetterheadTemplate
          refNo={doc.refNo || doc.meta?.find(([label]) => /receipt|ref/i.test(label))?.[1] || `SA/2026-27/${String(Date.now()).slice(-4)}`}
          date={new Date().toISOString().slice(0, 10)}
          docType={doc.title}
          subject={doc.title}
        >
          <div className="print-meta lh-inline-meta">
            {doc.meta.map(([label, value]) => (
              <div key={label}><span>{label}</span><b>{value || "—"}</b></div>
            ))}
          </div>
          <div className="table-scroll lh-table-wrap">
            <table className="lh-table">
              <thead>
                <tr>{doc.headers.map(head => <th key={head}>{head}</th>)}</tr>
              </thead>
              <tbody>
                {doc.rows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {doc.total && <div className="print-total">{doc.total}</div>}
        </LetterheadTemplate>
      </div>
    </div>
  );
}

function PageHeading({ eyebrow, title, desc, action, back }) {
  return (
    <div className="page-heading">
      <div>
        {back}
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {action}
    </div>
  );
}

function Empty({ icon: Icon = FileText, image, title, desc }) {
  return (
    <div className="empty-state">
      {image ? (
        <img src={image} alt="" className="empty-illustration" aria-hidden="true" />
      ) : (
        <div><Icon size={22} /></div>
      )}
      <b>{title}</b>
      <p>{desc}</p>
    </div>
  );
}

function Loading() {
  return <div className="loading-box"><div className="spinner" />Loading records…</div>;
}

function Field({ label, id, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <input id={fieldId} {...props} />
    </div>
  );
}

function PasswordField({ label, name, value, onChange, show, toggle, autoComplete }) {
  const fieldId = useId();
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <div className="password-wrap">
        <input
          id={fieldId}
          name={name}
          value={value}
          onChange={onChange}
          type={show ? "text" : "password"}
          minLength={8}
          placeholder="At least 8 characters"
          autoComplete={autoComplete}
          required
        />
        <button type="button" className="eye-button" onClick={toggle} aria-label={show ? "Hide password" : "Show password"}>
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

function SelectField({ label, id, options, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className="field">
      <label htmlFor={fieldId}>{label}</label>
      <select id={fieldId} {...props}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );
}

function TextArea({ label, id, ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;
  return (
    <div className="field field-wide">
      <label htmlFor={fieldId}>{label}</label>
      <textarea id={fieldId} rows="4" {...props} />
    </div>
  );
}

function FormPanel({ title, children, onSubmit, onCancel, saving = false }) {
  return (
    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="panel form-panel" onSubmit={onSubmit}>
      <div className="panel-heading">
        <div>
          <BackButton label="Back to list" onClick={onCancel} className="inline-back" />
          <h3>{title}</h3>
          <p>Fill in the details below.</p>
        </div>
        <button type="button" className="icon-button" onClick={onCancel} aria-label="Close form"><X size={17} /></button>
      </div>
      <div className="form-grid">{children}</div>
      <div className="form-actions">
        <button type="button" className="outline-btn" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="primary-btn" disabled={saving}>
          {saving ? <><span className="tiny-spinner" /> Saving…</> : <><CheckCircle2 size={16} /> Save record</>}
        </button>
      </div>
    </motion.form>
  );
}

function Dashboard({ user, setPage, goToKey }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    setRefreshing(true);
    setError("");
    api.get("/dashboard")
      .then(response => setData(response.data))
      .catch(err => setError(err.response?.data?.message || "Could not load dashboard."))
      .finally(() => setRefreshing(false));
  }, []);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("ss-refresh", handler);
    return () => window.removeEventListener("ss-refresh", handler);
  }, [load]);

  const stats = data?.stats || {};
  const bars = data?.bars || [];
  const statCards = user.role === "student"
    ? [["Attendance", `${stats.attendancePct ?? "—"}%`, "ClipboardCheck", "violet", "attendance"], ["Average marks", `${stats.avgMarksPct ?? "—"}%`, "TrendingUp", "blue", "marks"], ["Pending fees", stats.pendingFees ?? "—", "Wallet", "amber", "fees"], ["Weekly timetable", stats.timetableEntries ?? "—", "CalendarDays", "mint", "timetable"]]
    : user.role === "teacher"
      ? [["Classes", stats.classes ?? "—", "CalendarDays", "violet", "timetable"], ["My students", stats.students ?? "—", "Users", "blue", "attendance"], ["Shared notes", stats.notes ?? "—", "BookOpen", "mint", "notes"], ["Draft results", stats.drafts ?? "—", "TrendingUp", "amber", "marks"]]
      : user.role === "parent"
        ? [["Linked children", stats.children ?? "—", "Users", "violet", "attendance"], ["Attendance", `${stats.attendancePct ?? "—"}%`, "ClipboardCheck", "blue", "attendance"], ["Average marks", `${stats.avgMarksPct ?? "—"}%`, "TrendingUp", "mint", "marks"], ["Pending fees", stats.pendingFees ?? "—", "Wallet", "amber", "fees"]]
        : [["Total students", stats.students ?? "—", "Users", "violet", "people"], ["Teaching staff", stats.teachers ?? "—", "GraduationCap", "blue", "people"], ["New admissions", stats.newAdmissions ?? "—", "FileText", "amber", "admissions"], ["Fees outstanding", stats.feesDue ?? "—", "Wallet", "mint", "fees"]];
  const iconMap = { ClipboardCheck, TrendingUp, BookOpen, CalendarDays, Users, GraduationCap, FileText, Wallet };

  return (
    <div className="content-wrap">
      <PageHeading
        eyebrow={`GOOD TO SEE YOU, ${user.name?.split(" ")[0]?.toUpperCase() || "THERE"}`}
        title="Your campus, at a glance."
        desc="Here's what's happening across your school today."
        action={
          <button type="button" className="outline-btn" onClick={load} disabled={refreshing}>
            <RefreshCw size={15} className={refreshing ? "spin-icon" : ""} /> {refreshing ? "Refreshing…" : "Refresh data"}
          </button>
        }
      />
      {error && <div className="notice error" role="alert">{error}</div>}
      <div className="welcome-banner">
        <div className="banner-copy">
          <div className="banner-tag"><span className="live-dot" /> YOUR DAILY BRIEFING</div>
          <h2>Good things happen<br />when we're <em>in sync.</em></h2>
          <p>Keep learning moving forward. Your school day starts here.</p>
          <button type="button" onClick={() => goToKey(user.role === "teacher" ? "attendance" : "timetable")} className="banner-btn">
            Open my workspace <ArrowUpRight size={16} />
          </button>
        </div>
        <div className="banner-art" aria-hidden="true">
          <div className="art-ring ring-a" /><div className="art-ring ring-b" />
          <div className="art-sun"><BrandLogo size={54} /></div>
          <div className="art-chip chip-a"><ClipboardCheck size={16} /><span>Attendance</span><b>Live</b></div>
          <div className="art-chip chip-b"><BookOpen size={16} /><span>Learning</span><b>On track</b></div>
          <div className="art-star star-a">✳</div><div className="art-star star-b">✦</div>
        </div>
      </div>
      <div className="section-head">
        <div><h3>Campus overview</h3><p>Key numbers from your live records</p></div>
        <span className="updated-label"><span className="live-dot" /> LIVE DATA</span>
      </div>
      <div className="stats-grid">
        {statCards.map(([label, value, icon, color, target], index) => {
          const Icon = iconMap[icon] || Activity;
          return (
            <motion.button type="button" whileHover={{ y: -3 }} className="stat-card" key={label} onClick={() => goToKey(target)}>
              <div className={`stat-icon ${color}`}><Icon size={20} /></div>
              <div className="stat-top"><span>{label}</span><ArrowUpRight size={16} /></div>
              <strong>{typeof value === "number" ? value.toLocaleString("en-IN") : value}</strong>
              <small>{typeof value === "string" ? value : "From current records"}</small>
              <div className="stat-line"><span style={{ width: `${Math.max(4, Math.min(100, bars[index] ?? 0))}%` }} /></div>
            </motion.button>
          );
        })}
      </div>
      <div className="dashboard-columns">
        <div className="panel activity-panel">
          <div className="panel-heading">
            <div><h3>Latest announcements</h3><p>Updates from your school</p></div>
            <button type="button" className="text-btn" onClick={() => goToKey("announcements")}>View all <ArrowUpRight size={14} /></button>
          </div>
          {(data?.announcements || []).length ? data.announcements.map(announcement => (
            <div className="announcement-row" key={announcement._id}>
              <div className="announcement-icon"><Megaphone size={17} /></div>
              <div>
                <b>{announcement.title}</b>
                <p>{announcement.message}</p>
                <small>{new Date(announcement.createdAt).toLocaleDateString()}</small>
              </div>
            </div>
          )) : (
            <Empty
              icon={Megaphone}
              image="/images/empty-announcements.svg"
              title="A little quiet here"
              desc="School announcements will appear here when published."
            />
          )}
        </div>
        <div className="panel quick-panel">
          <div className="panel-heading"><div><h3>Quick actions</h3><p>Jump into your next task</p></div></div>
          <div className="quick-list">
            {(user.role === "admin"
              ? [["Manage people", "Add or update accounts", "People", Users], ["Review admissions", "Track new applications", "Admissions", FileText], ["Record fees", "Update fee records", "Fees", Wallet], ["View activity", "See recent changes", "Activity logs", Activity]]
              : user.role === "teacher"
                ? [["Mark attendance", "Record today's register", "Attendance", ClipboardCheck], ["Enter results", "Add assessment marks", "Results", TrendingUp], ["Share notes", "Publish study materials", "Notes & resources", BookOpen]]
                : [["My timetable", "View upcoming lessons", "Timetable", CalendarDays], ["Study resources", "Open class notes", "Notes & resources", BookOpen], ["Talk to a teacher", "Open live chat", "Live chat", MessageCircle]]
            ).map(([title, sub, target, Icon]) => (
              <button type="button" key={title} className="quick-item" onClick={() => setPage(target)}>
                <div className="quick-icon"><Icon size={18} /></div>
                <div><b>{title}</b><small>{sub}</small></div>
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="bottom-note">
        <div className="note-icon"><ShieldCheck size={18} /></div>
        <div><b>Your campus data, handled with care</b><p>Each account has role-based access. Admin actions are recorded in activity logs.</p></div>
        <span className="secure-pill">SECURE WORKSPACE</span>
      </div>
    </div>
  );
}

function ModulePage({ page, user, scope, setUser, socket, search, goToKey, onPreview }) {
  const [items, setItems] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [chat, setChat] = useState([]);
  const [chatText, setChatText] = useState("");
  const [room, setRoom] = useState("campus-general");
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkClass, setBulkClass] = useState("");
  const [bulkDate, setBulkDate] = useState(new Date().toISOString().slice(0, 10));
  const [bulkStudents, setBulkStudents] = useState([]);
  const [bulkStatuses, setBulkStatuses] = useState({});
  const [bulkSaving, setBulkSaving] = useState(false);
  const [noteFile, setNoteFile] = useState(null);
  const [localSearch, setLocalSearch] = useState("");
  const [classFilter, setClassFilter] = useState("All");
  const [roleTab, setRoleTab] = useState("all");
  const [statusTab, setStatusTab] = useState("all");
  const [examFilter, setExamFilter] = useState("All");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [wingFilter, setWingFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");
  const [visibleCount, setVisibleCount] = useState(20);
  const [ttMode, setTtMode] = useState("class");
  const [ttClass, setTtClass] = useState("6");
  const [ttTeacher, setTtTeacher] = useState("");
  const [assignTeacher, setAssignTeacher] = useState(null);
  const [assignDraft, setAssignDraft] = useState("");
  const [teachersList, setTeachersList] = useState([]);
  const [profilePerson, setProfilePerson] = useState(null);
  const [payModalFee, setPayModalFee] = useState(null);
  const [backdateRequests, setBackdateRequests] = useState([]);
  const [showBackdateModal, setShowBackdateModal] = useState(false);
  const [backdateForm, setBackdateForm] = useState({ className: "", date: "", reason: "" });
  const [admSettings, setAdmSettings] = useState({
    admissionsOpen: true,
    admissionStartDate: "",
    admissionEndDate: "",
    admissionAcademicYear: "2026–27",
    admissionClosedMessage: "Admissions for AY 2026–27 are currently closed. Next cycle opens soon.",
    isOpen: true,
  });
  const [admSaving, setAdmSaving] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const isTeacher = user.role === "teacher";
  const teacherAssigned = Array.isArray(user.assignedClasses) ? user.assignedClasses : [];
  const teacherClasses = isTeacher
    ? [...new Set([...teacherAssigned.map(a => String(a?.className || "").trim()), user.classTeacherOf ? String(user.classTeacherOf).trim() : "", user.className ? String(user.className).trim() : ""].filter(Boolean))]
    : [];
  const teacherSubjects = isTeacher
    ? [...new Set([...(Array.isArray(user.subjects) ? user.subjects : []), ...teacherAssigned.map(a => a?.subject)].map(s => String(s || "").trim()).filter(Boolean))]
    : [];
  const teacherSubjectsForClass = cls => {
    if (!isTeacher) return [];
    const forCls = teacherAssigned.filter(a => !cls || cls === "All" || String(a.className) === String(cls)).map(a => String(a.subject || "").trim()).filter(Boolean);
    return [...new Set(forCls.length ? forCls : teacherSubjects)];
  };
  const canEditMarkItem = item => {
    if (user.role === "admin") return true;
    if (!isTeacher) return false;
    const cls = String(item.student?.className || "");
    if (teacherClasses.length && !teacherClasses.includes(cls)) return false;
    if (teacherSubjects.length && !teacherSubjects.map(s => s.toLowerCase()).includes(String(item.subject || "").trim().toLowerCase())) return false;
    return true;
  };

  const config = {
    people: { title: "People & access", desc: "Manage students, teachers and campus accounts.", endpoint: "/users", eyebrow: "CAMPUS DIRECTORY" },
    attendance: { title: user.role === "student" ? "My attendance" : "Attendance register", desc: "Record attendance and review the saved register.", endpoint: "/attendance", eyebrow: "DAILY OPERATIONS" },
    marks: { title: user.role === "student" ? "My results" : "Exams & results", desc: "Keep assessment records accurate and easy to review.", endpoint: "/marks", eyebrow: "ACADEMIC PROGRESS" },
    notes: { title: "Notes & resources", desc: "Share class notes and learning materials.", endpoint: "/notes", eyebrow: "LEARNING LIBRARY" },
    timetable: { title: "Class timetable", desc: "A clear view of lessons and the school week.", endpoint: "/timetable", eyebrow: "PLAN THE WEEK" },
    admissions: { title: "Admissions", desc: "Manage enquiries and follow each application through.", endpoint: "/admissions", eyebrow: "ADMISSIONS DESK" },
    fees: { title: "Fees & receipts", desc: "Review fee records, due amounts and payment status.", endpoint: "/fees", eyebrow: "SCHOOL FINANCE" },
    announcements: { title: "Announcements", desc: "School notices and updates in one feed.", endpoint: "/announcements", eyebrow: "CAMPUS BULLETIN" },
    activity: { title: "Activity logs", desc: "A traceable record of recent administrative changes.", endpoint: "/activity", eyebrow: "SECURITY & GOVERNANCE" },
  };
  const c = config[page];

  // Reset UI form state cleanly whenever switching modules
  useEffect(() => {
    setShowForm(false);
    setBulkMode(false);
    setForm({});
    setNoteFile(null);
    setError("");
    setSuccess("");
    setBulkStudents([]);
    setBulkStatuses({});
    setLocalSearch("");
    setClassFilter("All");
    setRoleTab("all");
    setStatusTab("all");
    setExamFilter("All");
    setSubjectFilter("All");
    setDateFilter(page === "attendance" && user.role === "teacher" ? new Date().toISOString().slice(0, 10) : "");
    setVisibleCount(20);
    setAssignTeacher(null);
    setPayModalFee(null);
    setShowBackdateModal(false);
    if (page === "timetable" && user.role === "admin") {
      api.get("/users?role=teacher").then(r => setTeachersList(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    }
    if (page === "timetable" && user.role === "teacher") {
      setTtMode("class");
      setTtClass("All");
    }
  }, [page]);

  useEffect(() => {
    setError("");
    setLoading(true);
    if (page === "chat" || page === "profile") {
      setLoading(false);
      return;
    }
    const endpoint = config[page]?.endpoint;
    if (!endpoint) {
      setLoading(false);
      return;
    }
    api.get(endpoint)
      .then(response => setItems(Array.isArray(response.data) ? response.data : []))
      .catch(err => setError(err.response?.data?.message || "This module could not be loaded."))
      .finally(() => setLoading(false));
    if (["attendance", "marks", "fees"].includes(page)) {
      api.get("/users?role=student")
        .then(response => setStudentOptions(Array.isArray(response.data) ? response.data : []))
        .catch(() => {});
    }
    if (page === "attendance" && ["admin", "teacher"].includes(user.role)) {
      api.get("/attendance/backdate-requests")
        .then(r => setBackdateRequests(Array.isArray(r.data) ? r.data : []))
        .catch(() => {});
    }
    if (page === "admissions" && user.role === "admin") {
      api.get("/admissions/status")
        .then(r => { if (r.data) setAdmSettings(r.data); })
        .catch(() => {});
    }
  }, [page, refresh]);

  useEffect(() => {
    if (page !== "chat") return;
    socket.emit("chat:join", room);
    const history = messages => setChat(Array.isArray(messages) ? messages : []);
    const incoming = message => setChat(previous => [...previous, message].slice(-100));
    const chatError = info => setError(info?.message || "Chat access denied.");
    socket.on("chat:history", history);
    socket.on("chat:message", incoming);
    socket.on("chat:error", chatError);
    return () => {
      socket.off("chat:history", history);
      socket.off("chat:message", incoming);
      socket.off("chat:error", chatError);
    };
  }, [page, room, socket]);

  useEffect(() => {
    const handler = () => setRefresh(value => value + 1);
    window.addEventListener("ss-refresh", handler);
    return () => window.removeEventListener("ss-refresh", handler);
  }, []);

  const set = (key, value) => setForm(previous => ({ ...previous, [key]: value }));
  const editableResources = { people: "users", marks: "marks", notes: "notes", timetable: "timetable", announcements: "announcements" };

  const defaultFormFor = pageName => {
    const today = new Date().toISOString().slice(0, 10);
    if (pageName === "people") return { role: "student" };
    if (pageName === "attendance") return { date: today, status: "present" };
    if (pageName === "marks") return { maxScore: 100, published: false };
    if (pageName === "timetable") return { day: "Monday" };
    if (pageName === "fees") return { status: "due" };
    if (pageName === "announcements") {
      return {
        audience: "all",
        category: "General",
        className: "All Classes",
        academicYear: "2026-27",
        isPublic: true,
        pinned: false,
        published: true,
      };
    }
    return {};
  };

  const startEdit = item => {
    setForm({
      ...item,
      id: getId(item),
      student: typeof item.student === "object" && item.student ? getId(item.student) : item.student || "",
      teacher: typeof item.teacher === "object" && item.teacher ? getId(item.teacher) : item.teacher || "",
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const removeRecord = async item => {
    const resource = editableResources[page];
    if (!resource || !window.confirm("Delete this record? This cannot be undone.")) return;
    setError("");
    setSuccess("");
    try {
      await api.delete(`/${resource}/${getId(item)}`);
      setSuccess("Record deleted.");
      setRefresh(value => value + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete this record.");
    }
  };

  const openReportCard = mark => {
    const student = typeof mark.student === "object" && mark.student ? mark.student : {};
    const percentage = mark.maxScore ? Math.round((mark.score / mark.maxScore) * 100) : 0;
    onPreview({
      title: "Student Report Card",
      meta: [
        ["Student", student.name || "Student"],
        ["Class", student.className || "—"],
        ["Email", student.email || "—"],
      ],
      headers: ["Subject", "Exam", "Score", "Maximum", "Percentage", "Result"],
      rows: [[mark.subject, mark.exam, mark.score, mark.maxScore, `${percentage}%`, mark.published ? "Published" : "Draft"]],
    });
  };

  const openReceipt = fee => {
    const student = typeof fee.student === "object" && fee.student ? fee.student : {};
    const receiptNo = fee.receiptNo || `SA/RCP/2026-27/${String(getId(fee)).slice(-4).toUpperCase()}`;
    const total = Number(fee.amount || 0);
    const paid = fee.status === "paid" ? total : Number(fee.paidAmount || 0);
    const balance = Math.max(0, total - paid);
    const paidDate = fee.paidAt ? new Date(fee.paidAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const discount = Number(fee.scholarshipDiscount || 0);
    const base = Number(fee.baseAmount || total + discount);
    const receiptRows = [
      [
        fee.title,
        fee.status.toUpperCase(),
        `₹${(discount > 0 ? base : total).toLocaleString("en-IN")}`,
        `₹${paid.toLocaleString("en-IN")}`,
        `₹${balance.toLocaleString("en-IN")}`,
      ],
    ];
    if (discount > 0) {
      receiptRows.push([
        `Merit Scholarship Waiver${fee.scholarshipTitle ? ` (${fee.scholarshipTitle} · ${fee.scholarshipPercent}%)` : ""}`,
        "APPLIED",
        `-₹${discount.toLocaleString("en-IN")}`,
        "—",
        "—",
      ]);
    }
    onPreview({
      refNo: receiptNo,
      title: fee.status === "partial" ? "Partial Fee Receipt" : "Official Fee Receipt",
      meta: [
        ["Receipt No.", receiptNo],
        ["Date Paid", paidDate],
        ["Student Name", student.name || "Student"],
        ["Class / Section", student.className ? `Class ${student.className}-${student.section || "A"}` : "—"],
        ["Roll No.", student.rollNo || "—"],
        ["Admission No.", student.admissionNo || "—"],
        ["Payment Mode", fee.paymentMode || "Online / UPI"],
        ["Transaction Ref", fee.transactionRef || "—"],
      ],
      headers: ["Fee Particulars", "Status", "Total Fee", "Amount Paid", "Balance"],
      rows: receiptRows,
      total: `Amount Paid: ₹${paid.toLocaleString("en-IN")}${balance > 0 ? ` · Remaining Balance: ₹${balance.toLocaleString("en-IN")}` : " (Paid in Full)"}`,
    });
  };

  const classOptions = isTeacher && teacherClasses.length
    ? teacherClasses
    : [...new Set(studentOptions.map(student => student.className).filter(Boolean))];
  const isPastDate = dateVal => Boolean(dateVal && String(dateVal) < todayIso);
  const hasApprovedBackdate = (cls, dt) => backdateRequests.some(r => r.status === "approved" && String(r.className) === String(cls) && String(r.date) === String(dt));
  const submitBackdateRequest = async e => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      await api.post("/attendance/backdate-request", backdateForm);
      setSuccess("Backdated attendance request sent to Admin / Principal for approval.");
      setShowBackdateModal(false);
      setBackdateForm({ className: teacherClasses[0] || "", date: "", reason: "" });
      setRefresh(v => v + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit request.");
    }
  };
  const reviewBackdateRequest = async (id, status) => {
    setError("");
    setSuccess("");
    try {
      await api.patch(`/attendance/backdate-requests/${id}`, { status });
      setSuccess(`Backdated attendance request ${status}.`);
      setRefresh(v => v + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update request.");
    }
  };
  const saveAdmissionSettings = async e => {
    e.preventDefault();
    setAdmSaving(true);
    setError("");
    setSuccess("");
    try {
      const { data } = await api.patch("/admissions/settings", {
        admissionsOpen: Boolean(admSettings.admissionsOpen),
        admissionStartDate: admSettings.admissionStartDate || "",
        admissionEndDate: admSettings.admissionEndDate || "",
        admissionAcademicYear: admSettings.admissionAcademicYear || "2026–27",
        admissionClosedMessage: admSettings.admissionClosedMessage || "",
      });
      setAdmSettings(data);
      setSuccess(`Admissions window saved. Currently ${data.isOpen ? "OPEN" : "CLOSED"}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update admission window.");
    } finally {
      setAdmSaving(false);
    }
  };
  const loadBulkStudents = () => {
    const selected = studentOptions.filter(student => student.className === bulkClass);
    setBulkStudents(selected);
    setBulkStatuses(Object.fromEntries(selected.map(student => [getId(student), "present"])));
  };

  const saveBulk = async () => {
    if (!bulkClass || !bulkStudents.length) return;
    setBulkSaving(true);
    setError("");
    setSuccess("");
    try {
      const records = bulkStudents.map(student => {
        const sid = getId(student);
        return { student: sid, status: bulkStatuses[sid] || "present" };
      });
      const response = await api.post("/attendance/bulk", { className: bulkClass, date: bulkDate, records });
      setSuccess(response.data.message);
      setBulkMode(false);
      setRefresh(value => value + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save bulk attendance.");
    } finally {
      setBulkSaving(false);
    }
  };

  const submit = async event => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const editing = Boolean(form.id);
      const payload = { ...form };
      if (page === "notes" && noteFile) {
        const data = new FormData();
        data.append("file", noteFile);
        const uploaded = await api.post("/notes/upload", data, { headers: { "Content-Type": "multipart/form-data" } });
        payload.fileUrl = uploaded.data.url;
        payload.fileName = uploaded.data.fileName;
      }
      if (page === "announcements" && noteFile) {
        const data = new FormData();
        data.append("file", noteFile);
        const uploaded = await api.post("/notices/upload", data, { headers: { "Content-Type": "multipart/form-data" } });
        payload.attachmentUrl = uploaded.data.url;
        payload.attachmentName = uploaded.data.fileName;
      }
      if (page === "people") editing ? await api.patch(`/users/${form.id}`, payload) : await api.post("/users", payload);
      if (page === "attendance") await api.post("/attendance", payload);
      if (page === "marks") editing ? await api.patch(`/marks/${form.id}`, payload) : await api.post("/marks", payload);
      if (page === "notes") editing ? await api.patch(`/notes/${form.id}`, payload) : await api.post("/notes", payload);
      if (page === "timetable") editing ? await api.patch(`/timetable/${form.id}`, payload) : await api.post("/timetable", payload);
      if (page === "admissions") await api.patch(`/admissions/${form.id}`, { status: payload.status, notes: payload.notes });
      if (page === "fees") await api.post("/fees", payload);
      if (page === "announcements") editing ? await api.patch(`/announcements/${form.id}`, payload) : await api.post("/announcements", payload);
      setSuccess(editing ? "Changes updated successfully." : "Changes saved successfully.");
      setForm({});
      setNoteFile(null);
      setShowForm(false);
      setRefresh(value => value + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const combinedSearch = (localSearch || search || "").trim().toLowerCase();
  const itemClassOf = item => {
    if (item.className) return String(item.className);
    if (item.applyingClass) return String(item.applyingClass);
    if (typeof item.student === "object" && item.student?.className) return String(item.student.className);
    return "";
  };
  const itemNameOf = item => {
    if (item.name) return item.name;
    if (item.studentName) return item.studentName;
    if (typeof item.student === "object" && item.student?.name) return item.student.name;
    if (item.title) return item.title;
    return "";
  };
  const filtered = items
    .filter(item => {
      if (combinedSearch && !JSON.stringify(item).toLowerCase().includes(combinedSearch)) return false;
      if (classFilter !== "All" && ["people", "attendance", "marks", "notes", "fees", "admissions"].includes(page)) {
        if (page === "people" && item.role === "teacher") {
          const teachesClass = (item.assignedClasses || []).some(a => String(a.className) === String(classFilter)) || String(item.className) === String(classFilter);
          if (!teachesClass) return false;
        } else if (String(itemClassOf(item)) !== String(classFilter)) {
          return false;
        }
      }
      if (page === "people" && roleTab !== "all" && item.role !== roleTab) return false;
      if (page === "people" && wingFilter !== "All" && item.role === "teacher" && item.department !== wingFilter) return false;
      if (page === "attendance" && dateFilter && item.date !== dateFilter) return false;
      if (page === "marks" && examFilter !== "All" && item.exam !== examFilter) return false;
      if (["marks", "notes"].includes(page) && subjectFilter !== "All" && item.subject !== subjectFilter) return false;
      if (page === "fees" && statusTab !== "all") {
        const s = String(item.status || "").toLowerCase();
        if (statusTab === "pending" ? !["due", "pending"].includes(s) : s !== statusTab) return false;
      }
      if (page === "admissions" && statusTab !== "all" && String(item.status || "").toLowerCase() !== statusTab) return false;
      return true;
    })
    .sort((a, b) => {
      const cr = classRank(itemClassOf(a)) - classRank(itemClassOf(b));
      if (["people", "attendance", "marks", "notes", "fees", "admissions"].includes(page) && cr !== 0) return cr;
      return naturalCompare(itemNameOf(a), itemNameOf(b));
    });
  const visibleItems = filtered.slice(0, visibleCount);
  const feeTotals = page === "fees"
    ? filtered.reduce(
        (acc, f) => {
          const amt = Number(f.amount || 0);
          if (f.status === "paid") acc.collected += amt;
          else acc.pending += amt;
          return acc;
        },
        { collected: 0, pending: 0 },
      )
    : { collected: 0, pending: 0 };
  const parentNameForStudent = studentId => {
    const p = items.find(u => u.role === "parent" && (u.parentOf || []).some(id => String(id) === String(studentId)));
    return p ? p.name : "—";
  };
  const examChoices = [...new Set(items.map(i => i.exam).filter(Boolean))];
  const subjectChoices = isTeacher && ["marks", "notes"].includes(page)
    ? teacherSubjectsForClass(classFilter)
    : [...new Set(items.map(i => i.subject).filter(Boolean))];
  const saveTeacherAssign = async e => {
    e.preventDefault();
    if (!assignTeacher) return;
    const assignedClasses = assignDraft
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        const [cls, subject, ct] = line.split("|").map(s => (s || "").trim());
        return { className: cls, subject: subject || "", isClassTeacher: /^y|true|ct/i.test(ct || "") };
      });
    try {
      await api.patch(`/users/${getId(assignTeacher)}/assign`, { assignedClasses });
      setSuccess(`Assigned ${assignedClasses.length} class(es) to ${assignTeacher.name}.`);
      setAssignTeacher(null);
      setRefresh(v => v + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not assign classes.");
    }
  };
  const canManage = Boolean(editableResources[page]) && (page === "people" ? user.role === "admin" : ["admin", "teacher"].includes(user.role) && (page !== "timetable" || user.role === "admin"));
  const backButton = <BackButton label="Back" fallback="/dashboard" />;

  if (page === "profile") return <Profile user={user} scope={scope} setUser={setUser} back={backButton} />;

  if (page === "chat") {
    return (
      <div className="content-wrap">
        <PageHeading
          back={backButton}
          eyebrow="CAMPUS COMMUNICATION"
          title="Live chat"
          desc="Messages sync instantly for everyone in the same room."
        />
        {error && <div className="notice error" role="alert">{error}</div>}
        <div className="chat-layout panel">
          <div className="chat-sidebar">
            <b>Channels</b>
            <button type="button" className={room === "campus-general" ? "room-active" : ""} onClick={() => { setRoom("campus-general"); setChat([]); setError(""); }}>
              <MessageCircle size={16} /> General campus
            </button>
            <button type="button" className={room === "teachers-room" ? "room-active" : ""} onClick={() => { setRoom("teachers-room"); setChat([]); setError(""); }}>
              <Users size={16} /> Teachers room
            </button>
            <div className="chat-security"><ShieldCheck size={16} /> Sign-in required<br />Room access is verified.</div>
          </div>
          <div className="chat-main">
            <div className="chat-top">
              <div className="chat-room-icon"><MessageCircle size={19} /></div>
              <div>
                <b>{room === "campus-general" ? "General campus" : "Teachers room"}</b>
                <small><span className="live-dot" /> Live · messages persist</small>
              </div>
            </div>
            <div className="chat-messages">
              {chat.length ? chat.map((message, index) => (
                <div key={message._id || message.id || index} className={`message-row ${String(message.sender) === String(getId(user)) ? "mine" : ""}`}>
                  <div className="message-avatar">{message.senderName?.slice(0, 1) || "U"}</div>
                  <div className="message-bubble">
                    <div className="message-meta">
                      <b>{message.senderName || "Member"}</b>
                      <small>{message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</small>
                    </div>
                    <p>{message.message}</p>
                  </div>
                </div>
              )) : (
                <Empty icon={MessageCircle} title="Start the conversation" desc="Say hello to your campus community. New messages appear without refreshing." />
              )}
            </div>
            <form
              className="chat-composer"
              onSubmit={event => {
                event.preventDefault();
                if (chatText.trim()) {
                  socket.emit("chat:send", { room, message: chatText.trim() });
                  setChatText("");
                }
              }}
            >
              <input value={chatText} onChange={event => setChatText(event.target.value)} placeholder="Write a message…" maxLength="2000" aria-label="Chat message" />
              <button type="submit" className="primary-btn" disabled={!chatText.trim()}><Send size={17} /> Send</button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (page === "people") {
    return (
      <div className="content-wrap">
        <PageHeading
          back={backButton}
          eyebrow={c.eyebrow}
          title={c.title}
          desc={c.desc}
          action={canManage && (
            <button type="button" className="primary-btn" onClick={() => { setForm(defaultFormFor("people")); setShowForm(!showForm); }}>
              <Plus size={17} /> Add person
            </button>
          )}
        />
        {error && <div className="notice error" role="alert">{error}</div>}
        {success && <div className="notice success" role="status">{success}</div>}
        {showForm && canManage && (
          <FormPanel
            title={form.id ? "Update campus account" : "Create a campus account"}
            onSubmit={submit}
            onCancel={() => { setForm({}); setShowForm(false); }}
            saving={saving}
          >
            <Field label="Full name" value={form.name || ""} onChange={event => set("name", event.target.value)} required />
            <Field label="Email" type="email" value={form.email || ""} onChange={event => set("email", event.target.value)} required disabled={Boolean(form.id)} />
            {!form.id && <Field label="Temporary password" type="password" value={form.password || ""} onChange={event => set("password", event.target.value)} minLength={8} required />}
            <SelectField label="Role" value={form.role || "student"} onChange={event => set("role", event.target.value)} options={roles.map(role => [role, role[0].toUpperCase() + role.slice(1)])} />
            <Field label="Class / grade" value={form.className || ""} onChange={event => set("className", event.target.value)} />
            <Field label="Section" value={form.section || ""} onChange={event => set("section", event.target.value)} />
            <Field label="Phone" value={form.phone || ""} onChange={event => set("phone", event.target.value)} />
            <Field label="Admission number" value={form.admissionNo || ""} onChange={event => set("admissionNo", event.target.value)} />
          </FormPanel>
        )}
        <TableFilterBar
          search={localSearch}
          onSearch={setLocalSearch}
          searchPlaceholder="Search by name, email or class…"
          classFilter={classFilter}
          onClassChange={v => { setClassFilter(v); setVisibleCount(20); }}
          tabs={[["all", "All"], ["student", "Students"], ["teacher", "Teachers"], ["parent", "Parents"]]}
          activeTab={roleTab}
          onTabChange={v => { setRoleTab(v); setVisibleCount(20); }}
          extra={
            roleTab === "teacher" ? (
              <select value={wingFilter} onChange={e => setWingFilter(e.target.value)} aria-label="Filter by wing">
                <option value="All">All Wings</option>
                {["Pre-Primary", "Primary", "Middle School", "Secondary", "Senior Secondary"].map(w => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
            ) : null
          }
        />
        {assignTeacher && canManage && (
          <form className="panel form-panel" onSubmit={saveTeacherAssign}>
            <div className="panel-heading">
              <div><h3>Assign Classes & Subjects — {assignTeacher.name}</h3><p>One per line: Class | Subject | CT (yes/no)</p></div>
              <button type="button" className="icon-button" onClick={() => setAssignTeacher(null)}><X size={16} /></button>
            </div>
            <div className="field">
              <label>Assignments</label>
              <textarea rows="4" value={assignDraft} onChange={e => setAssignDraft(e.target.value)} placeholder={"6 | Mathematics | yes\n7 | Mathematics | no"} />
            </div>
            <div className="form-actions">
              <button type="button" className="outline-btn" onClick={() => setAssignTeacher(null)}>Cancel</button>
              <button type="submit" className="primary-btn">Save Assignments</button>
            </div>
          </form>
        )}
        {profilePerson && (
          <div className="modal-backdrop" onMouseDown={() => setProfilePerson(null)}>
            <div className="panel" role="dialog" aria-modal="true" style={{ maxWidth: 620, width: "100%", padding: 24, maxHeight: "90vh", overflow: "auto" }} onMouseDown={e => e.stopPropagation()}>
              <div className="panel-heading" style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div className="avatar" style={{ width: 52, height: 52, fontSize: 20 }}>{profilePerson.name?.slice(0, 1)}</div>
                  <div>
                    <h3 style={{ margin: 0 }}>{profilePerson.name}</h3>
                    <span className={`role-pill ${profilePerson.role}`}>{profilePerson.designation || profilePerson.role}</span>
                  </div>
                </div>
                <button type="button" className="icon-button" onClick={() => setProfilePerson(null)}><X size={17} /></button>
              </div>
              <div className="profile-info">
                <div><span>Email</span><b>{profilePerson.email}</b></div>
                <div><span>Phone</span><b>{profilePerson.phone || "—"}</b></div>
                <div><span>Emergency Contact</span><b>{profilePerson.emergencyContact || "—"}</b></div>
                <div><span>Date of Birth</span><b>{profilePerson.dob || "—"}</b></div>
                <div><span>Gender</span><b>{profilePerson.gender || "—"}</b></div>
                <div><span>Blood Group</span><b>{profilePerson.bloodGroup || "—"}</b></div>
                <div><span>Address</span><b>{profilePerson.address || "—"}</b></div>
                {profilePerson.role === "teacher" ? (
                  <>
                    <div><span>Employee ID</span><b>{profilePerson.employeeId || "—"}</b></div>
                    <div><span>Department / Wing</span><b>{profilePerson.department || "—"}</b></div>
                    <div><span>Qualification</span><b>{profilePerson.qualification || "—"}</b></div>
                    <div><span>Experience</span><b>{profilePerson.experienceYears ? `${profilePerson.experienceYears} years` : "—"}</b></div>
                    <div><span>Joining Date</span><b>{profilePerson.joiningDate || "—"}</b></div>
                    <div><span>Subjects</span><b>{(profilePerson.subjects || []).join(", ") || "—"}</b></div>
                    <div><span>Assigned Classes</span><b>{(profilePerson.assignedClasses || []).map(a => `Class ${a.className} (${a.subject}${a.isClassTeacher ? " ★ CT" : ""})`).join(", ") || "—"}</b></div>
                    {profilePerson.bio && <div><span>Bio</span><b style={{ maxWidth: 340, fontWeight: 500 }}>{profilePerson.bio}</b></div>}
                  </>
                ) : (
                  <>
                    <div><span>Admission No.</span><b>{profilePerson.admissionNo || "—"}</b></div>
                    <div><span>Roll No.</span><b>{profilePerson.rollNo || "—"}</b></div>
                    <div><span>Class / Section</span><b>{profilePerson.className ? `Class ${profilePerson.className}-${profilePerson.section || "A"}` : "—"}</b></div>
                    <div><span>Card Code</span><b>{profilePerson.cardCode || "—"}</b></div>
                    {profilePerson.role === "student" && <div><span>Linked Parent</span><b>{parentNameForStudent(getId(profilePerson))}</b></div>}
                  </>
                )}
              </div>
              <div className="form-actions" style={{ marginTop: 18 }}>
                <button type="button" className="outline-btn" onClick={() => setProfilePerson(null)}>Close</button>
                {canManage && <button type="button" className="primary-btn" onClick={() => { startEdit(profilePerson); setProfilePerson(null); }}>Edit Profile</button>}
              </div>
            </div>
          </div>
        )}
        <div className="panel table-panel">
          <div className="table-toolbar">
            <div><b>Campus directory</b><small>{filtered.length} records sorted by Class → Name</small></div>
            <span className="table-tag"><Users size={14} /> DIRECTORY</span>
          </div>
          {loading ? <Loading /> : visibleItems.length ? (
            <>
              <div className="table-scroll" tabIndex="0" role="region" aria-label="Campus directory">
                <table>
                  <thead>
                    <tr><th>Person</th><th>Role</th><th>Class</th><th>Details</th><th>Status</th>{canManage && <th>Actions</th>}</tr>
                  </thead>
                  <tbody>
                    {visibleItems.map(person => (
                      <tr key={getId(person)}>
                        <td><div className="person-cell"><div className="avatar table-avatar">{person.name?.slice(0, 1)}</div><div><b>{person.name}</b><p className="cell-sub">{person.email}</p></div></div></td>
                        <td><span className={`role-pill ${person.role}`}>{person.role}</span></td>
                        <td>{person.className ? `Class ${person.className}${person.section ? `-${person.section}` : ""}` : "—"}</td>
                        <td style={{ whiteSpace: "normal", maxWidth: 260 }}>
                          {person.role === "teacher"
                            ? ((person.assignedClasses || []).length
                                ? person.assignedClasses.map((a, idx) => (
                                    <span key={idx} className="nbc-cat" style={{ marginRight: 4, marginBottom: 3, display: "inline-block" }}>
                                      C{a.className}·{a.subject || "All"}{a.isClassTeacher ? " ★" : ""}
                                    </span>
                                  ))
                                : (person.subjects || []).join(", ") || "Not assigned")
                            : person.role === "student"
                              ? `Parent: ${parentNameForStudent(getId(person))}`
                              : `${(person.parentOf || []).length} linked student(s)`}
                        </td>
                        <td><span className={`status-pill ${person.emailVerified ? "paid" : "pending"}`}>{person.emailVerified ? "Verified" : "Unverified"}</span></td>
                        {canManage && (
                          <td>
                            <div className="row-actions">
                              {person.role === "teacher" && (
                                <button
                                  type="button"
                                  className="row-action"
                                  onClick={() => {
                                    setAssignTeacher(person);
                                    setAssignDraft((person.assignedClasses || []).map(a => `${a.className} | ${a.subject || ""} | ${a.isClassTeacher ? "yes" : "no"}`).join("\n"));
                                  }}
                                >
                                  Assign
                                </button>
                              )}
                              <button type="button" className="row-action" onClick={() => setProfilePerson(person)}>Profile</button>
                              <button type="button" className="row-action" onClick={() => startEdit(person)}>Edit</button>
                              <button type="button" className="row-action danger" onClick={() => removeRecord(person)}>Delete</button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationFooter shown={visibleCount} total={filtered.length} onShowMore={() => setVisibleCount(v => v + 20)} />
            </>
          ) : (
            <Empty icon={Users} image="/images/empty-generic.svg" title="No people found" desc="Add a student, teacher or parent to begin." />
          )}
        </div>
      </div>
    );
  }

  if (!c) {
    return (
      <div className="content-wrap">
        <Empty image="/images/empty-generic.svg" title="Module unavailable" desc="Choose a module from the navigation." />
        <div style={{ textAlign: "center" }}>
          <BackButton label="Return to Dashboard" onClick={() => goToKey("dashboard")} />
        </div>
      </div>
    );
  }

  const canCreate = ["attendance", "marks", "notes", "timetable", "fees", "announcements"].includes(page)
    && ["admin", "teacher"].includes(user.role)
    && (page !== "timetable" || user.role === "admin")
    && (page !== "fees" || user.role === "admin");
  const canBulk = page === "attendance" && ["admin", "teacher"].includes(user.role);

  const action = (canCreate || canBulk) ? (
    <div className="heading-actions">
      {canBulk && (
        <button type="button" className="outline-btn" onClick={() => { setBulkMode(!bulkMode); setShowForm(false); }}>
          <ClipboardCheck size={15} /> {bulkMode ? "Single entry" : "Bulk Attendance"}
        </button>
      )}
      {canCreate && (
        <button
          type="button"
          className="primary-btn"
          onClick={() => {
            if (!showForm) setForm(defaultFormFor(page));
            setShowForm(!showForm);
            setBulkMode(false);
          }}
        >
          <Plus size={17} /> {({ attendance: "Mark attendance", marks: "Add marks", notes: "Add resource", timetable: "Add period", fees: "Add fee record", announcements: "New announcement" })[page]}
        </button>
      )}
    </div>
  ) : null;

  const emptyImg = emptyImageByPage[page] || "/images/empty-generic.svg";

  return (
    <div className="content-wrap">
      <PageHeading back={backButton} eyebrow={c.eyebrow} title={c.title} desc={c.desc} action={action} />
      {error && <div className="notice error" role="alert">{error}</div>}
      {success && <div className="notice success" role="status">{success}</div>}

      {bulkMode && canBulk && (
        <div className="panel bulk-panel">
          <div className="panel-heading">
            <div>
              <BackButton label="Back to list" onClick={() => setBulkMode(false)} className="inline-back" />
              <h3>Bulk attendance</h3>
              <p>Load a class, set statuses, and save the whole register at once.</p>
            </div>
            <button type="button" className="icon-button" onClick={() => setBulkMode(false)} aria-label="Close bulk attendance"><X size={17} /></button>
          </div>
          <div className="bulk-controls">
            <SelectField label="Class" value={bulkClass} onChange={event => setBulkClass(event.target.value)} options={[["", "Select class"], ...classOptions.map(name => [name, name === "JKG" || name === "SKG" ? name : `Class ${name}`])]} />
            <Field label="Date" type="date" value={bulkDate} onChange={event => setBulkDate(event.target.value)} />
            <button type="button" className="outline-btn" onClick={loadBulkStudents} disabled={!bulkClass}>Load class</button>
          </div>
          {isTeacher && isPastDate(bulkDate) && (
            hasApprovedBackdate(bulkClass, bulkDate) ? (
              <div className="backdate-lock-banner approved">
                <span><b>Admin Approved:</b> Backdated edit unlocked for Class {bulkClass} on {bulkDate}. Lock resets automatically after saving.</span>
              </div>
            ) : (
              <div className="backdate-lock-banner">
                <span><b>Locked:</b> Past-date attendance ({bulkDate}) requires Admin / Principal permission.</span>
                <button type="button" className="outline-btn" onClick={() => { setBackdateForm({ className: bulkClass || teacherClasses[0] || "", date: bulkDate, reason: "" }); setShowBackdateModal(true); }}>
                  Request Backdated Edit
                </button>
              </div>
            )
          )}
          {bulkStudents.length ? (
            <>
              <div className="bulk-toolbar">
                <b>{bulkStudents.length} students loaded</b>
                <button type="button" className="text-btn" onClick={() => setBulkStatuses(Object.fromEntries(bulkStudents.map(student => [getId(student), "present"])))}>
                  Mark all present
                </button>
              </div>
              <div className="bulk-list">
                {bulkStudents.map(student => {
                  const sid = getId(student);
                  return (
                    <div key={sid} className="bulk-row">
                      <div><b>{student.name}</b><small>{student.email} · Class {student.className}</small></div>
                      <div className="bulk-toggles">
                        {["present", "absent", "late", "leave"].map(value => (
                          <button
                            key={value}
                            type="button"
                            className={`bulk-pill ${value} ${(bulkStatuses[sid] || "present") === value ? "active" : ""}`}
                            onClick={() => setBulkStatuses(previous => ({ ...previous, [sid]: value }))}
                          >
                            {value}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <button type="button" className="primary-btn bulk-save" onClick={saveBulk} disabled={bulkSaving || (isTeacher && isPastDate(bulkDate) && !hasApprovedBackdate(bulkClass, bulkDate))}>
                {bulkSaving ? <><span className="tiny-spinner" /> Saving…</> : <><CheckCircle2 size={16} /> Save bulk attendance</>}
              </button>
            </>
          ) : (
            <Empty icon={ClipboardCheck} image="/images/empty-generic.svg" title="Choose a class" desc="Select a class and date, then load students to mark the register." />
          )}
        </div>
      )}

      {showForm && (
        <FormPanel
          title={({ attendance: "Attendance entry", marks: "Assessment marks", notes: "New learning resource", timetable: "Timetable period", fees: "Fee record", announcements: "Publish announcement" })[page]}
          onSubmit={submit}
          onCancel={() => { setShowForm(false); setNoteFile(null); }}
          saving={saving}
        >
          {page === "attendance" && (
            <>
              <SelectField label="Student" value={form.student || ""} onChange={event => set("student", event.target.value)} options={[["", "Select student"], ...studentOptions.map(student => [getId(student), `${student.name} · ${student.email} · ${student.className || "—"}`])]} required />
              <Field label="Date" type="date" value={form.date || new Date().toISOString().slice(0, 10)} onChange={event => set("date", event.target.value)} required />
              <SelectField label="Attendance status" value={form.status || "present"} onChange={event => set("status", event.target.value)} options={["present", "absent", "late", "leave"].map(value => [value, value])} />
              <Field label="Note (optional)" value={form.note || ""} onChange={event => set("note", event.target.value)} />
            </>
          )}
          {page === "marks" && (
            <>
              <SelectField label="Student" value={form.student || ""} onChange={event => set("student", event.target.value)} options={[["", "Select student"], ...studentOptions.map(student => [getId(student), `${student.name} · ${student.email} · ${student.className || "—"}`])]} required />
              <Field label="Subject" value={form.subject || ""} onChange={event => set("subject", event.target.value)} required />
              <Field label="Exam / assessment" value={form.exam || ""} onChange={event => set("exam", event.target.value)} required />
              <Field label="Score" type="number" min="0" value={form.score ?? ""} onChange={event => set("score", event.target.value)} required />
              <Field label="Maximum marks" type="number" min="1" value={form.maxScore ?? 100} onChange={event => set("maxScore", event.target.value)} required />
              <SelectField label="Publish to student" value={String(form.published || false)} onChange={event => set("published", event.target.value === "true")} options={[["false", "Keep as draft"], ["true", "Publish result"]]} />
            </>
          )}
          {page === "notes" && (
            <>
              <Field label="Title" value={form.title || ""} onChange={event => set("title", event.target.value)} required />
              <Field label="Subject" value={form.subject || ""} onChange={event => set("subject", event.target.value)} />
              <Field label="Class (optional)" value={form.className || ""} onChange={event => set("className", event.target.value)} />
              <TextArea label="Notes / description" value={form.body || ""} onChange={event => set("body", event.target.value)} required />
              <Field label="Resource URL (optional)" value={form.fileUrl || ""} onChange={event => set("fileUrl", event.target.value)} placeholder="https://…" />
              <Field label="Or upload a file (PDF/DOC/Image, max 10 MB)" type="file" accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp" onChange={event => setNoteFile(event.target.files?.[0] || null)} />
            </>
          )}
          {page === "timetable" && (
            <>
              <Field label="Class / grade" value={form.className || ""} onChange={event => set("className", event.target.value)} required />
              <SelectField label="Day" value={form.day || "Monday"} onChange={event => set("day", event.target.value)} options={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(value => [value, value])} />
              <Field label="Subject" value={form.subject || ""} onChange={event => set("subject", event.target.value)} required />
              <Field label="Room" value={form.room || ""} onChange={event => set("room", event.target.value)} />
              <Field label="Start time" type="time" value={form.startTime || ""} onChange={event => set("startTime", event.target.value)} required />
              <Field label="End time" type="time" value={form.endTime || ""} onChange={event => set("endTime", event.target.value)} required />
            </>
          )}
          {page === "admissions" && user.role === "admin" && (
        <form className="panel backdate-requests-panel no-print" onSubmit={saveAdmissionSettings}>
          <div className="panel-heading" style={{ marginBottom: 12 }}>
            <div>
              <h3>Admissions Window Control</h3>
              <p>Control whether the public /admission form accepts new applications.</p>
            </div>
            <span className={`status-pill ${admSettings.isOpen ? "paid" : "pending"}`}>
              {admSettings.isOpen ? "LIVE: OPEN" : "LIVE: CLOSED"}
            </span>
          </div>
          <div className="form-grid">
            <SelectField
              label="Admissions Status"
              value={String(Boolean(admSettings.admissionsOpen))}
              onChange={e => setAdmSettings(p => ({ ...p, admissionsOpen: e.target.value === "true" }))}
              options={[["true", "Open (Accept Applications)"], ["false", "Closed (Lock Public Form)"]]}
            />
            <Field
              label="Academic Year"
              value={admSettings.admissionAcademicYear || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionAcademicYear: e.target.value }))}
              placeholder="2026–27"
            />
            <Field
              label="Start Date (optional)"
              type="date"
              value={admSettings.admissionStartDate || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionStartDate: e.target.value }))}
            />
            <Field
              label="End Date / Deadline (optional)"
              type="date"
              value={admSettings.admissionEndDate || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionEndDate: e.target.value }))}
            />
            <div className="field-wide">
              <Field
                label="Closed Message (shown publicly when closed)"
                value={admSettings.admissionClosedMessage || ""}
                onChange={e => setAdmSettings(p => ({ ...p, admissionClosedMessage: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={admSaving}>
              {admSaving ? "Saving…" : "Save Window Settings"}
            </button>
          </div>
        </form>
      )}

      {page === "fees" && (
            <>
              <SelectField label="Student" value={form.student || ""} onChange={event => set("student", event.target.value)} options={[["", "Select student"], ...studentOptions.map(student => [getId(student), `${student.name} · ${student.email} · ${student.className || "—"}`])]} required />
              <Field label="Fee title" value={form.title || ""} onChange={event => set("title", event.target.value)} required />
              <Field label="Amount (₹)" type="number" min="0" value={form.amount ?? ""} onChange={event => set("amount", event.target.value)} required />
              <Field label="Due date" type="date" value={form.dueDate || ""} onChange={event => set("dueDate", event.target.value)} />
              <SelectField label="Status" value={form.status || "due"} onChange={event => set("status", event.target.value)} options={[["due", "Due"], ["partial", "Partial"], ["paid", "Paid"], ["overdue", "Overdue"]]} />
            </>
          )}
          {page === "announcements" && (
            <>
              <Field label="Title" value={form.title || ""} onChange={event => set("title", event.target.value)} required />
              <SelectField label="Category" value={form.category || "General"} onChange={event => set("category", event.target.value)} options={["General", "Academic", "Exam", "Holiday", "Fee Notice", "Event", "Admission"].map(v => [v, v])} />
              <SelectField label="Audience" value={form.audience || "all"} onChange={event => set("audience", event.target.value)} options={[["all", "Everyone"], ["student", "Students"], ["teacher", "Teachers"], ["parent", "Parents"]]} />
              <SelectField label="Class" value={form.className || "All Classes"} onChange={event => set("className", event.target.value)} options={["All Classes", "JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"].map(v => [v, v === "All Classes" ? v : `Class ${v}`])} />
              <Field label="Short summary (optional)" value={form.summary || ""} onChange={event => set("summary", event.target.value)} placeholder="Brief summary for notice card" />
              <SelectField label="Academic year" value={form.academicYear || "2026-27"} onChange={event => set("academicYear", event.target.value)} options={["2026-27", "2025-26", "2024-25"].map(v => [v, v])} />
              <SelectField label="Visibility" value={String(Boolean(form.isPublic))} onChange={event => set("isPublic", event.target.value === "true")} options={[["true", "Public (General Notice Board)"], ["false", "Internal Only (Logged-in users)"]]} />
              <SelectField label="Pin to top?" value={String(Boolean(form.pinned))} onChange={event => set("pinned", event.target.value === "true")} options={[["false", "No"], ["true", "Yes — Pin Notice"]]} />
              <SelectField label="Status" value={String(form.published !== false)} onChange={event => set("published", event.target.value === "true")} options={[["true", "Published"], ["false", "Draft / Unpublished"]]} />
              <Field label="Attachment (PDF/DOC/Image, optional)" type="file" accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp" onChange={event => setNoteFile(event.target.files?.[0] || null)} />
              <TextArea label="Full notice message" value={form.message || ""} onChange={event => set("message", event.target.value)} required />
            </>
          )}
        </FormPanel>
      )}

      {page === "admissions" && user.role === "admin" && (
        <form className="panel backdate-requests-panel no-print" onSubmit={saveAdmissionSettings}>
          <div className="panel-heading" style={{ marginBottom: 12 }}>
            <div>
              <h3>Admissions Window Control</h3>
              <p>Control whether the public /admission form accepts new applications.</p>
            </div>
            <span className={`status-pill ${admSettings.isOpen ? "paid" : "pending"}`}>
              {admSettings.isOpen ? "LIVE: OPEN" : "LIVE: CLOSED"}
            </span>
          </div>
          <div className="form-grid">
            <SelectField
              label="Admissions Status"
              value={String(Boolean(admSettings.admissionsOpen))}
              onChange={e => setAdmSettings(p => ({ ...p, admissionsOpen: e.target.value === "true" }))}
              options={[["true", "Open (Accept Applications)"], ["false", "Closed (Lock Public Form)"]]}
            />
            <Field
              label="Academic Year"
              value={admSettings.admissionAcademicYear || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionAcademicYear: e.target.value }))}
              placeholder="2026–27"
            />
            <Field
              label="Start Date (optional)"
              type="date"
              value={admSettings.admissionStartDate || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionStartDate: e.target.value }))}
            />
            <Field
              label="End Date / Deadline (optional)"
              type="date"
              value={admSettings.admissionEndDate || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionEndDate: e.target.value }))}
            />
            <div className="field-wide">
              <Field
                label="Closed Message (shown publicly when closed)"
                value={admSettings.admissionClosedMessage || ""}
                onChange={e => setAdmSettings(p => ({ ...p, admissionClosedMessage: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={admSaving}>
              {admSaving ? "Saving…" : "Save Window Settings"}
            </button>
          </div>
        </form>
      )}

      {page === "fees" && (
        <>
          <BankDetailsCard compact />
          <div className="fee-summary-bar no-print">
            <div className="fee-sum-card paid"><span>Total Collected</span><strong>₹{feeTotals.collected.toLocaleString("en-IN")}</strong></div>
            <div className="fee-sum-card due"><span>Total Pending</span><strong>₹{feeTotals.pending.toLocaleString("en-IN")}</strong></div>
            <div className="fee-sum-card total"><span>Total Records</span><strong>{filtered.length}</strong></div>
          </div>
        </>
      )}

      {page === "attendance" && isTeacher && isPastDate(dateFilter) && (
        hasApprovedBackdate(classFilter !== "All" ? classFilter : teacherClasses[0], dateFilter) ? (
          <div className="backdate-lock-banner approved no-print">
            <span><b>Backdated Edit Approved:</b> You can update attendance for {dateFilter}. The lock resets automatically after saving.</span>
          </div>
        ) : (
          <div className="backdate-lock-banner no-print">
            <span><b>Past Date Locked ({dateFilter}):</b> Teachers can only edit today&apos;s attendance unless approved by Admin / Principal.</span>
            <button type="button" className="outline-btn" onClick={() => { setBackdateForm({ className: classFilter !== "All" ? classFilter : (teacherClasses[0] || ""), date: dateFilter, reason: "" }); setShowBackdateModal(true); }}>
              Request Backdated Edit
            </button>
          </div>
        )
      )}

      {page === "attendance" && user.role === "admin" && backdateRequests.filter(r => r.status === "pending").length > 0 && (
        <div className="panel backdate-requests-panel no-print">
          <div className="panel-heading" style={{ marginBottom: 10 }}>
            <div>
              <h3>Pending Backdated Attendance Requests</h3>
              <p>Approve temporary edit permission for a specific teacher, class, and past date.</p>
            </div>
          </div>
          {backdateRequests.filter(r => r.status === "pending").map(req => (
            <div key={req._id} className="backdate-req-row">
              <div>
                <b>{req.teacherName} · Class {req.className} · {req.date}</b>
                <small>Reason: {req.reason}</small>
              </div>
              <div className="row-actions">
                <button type="button" className="primary-btn" style={{ padding: "7px 12px" }} onClick={() => reviewBackdateRequest(req._id, "approved")}>Approve</button>
                <button type="button" className="outline-btn" style={{ padding: "7px 12px", color: "#7f1d1d", borderColor: "#fecaca" }} onClick={() => reviewBackdateRequest(req._id, "rejected")}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showBackdateModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setShowBackdateModal(false)}>
          <form className="confirm-modal" onClick={e => e.stopPropagation()} onSubmit={submitBackdateRequest}>
            <h3>Request Backdated Attendance Edit</h3>
            <p>Admin / Principal approval is required to unlock editing for a past date.</p>
            <div style={{ display: "grid", gap: 12, marginBottom: 18 }}>
              <SelectField label="Class" value={backdateForm.className} onChange={e => setBackdateForm(p => ({ ...p, className: e.target.value }))} options={[["", "Select class"], ...classOptions.map(c => [c, c === "JKG" || c === "SKG" ? c : `Class ${c}`])]} required />
              <Field label="Past Date" type="date" max={todayIso} value={backdateForm.date} onChange={e => setBackdateForm(p => ({ ...p, date: e.target.value }))} required />
              <TextArea label="Reason for backdated edit" value={backdateForm.reason} onChange={e => setBackdateForm(p => ({ ...p, reason: e.target.value }))} placeholder="e.g., Network issue during morning assembly" required />
            </div>
            <div className="confirm-modal-actions">
              <button type="button" className="outline-btn" onClick={() => setShowBackdateModal(false)}>Cancel</button>
              <button type="submit" className="primary-btn">Send Request</button>
            </div>
          </form>
        </div>
      )}

      {["attendance", "marks", "notes", "fees", "admissions"].includes(page) && (
        <TableFilterBar
          search={localSearch}
          onSearch={setLocalSearch}
          classFilter={classFilter}
          onClassChange={v => { setClassFilter(v); setVisibleCount(20); }}
          classOptions={isTeacher && ["attendance", "marks", "notes"].includes(page) ? teacherClasses : null}
          tabs={
            page === "fees"
              ? [["all", "All"], ["pending", "Pending"], ["partial", "Partial"], ["paid", "Paid"], ["overdue", "Overdue"]]
              : page === "admissions"
                ? [["all", "All"], ["new", "New"], ["contacted", "Contacted"], ["documents", "Documents"], ["accepted", "Accepted"], ["rejected", "Rejected"]]
                : undefined
          }
          activeTab={statusTab}
          onTabChange={v => { setStatusTab(v); setVisibleCount(20); }}
          extra={
            <>
              {page === "attendance" && (
                <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="tfb-date" aria-label="Filter by date" />
              )}
              {page === "marks" && (
                <select value={examFilter} onChange={e => setExamFilter(e.target.value)}>
                  <option value="All">All Exams</option>
                  {examChoices.map(ex => <option key={ex} value={ex}>{ex}</option>)}
                </select>
              )}
              {["marks", "notes"].includes(page) && (
                <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}>
                  <option value="All">All Subjects</option>
                  {subjectChoices.map(sb => <option key={sb} value={sb}>{sb}</option>)}
                </select>
              )}
            </>
          }
        />
      )}

      {page === "timetable" ? (
        loading ? <Loading /> : (
          <WeeklyTimetableGrid
            items={items}
            teachers={teachersList}
            mode={ttMode}
            onModeChange={setTtMode}
            selectedClass={ttClass}
            onClassChange={setTtClass}
            selectedTeacher={ttTeacher}
            onTeacherChange={setTtTeacher}
            canEdit={user.role === "admin"}
            onEdit={startEdit}
            onDelete={removeRecord}
            readOnly={user.role === "parent" || user.role === "student"}
            teacherMode={isTeacher}
            allowedClasses={
              isTeacher
                ? teacherClasses
                : (user.role === "parent" || user.role === "student"
                    ? [...new Set(items.map(i => String(i.className || "")).filter(Boolean))]
                    : null)
            }
          />
        )
      ) : (
      <div className="panel table-panel">
        <div className="table-toolbar">
          <div>
            <b>{({ attendance: "Attendance records", marks: "Assessment records", notes: "Learning resources", timetable: "Scheduled periods", admissions: "Admission enquiries", fees: "Fee ledger", announcements: "School announcements", activity: "Recent activity" })[page]}</b>
            <small>{filtered.length} records</small>
          </div>
          <button type="button" className="icon-button" onClick={() => setRefresh(value => value + 1)} title="Refresh" aria-label="Refresh records">
            <RefreshCw size={16} className={loading ? "spin-icon" : ""} />
          </button>
        </div>
        {loading ? <Loading /> : visibleItems.length ? (
          <>
          <div className="table-scroll" tabIndex="0" role="region" aria-label={c.title}>
            <table>
              <thead>
                <tr>
                  {(page === "attendance"
                    ? ["Student", "Date", "Status", "Note"]
                    : page === "marks"
                      ? ["Student", "Subject", "Exam", "Score", "Result"]
                      : page === "notes"
                        ? ["Title", "Subject", "Class", "Resource"]
                        : page === "timetable"
                          ? ["Class", "Day", "Time", "Subject", "Teacher"]
                          : page === "admissions"
                            ? ["Applicant", "Parent", "Class", "Contact", "Status", "Update"]
                            : page === "fees"
                              ? ["Student", "Fee", "Amount", "Due date", "Status"]
                              : page === "announcements"
                                ? ["Announcement", "Audience", "Published"]
                                : ["Actor", "Action", "Entity", "Details", "When"]
                  ).map(heading => <th key={heading}>{heading}</th>)}
                  {canManage && editableResources[page] && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {visibleItems.map((item, index) => (
                  <tr key={getId(item) || index}>
                    {page === "attendance" && (
                      <>
                        <td>{item.student?.name || String(item.student || "").slice(-8)}</td>
                        <td>{item.date}</td>
                        <td><span className={`status-pill ${item.status === "present" ? "paid" : "pending"}`}>{item.status}</span></td>
                        <td>{item.note || "—"}</td>
                      </>
                    )}
                    {page === "marks" && (
                      <>
                        <td>{item.student?.name || String(item.student || "").slice(-8)}</td>
                        <td>{item.subject}</td>
                        <td>{item.exam}</td>
                        <td>{item.score}/{item.maxScore}</td>
                        <td>
                          <div className="row-actions">
                            <span className={`status-pill ${item.published ? "paid" : "pending"}`}>{item.published ? "Published" : "Draft"}</span>
                            <button type="button" className="row-action" onClick={() => openReportCard(item)}><FileText size={12} /> Report card</button>
                          </div>
                        </td>
                        {canManage && (
                          <td>
                            {canEditMarkItem(item) ? (
                              <div className="row-actions">
                                <button type="button" className="row-action" onClick={() => startEdit(item)}>Edit</button>
                                <button type="button" className="row-action danger" onClick={() => removeRecord(item)}>Delete</button>
                              </div>
                            ) : (
                              <small style={{ color: "#475569", fontWeight: 600 }}>Read-only</small>
                            )}
                          </td>
                        )}
                      </>
                    )}
                    {page === "notes" && (
                      <>
                        <td><b>{item.title}</b><p className="cell-sub">{item.body}</p></td>
                        <td>{item.subject || "—"}</td>
                        <td>{item.className || "All classes"}</td>
                        <td>
                          {item.fileUrl ? (
                            item.fileUrl.startsWith("/api/uploads/") ? (
                              <a href={fileUrl(item.fileUrl)} download={item.fileName || "resource"}>Download file ↓</a>
                            ) : (
                              <a href={item.fileUrl} target="_blank" rel="noreferrer">Open resource ↗</a>
                            )
                          ) : "Text note"}
                        </td>
                        {canManage && (
                          <td>
                            {canEditMarkItem(item) ? (
                              <div className="row-actions">
                                <button type="button" className="row-action" onClick={() => startEdit(item)}>Edit</button>
                                <button type="button" className="row-action danger" onClick={() => removeRecord(item)}>Delete</button>
                              </div>
                            ) : (
                              <small style={{ color: "#475569", fontWeight: 600 }}>Read-only</small>
                            )}
                          </td>
                        )}
                      </>
                    )}
                    {page === "timetable" && (
                      <>
                        <td>{item.className}</td>
                        <td>{item.day}</td>
                        <td>{item.startTime}–{item.endTime}</td>
                        <td><b>{item.subject}</b></td>
                        <td>{item.teacher?.name || "—"}</td>
                        {canManage && (
                          <td>
                            {canEditMarkItem(item) ? (
                              <div className="row-actions">
                                <button type="button" className="row-action" onClick={() => startEdit(item)}>Edit</button>
                                <button type="button" className="row-action danger" onClick={() => removeRecord(item)}>Delete</button>
                              </div>
                            ) : (
                              <small style={{ color: "#475569", fontWeight: 600 }}>Read-only</small>
                            )}
                          </td>
                        )}
                      </>
                    )}
                    {page === "admissions" && (
                      <>
                        <td><b>{item.studentName}</b><p className="cell-sub">{item.email}</p></td>
                        <td>{item.parentName || "—"}</td>
                        <td>{item.applyingClass || "—"}</td>
                        <td>{item.phone}</td>
                        <td><span className={`status-pill ${item.status === "accepted" ? "paid" : "pending"}`}>{item.status}</span></td>
                        <td>
                          <select
                            className="inline-select"
                            aria-label={`Status for ${item.studentName}`}
                            value={item.status}
                            onChange={async event => {
                              try {
                                await api.patch(`/admissions/${getId(item)}`, { status: event.target.value });
                                setRefresh(value => value + 1);
                              } catch (err) {
                                setError(err.response?.data?.message || "Update failed");
                              }
                            }}
                          >
                            {["new", "contacted", "documents", "accepted", "rejected"].map(value => <option key={value}>{value}</option>)}
                          </select>
                        </td>
                      </>
                    )}
                    {page === "admissions" && user.role === "admin" && (
        <form className="panel backdate-requests-panel no-print" onSubmit={saveAdmissionSettings}>
          <div className="panel-heading" style={{ marginBottom: 12 }}>
            <div>
              <h3>Admissions Window Control</h3>
              <p>Control whether the public /admission form accepts new applications.</p>
            </div>
            <span className={`status-pill ${admSettings.isOpen ? "paid" : "pending"}`}>
              {admSettings.isOpen ? "LIVE: OPEN" : "LIVE: CLOSED"}
            </span>
          </div>
          <div className="form-grid">
            <SelectField
              label="Admissions Status"
              value={String(Boolean(admSettings.admissionsOpen))}
              onChange={e => setAdmSettings(p => ({ ...p, admissionsOpen: e.target.value === "true" }))}
              options={[["true", "Open (Accept Applications)"], ["false", "Closed (Lock Public Form)"]]}
            />
            <Field
              label="Academic Year"
              value={admSettings.admissionAcademicYear || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionAcademicYear: e.target.value }))}
              placeholder="2026–27"
            />
            <Field
              label="Start Date (optional)"
              type="date"
              value={admSettings.admissionStartDate || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionStartDate: e.target.value }))}
            />
            <Field
              label="End Date / Deadline (optional)"
              type="date"
              value={admSettings.admissionEndDate || ""}
              onChange={e => setAdmSettings(p => ({ ...p, admissionEndDate: e.target.value }))}
            />
            <div className="field-wide">
              <Field
                label="Closed Message (shown publicly when closed)"
                value={admSettings.admissionClosedMessage || ""}
                onChange={e => setAdmSettings(p => ({ ...p, admissionClosedMessage: e.target.value }))}
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={admSaving}>
              {admSaving ? "Saving…" : "Save Window Settings"}
            </button>
          </div>
        </form>
      )}

      {page === "fees" && (
                      <>
                        <td>{item.student?.name || String(item.student || "").slice(-8)}</td>
                        <td>{item.title}</td>
                        <td>₹{Number(item.amount).toLocaleString("en-IN")}</td>
                        <td>{item.dueDate || "—"}</td>
                        <td>
                          <div className="row-actions">
                            {user.role === "admin" ? (
                              <select
                                className="inline-select"
                                aria-label={`Fee status for ${item.title}`}
                                value={["paid", "due", "partial", "overdue"].includes(item.status) ? item.status : "due"}
                                onChange={async event => {
                                  try {
                                    await api.patch(`/fees/${getId(item)}`, { status: event.target.value });
                                    setRefresh(value => value + 1);
                                  } catch (err) {
                                    setError(err.response?.data?.message || "Fee update failed.");
                                  }
                                }}
                              >
                                <option value="paid">Paid</option>
                                <option value="partial">Partial</option>
                                <option value="due">Pending</option>
                                <option value="overdue">Overdue</option>
                              </select>
                            ) : (
                              <span className={`status-pill ${item.status === "paid" ? "paid" : item.status === "overdue" ? "overdue" : "pending"}`}>{item.status}</span>
                            )}
                            {["parent", "student"].includes(user.role) && ["due", "pending", "partial", "overdue"].includes(item.status) && (
                              <button type="button" className="primary-btn pay-now-btn" onClick={() => setPayModalFee(item)}>
                                <Wallet size={12} /> Pay Now
                              </button>
                            )}
                            {["paid", "partial"].includes(item.status) && (
                              <button type="button" className="row-action" onClick={() => openReceipt(item)}><FileText size={12} /> View / Download Receipt</button>
                            )}
                          </div>
                        </td>
                      </>
                    )}
                    {page === "announcements" && (
                      <>
                        <td>
                          <b>{item.pinned ? "📌 " : ""}{item.title}</b>
                          <p className="cell-sub">{item.refNo ? `${item.refNo} · ` : ""}{item.category || "General"} · {item.summary || item.message}</p>
                        </td>
                        <td>
                          <span className="role-pill student">{item.isPublic ? "Public" : "Internal"}</span>{" "}
                          <span className="role-pill teacher">{item.audience}</span>
                        </td>
                        <td>
                          <span className={`status-pill ${item.published !== false ? "paid" : "pending"}`}>{item.published !== false ? "Published" : "Draft"}</span>
                          <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 3 }}>{new Date(item.publishedAt || item.createdAt).toLocaleDateString()}</div>
                        </td>
                        {canManage && (
                          <td>
                            <div className="row-actions">
                              <button type="button" className="row-action" onClick={async () => { await api.patch(`/announcements/${item._id}`, { pinned: !item.pinned }); setRefresh(v => v + 1); }}>{item.pinned ? "Unpin" : "Pin"}</button>
                              <button type="button" className="row-action" onClick={async () => { await api.patch(`/announcements/${item._id}`, { isPublic: !item.isPublic }); setRefresh(v => v + 1); }}>{item.isPublic ? "Make internal" : "Make public"}</button>
                              <button type="button" className="row-action" onClick={() => startEdit(item)}>Edit</button>
                              <button type="button" className="row-action danger" onClick={() => removeRecord(item)}>Delete</button>
                            </div>
                          </td>
                        )}
                      </>
                    )}
                    {page === "activity" && (
                      <>
                        <td>{item.actorName || "System"}</td>
                        <td>{item.action}</td>
                        <td>{item.entity}</td>
                        <td>{item.details}</td>
                        <td>{new Date(item.createdAt).toLocaleString()}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationFooter shown={visibleCount} total={filtered.length} onShowMore={() => setVisibleCount(v => v + 20)} />
          </>
        ) : (
          <Empty
            image={emptyImg}
            title="Nothing here yet"
            desc="When records are created, they will appear here. Use the available action to add your first record."
          />
        )}
      </div>
      )}

      {page === "admissions" && (
        <div className="public-admission-hint">
          <div className="quick-icon"><FileText size={18} /></div>
          <div><b>Public admission enquiry form</b><p>Families can submit enquiries without signing in.</p></div>
          <Link className="outline-btn" to="/admission">Open form <ArrowUpRight size={14} /></Link>
        </div>
      )}

      {payModalFee && (
        <FeePaymentModal
          fee={payModalFee}
          onClose={() => setPayModalFee(null)}
          onPaid={data => {
            setPayModalFee(null);
            setSuccess(data.message || "Payment completed successfully.");
            setRefresh(value => value + 1);
            if (data.fee) openReceipt(data.fee);
          }}
        />
      )}
    </div>
  );
}

function FeePaymentModal({ fee, onClose, onPaid }) {
  const total = Number(fee.amount || 0);
  const alreadyPaid = fee.status === "paid" ? total : Number(fee.paidAmount || 0);
  const balance = Math.max(0, total - alreadyPaid);
  const student = typeof fee.student === "object" && fee.student ? fee.student : {};

  const [paymentMode, setPaymentMode] = useState("UPI");
  const [amount, setAmount] = useState(String(balance));
  const [transactionRef, setTransactionRef] = useState("");
  const [paying, setPaying] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const handlePay = async event => {
    event.preventDefault();
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrMsg("Enter a valid payment amount greater than ₹0.");
      return;
    }
    if (numericAmount > balance) {
      setErrMsg(`Amount cannot exceed the remaining balance of ₹${balance.toLocaleString("en-IN")}.`);
      return;
    }
    setPaying(true);
    setErrMsg("");
    try {
      const res = await api.post(`/fees/${getId(fee)}/pay`, {
        paymentMode,
        amount: numericAmount,
        transactionRef: transactionRef.trim(),
      });
      onPaid(res.data);
    } catch (err) {
      setErrMsg(err.response?.data?.message || "Payment failed. Please try again.");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="panel fee-pay-modal" role="dialog" aria-modal="true" aria-label="Pay School Fee" onMouseDown={event => event.stopPropagation()}>
        <div className="panel-heading">
          <div>
            <div className="eyebrow">SECURE FEE PAYMENT</div>
            <h3 style={{ marginTop: 4 }}>{fee.title}</h3>
            <p>
              {student.name || "Student"}
              {student.className ? ` · Class ${student.className}${student.section ? `-${student.section}` : ""}` : ""}
              {fee.dueDate ? ` · Due ${fee.dueDate}` : ""}
            </p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close payment modal"><X size={17} /></button>
        </div>

        <div className="fee-pay-breakdown">
          <div><span>Total Fee</span><b>₹{total.toLocaleString("en-IN")}</b></div>
          <div><span>Already Paid</span><b>₹{alreadyPaid.toLocaleString("en-IN")}</b></div>
          <div className="fee-pay-due"><span>Amount Due</span><strong>₹{balance.toLocaleString("en-IN")}</strong></div>
        </div>

        <BankDetailsCard compact />

        {errMsg && <div className="notice error" role="alert">{errMsg}</div>}

        <form onSubmit={handlePay} className="fee-pay-form">
          <div className="field">
            <label>Payment Mode</label>
            <div className="fee-mode-grid">
              {["UPI", "Bank Transfer", "Card"].map(mode => (
                <button
                  key={mode}
                  type="button"
                  className={`fee-mode-pill ${paymentMode === mode ? "active" : ""}`}
                  onClick={() => setPaymentMode(mode)}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <Field
              label="Amount to Pay (₹)"
              type="number"
              min="1"
              max={balance}
              step="1"
              value={amount}
              onChange={event => setAmount(event.target.value)}
              required
            />
            <Field
              label="Transaction Reference (Optional)"
              value={transactionRef}
              onChange={event => setTransactionRef(event.target.value)}
              placeholder="e.g. UPI UTR / Ref No."
            />
          </div>

          <div className="form-actions">
            <button type="button" className="outline-btn" onClick={onClose} disabled={paying}>Cancel</button>
            <button type="submit" className="primary-btn" disabled={paying}>
              {paying ? <><span className="tiny-spinner" /> Processing…</> : <><CheckCircle2 size={15} /> Confirm Payment (₹{Number(amount || 0).toLocaleString("en-IN")})</>}
            </button>
          </div>
          <small className="fee-pay-note">Demo payment confirmation: generates an official receipt with Principal digital signature &amp; stamp and logs the transaction.</small>
        </form>
      </div>
    </div>
  );
}

function Profile({ user, scope, setUser, back }) {
  const [otp, setOtp] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setError("");
    setNotice("");
    setSending(true);
    try {
      const response = await api.post("/auth/email-otp");
      setNotice(`${response.data.message} Check your inbox, or the server terminal in local development.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send verification code.");
    } finally {
      setSending(false);
    }
  };

  const verify = async event => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await api.post("/auth/verify-email", { otp });
      setUser(response.data.user);
      localStorage.setItem("ss_user", JSON.stringify(response.data.user));
      setNotice(response.data.message);
      setOtp("");
    } catch (err) {
      setError(err.response?.data?.message || "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const isAdmin = scope === "admin" || user.role === "admin";
  return (
    <div className="content-wrap">
      <PageHeading
        back={back}
        eyebrow="YOUR ACCOUNT"
        title="Profile & security"
        desc="Manage your profile and keep your account protected."
      />
      <div className="profile-grid">
        <div className="panel profile-card">
          <div className="profile-cover"><div className="profile-avatar">{user.name?.slice(0, 1) || "U"}</div></div>
          <div className="profile-body">
            <h2>{user.name}</h2>
            <span className={`role-pill ${user.role}`}>{user.role}{isAdmin ? " · restricted" : ""}</span>
            <div className="profile-info">
              <div><span>Email address</span><b>{user.email}</b></div>
              <div><span>Email verification</span><b className={user.emailVerified ? "verified-text" : "unverified-text"}>{isAdmin ? "Administrative account" : user.emailVerified ? "Verified" : "Not verified yet"}</b></div>
              <div><span>Account type</span><b>{user.role ? user.role[0].toUpperCase() + user.role.slice(1) : "User"}</b></div>
              <div><span>Class / grade</span><b>{user.className || "Not assigned"}</b></div>
            </div>
          </div>
        </div>
        <div className="panel verify-card">
          <div className="verify-symbol"><MailCheck size={24} /></div>
          <div className="eyebrow">ACCOUNT SECURITY</div>
          <h3>{isAdmin ? "Administrative access" : "Verify your email"}</h3>
          <p className="muted">
            {isAdmin
              ? "This account signs in through the restricted admin portal and is excluded from regular student, teacher and parent directories."
              : "You can use SchoolSphere without email OTP during registration. Verification is available here whenever you're ready."}
          </p>
          {notice && <div className="notice success" role="status">{notice}</div>}
          {error && <div className="notice error" role="alert">{error}</div>}
          {!isAdmin && !user.emailVerified && (
            <>
              <button type="button" className="primary-btn full" onClick={send} disabled={sending}>
                {sending ? <><span className="tiny-spinner" /> Sending…</> : <>Send verification code <ArrowUpRight size={16} /></>}
              </button>
              <form className="verify-form" onSubmit={verify}>
                <Field label="6-digit verification code" value={otp} onChange={event => setOtp(event.target.value)} placeholder="000000" inputMode="numeric" autoComplete="one-time-code" required />
                <button type="submit" className="outline-btn full" disabled={busy || otp.length < 6}>
                  {busy ? <><span className="tiny-spinner dark-spinner" /> Verifying…</> : "Verify email"}
                </button>
              </form>
            </>
          )}
          {!isAdmin && user.emailVerified && (
            <div className="verified-banner"><CheckCircle2 size={18} /> Your email is verified.</div>
          )}
          <div className="security-list">
            <div><LockKeyhole size={16} /><span>Password is securely hashed</span></div>
            <div><ShieldCheck size={16} /><span>Role-based access controls</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdmissionPage() {
  const [form, setForm] = useState({ studentName: "", parentName: "", email: "", phone: "", applyingClass: "" });
  const [windowInfo, setWindowInfo] = useState({ isOpen: true, admissionAcademicYear: "2026–27", admissionEndDate: "", admissionStartDate: "", admissionClosedMessage: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/admissions/status")
      .then(res => { if (res.data) setWindowInfo(res.data); })
      .catch(() => {});
  }, []);

  const update = event => setForm(previous => ({ ...previous, [event.target.name]: event.target.value }));

  const handleSubmit = async event => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const response = await api.post("/admissions", form);
      setNotice(response.data.message);
      setForm({ studentName: "", parentName: "", email: "", phone: "", applyingClass: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit enquiry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="public-page">
      <div className="public-nav">
        <Link to="/" className="brand-lockup brand-link">
          <BrandLogo size={38} />
          <span>SchoolSphere<span className="brand-dot">.</span></span>
        </Link>
        <Link to="/login" className="public-nav-link">Portal sign in <ArrowUpRight size={15} /></Link>
      </div>
      <div className="public-hero">
        <div className="public-hero-back">
          <BackButton label="Back to portals" fallback="/login" />
        </div>
        <div className="eyebrow">CHETWODE CREST ACADEMY · ADMISSIONS {windowInfo.admissionAcademicYear || "2026–27"}</div>
        <div style={{ margin: "10px 0 6px" }}>
          <span className={`status-pill ${windowInfo.isOpen ? "paid" : "pending"}`} style={{ fontSize: 11, padding: "6px 12px" }}>
            {windowInfo.isOpen
              ? `Admissions Open${windowInfo.admissionEndDate ? ` · Deadline: ${windowInfo.admissionEndDate}` : ""}`
              : "Admissions Currently Closed"}
          </span>
        </div>
        <h1>A bright start<br />begins <em>right here.</em></h1>
        <p>Tell us a little about your family. Our admissions team will get in touch with next steps.</p>
        <div className="public-form panel">
          <div className="public-form-head">
            <div className="verify-symbol"><BrandLogo size={34} /></div>
            <div>
              <h2>{windowInfo.isOpen ? "Admission enquiry" : "Admissions closed"}</h2>
              <p>{windowInfo.isOpen ? "Fields marked * are required." : "Thank you for your interest in Chetwode Crest Academy."}</p>
            </div>
          </div>
          {!windowInfo.isOpen ? (
            <div className="notice error" role="status" style={{ marginBottom: 0 }}>
              <strong>Admissions Currently Closed</strong>
              <p style={{ margin: "6px 0 0" }}>
                {windowInfo.admissionClosedMessage || `Admissions for AY ${windowInfo.admissionAcademicYear || "2026–27"} are currently closed. Next cycle opens soon.`}
              </p>
              {windowInfo.admissionStartDate && windowInfo.beforeStart && (
                <p style={{ margin: "6px 0 0", fontWeight: 700 }}>Expected opening date: {windowInfo.admissionStartDate}</p>
              )}
            </div>
          ) : (
            <>
              {notice && <div className="notice success" role="status">{notice}</div>}
              {error && <div className="notice error" role="alert">{error}</div>}
              <form onSubmit={handleSubmit} className="form-grid">
                <Field label="Student's full name *" name="studentName" value={form.studentName} onChange={update} autoComplete="name" required />
                <Field label="Parent / guardian name" name="parentName" value={form.parentName} onChange={update} />
                <Field label="Email address" name="email" type="email" value={form.email} onChange={update} autoComplete="email" />
                <Field label="Contact phone *" name="phone" type="tel" value={form.phone} onChange={update} autoComplete="tel" required />
                <Field label="Applying for class" name="applyingClass" value={form.applyingClass} onChange={update} placeholder="e.g. Grade 6" />
                <button type="submit" className="primary-btn full field-wide" disabled={busy}>
                  {busy ? <><span className="tiny-spinner" /> Submitting…</> : <>Submit enquiry <ArrowUpRight size={15} /></>}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      <footer className="public-footer">© {new Date().getFullYear()} SchoolSphere ERP · Admissions portal</footer>
    </div>
  );
}

export default App;
