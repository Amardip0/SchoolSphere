import React, { useEffect, useMemo, useRef, useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { io } from "socket.io-client";
import { api, socketUrl, portalPath, fileUrl } from "./api";
import {
  GraduationCap, LayoutDashboard, Users, CalendarDays, ClipboardCheck, BookOpen,
  Wallet, MessageCircle, Settings, Bell, Search, Menu, X, LogOut, Plus, ArrowUpRight,
  TrendingUp, UserRound, ShieldCheck, Clock3, FileText, Megaphone, Activity,
  CheckCircle2, CircleHelp, Send, MailCheck, LockKeyhole, Eye, EyeOff, RefreshCw,
} from "lucide-react";

const roles = ["student", "teacher", "parent"];
const navByRole = {
  admin: [["Overview", "dashboard"], ["People", "people"], ["Attendance", "attendance"], ["Results", "marks"], ["Notes & resources", "notes"], ["Timetable", "timetable"], ["Admissions", "admissions"], ["Fees", "fees"], ["Live chat", "chat"], ["Announcements", "announcements"], ["Activity logs", "activity"], ["Profile", "profile"]],
  teacher: [["Overview", "dashboard"], ["Attendance", "attendance"], ["Results", "marks"], ["Notes & resources", "notes"], ["Timetable", "timetable"], ["Live chat", "chat"], ["Announcements", "announcements"], ["Profile", "profile"]],
  student: [["Overview", "dashboard"], ["My attendance", "attendance"], ["My results", "marks"], ["Notes & resources", "notes"], ["Timetable", "timetable"], ["Fees", "fees"], ["Live chat", "chat"], ["Announcements", "announcements"], ["Profile", "profile"]],
  parent: [["Overview", "dashboard"], ["Attendance", "attendance"], ["Results", "marks"], ["Timetable", "timetable"], ["Fees", "fees"], ["Announcements", "announcements"], ["Profile", "profile"]],
};
const icons = {
  Overview: LayoutDashboard, People: Users, Attendance: ClipboardCheck,
  "My attendance": ClipboardCheck, Results: TrendingUp, "My results": TrendingUp,
  "Notes & resources": BookOpen, Timetable: CalendarDays, Admissions: FileText,
  Fees: Wallet, "Live chat": MessageCircle, Announcements: Megaphone,
  "Activity logs": Activity, Profile: Settings,
};
const portals = {
  admin: {
    icon: ShieldCheck,
    title: "SchoolSphere Command Center — Restricted Administrative Access",
    subtitle: "Enterprise-grade control for authorized administrators. School-wide operations, access and audit.",
    eyebrow: "RESTRICTED ADMINISTRATIVE ACCESS",
    endpoint: "/auth/admin/login",
    register: false,
    forgot: false,
    badge: "ADMIN CONSOLE",
  },
  teacher: {
    icon: BookOpen,
    title: "Faculty & Educator Portal — Attendance, Grading & Notes",
    subtitle: "Plan lessons, mark registers and publish learning resources from one focused faculty workspace.",
    eyebrow: "FACULTY & EDUCATOR PORTAL",
    endpoint: "/auth/login/teacher",
    register: false,
    forgot: false,
    badge: "FACULTY WORKSPACE",
  },
  student: {
    icon: GraduationCap,
    title: "Student Hub — Timetables, Results, Notes & Fees",
    subtitle: "Your classes, results and resources in one calm, energetic place built for every school day.",
    eyebrow: "STUDENT HUB",
    endpoint: "/auth/login/student",
    register: true,
    forgot: true,
    badge: "STUDENT ACCESS",
  },
  parent: {
    icon: Users,
    title: "Parent Connect — Track Your Child's Progress, Attendance & Fees",
    subtitle: "Stay close to your child's learning with clear attendance, results and fee updates.",
    eyebrow: "PARENT CONNECT",
    endpoint: "/auth/login/parent",
    register: false,
    forgot: true,
    badge: "FAMILY ACCESS",
  },
};

function getToken() {
  return localStorage.getItem("ss_token");
}
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const printDocument = (title, body) => {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!doctype html><html><head><title>${escapeHtml(title)}</title><style>body{font-family:Arial,sans-serif;color:#1f2937;margin:40px;line-height:1.5}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 8px}.brand{color:#5b4bd6;font-weight:bold}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #d1d5db;padding:8px;text-align:left;font-size:12px}th{background:#f3f4f6}.meta{display:flex;gap:40px;margin-top:12px;font-size:12px}.meta b{display:block;color:#6b7280;font-size:10px;text-transform:uppercase}.total{font-size:16px;font-weight:bold;margin-top:18px}.footer{margin-top:36px;border-top:1px solid #d1d5db;padding-top:8px;font-size:10px;color:#6b7280}@media print{body{margin:18mm}button{display:none}}</style></head><body>${body}</body></html>`);
  win.document.close();
  setTimeout(() => { win.focus(); win.print(); }, 350);
};
const printReportCard = mark => {
  const student = typeof mark.student === "object" ? mark.student : {};
  const percentage = mark.maxScore ? Math.round((mark.score / mark.maxScore) * 100) : 0;
  printDocument("Report Card", `<div class="brand">Sunrise Academy · SchoolSphere ERP</div><h1>Student Report Card</h1><div class="meta"><div><b>Student</b>${escapeHtml(student.name || "Student")}</div><div><b>Class</b>${escapeHtml(student.className || "—")}</div><div><b>Email</b>${escapeHtml(student.email || "—")}</div></div><h2>Assessment</h2><table><tr><th>Subject</th><th>Exam</th><th>Score</th><th>Maximum</th><th>Percentage</th><th>Result</th></tr><tr><td>${escapeHtml(mark.subject)}</td><td>${escapeHtml(mark.exam)}</td><td>${escapeHtml(mark.score)}</td><td>${escapeHtml(mark.maxScore)}</td><td>${percentage}%</td><td>${mark.published ? "Published" : "Draft"}</td></tr></table><div class="footer">Generated ${escapeHtml(new Date().toLocaleString())} · Official academic record</div>`);
};
const printReceipt = fee => {
  const student = typeof fee.student === "object" ? fee.student : {};
  const receiptNo = fee.receiptNo || `SS-${String(fee._id || "").slice(-8)}`;
  printDocument("Fee Receipt", `<div class="brand">Sunrise Academy · SchoolSphere ERP</div><h1>Fee Receipt</h1><div class="meta"><div><b>Receipt no.</b>${escapeHtml(receiptNo)}</div><div><b>Student</b>${escapeHtml(student.name || "Student")}</div><div><b>Class</b>${escapeHtml(student.className || "—")}</div></div><h2>Payment details</h2><table><tr><th>Fee</th><th>Status</th><th>Due date</th><th>Amount</th></tr><tr><td>${escapeHtml(fee.title)}</td><td>${escapeHtml(fee.status)}</td><td>${escapeHtml(fee.dueDate || "—")}</td><td>₹${Number(fee.amount).toLocaleString("en-IN")}</td></tr></table><div class="total">Total paid: ₹${Number(fee.amount).toLocaleString("en-IN")}</div><div class="footer">Generated ${escapeHtml(new Date().toLocaleString())} · This receipt is an administrative record.</div>`);
};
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
    navigate("/", { replace: true });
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
    return <div className="loader-screen"><div className="brand-mark"><GraduationCap /></div><div className="spinner" /><span>Preparing your campus…</span></div>;
  }
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <PortalSelector />} />
      <Route path="/admin/login" element={user ? <Navigate to="/" replace /> : <AuthPage portal="admin" onLogin={login} />} />
      <Route path="/teacher/login" element={user ? <Navigate to="/" replace /> : <AuthPage portal="teacher" onLogin={login} />} />
      <Route path="/student/login" element={user ? <Navigate to="/" replace /> : <AuthPage portal="student" onLogin={login} />} />
      <Route path="/student/register" element={user ? <Navigate to="/" replace /> : <AuthPage portal="student" initialMode="register" onLogin={login} />} />
      <Route path="/parent/login" element={user ? <Navigate to="/" replace /> : <AuthPage portal="parent" onLogin={login} />} />
      <Route path="/admission" element={<AdmissionPage />} />
      <Route path="/*" element={user ? <Workspace user={user} scope={scope} onLogout={logout} setUser={setUser} /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}

function PortalSelector() {
  const navigate = useNavigate();
  const cards = [
    ["student", GraduationCap, "Student Hub", "Timetables, results, notes and fees."],
    ["teacher", BookOpen, "Faculty Portal", "Attendance, grading and lesson resources."],
    ["parent", Users, "Parent Connect", "Follow attendance, progress and fees."],
  ];
  return (
    <div className="public-page selector-page">
      <div className="public-nav">
        <div className="brand-lockup"><div className="brand-mark"><GraduationCap /></div><span>SchoolSphere<span className="brand-dot">.</span></span></div>
        <a href="/admission">Admission enquiry <ArrowUpRight size={15} /></a>
      </div>
      <div className="selector-hero">
        <div className="eyebrow">CHOOSE YOUR PORTAL</div>
        <h1>Welcome back to <em>your campus.</em></h1>
        <p>Pick the space that fits your role. Each portal has its own secure sign-in and workspace.</p>
        <div className="selector-grid">
          {cards.map(([key, Icon, title, desc]) => (
            <button key={key} className={`selector-card selector-${key}`} onClick={() => navigate(`/${key}/login`)}>
              <div className="selector-icon"><Icon size={25} /></div>
              <div><b>{title}</b><p>{desc}</p></div>
              <span>Continue <ArrowUpRight size={15} /></span>
            </button>
          ))}
        </div>
      </div>
      <footer className="public-footer">© {new Date().getFullYear()} SchoolSphere ERP · One connected campus</footer>
    </div>
  );
}

function PortalArt({ config, portal }) {
  const Icon = config.icon;
  return (
    <div className="auth-art">
      <div className="orb orb-one" /><div className="orb orb-two" />
      <div className="art-content">
        <div className="brand-lockup"><div className="brand-mark"><Icon /></div><span>SchoolSphere<span className="brand-dot">.</span></span></div>
        <div className="eyebrow">{config.eyebrow}</div>
        <h1>{config.title}</h1>
        <p>{config.subtitle}</p>
        <div className="art-stats">
          <div><strong>{portal === "admin" ? "01" : "24/7"}</strong><span>{portal === "admin" ? "Secure control" : "Campus in sync"}</span></div>
          <div><strong>{portal === "parent" ? "100%" : "Live"}</strong><span>{portal === "parent" ? "Family visibility" : "Updates as they happen"}</span></div>
        </div>
        <div className={`floating-card floating-${portal}`}>
          <div className="floating-icon">{portal === "admin" ? <LockKeyhole size={17} /> : <Icon size={17} />}</div>
          <div><b>{config.badge}</b><small>{portal === "admin" ? "Verified access only" : "Protected sign-in"}</small></div>
          <span className="live-dot" />
        </div>
      </div>
    </div>
  );
}

function AuthPage({ portal, onLogin, initialMode = "login" }) {
  const config = portals[portal];
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: "", email: "", password: "", otp: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const change = event => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (mode === "login") {
        const response = await api.post(config.endpoint, { email: form.email, password: form.password });
        onLogin(response.data);
      }
      if (mode === "register") {
        const response = await api.post("/auth/register", form);
        onLogin(response.data);
      }
      if (mode === "forgot") {
        const response = await api.post("/auth/forgot-password", { email: form.email });
        setNotice(response.data.message);
        setMode("reset");
      }
      if (mode === "reset") {
        const response = await api.post("/auth/reset-password", form);
        setNotice(response.data.message);
        setMode("login");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const modeLabel = mode === "login" ? "WELCOME BACK" : mode === "register" ? "YOUR NEXT CHAPTER" : "ACCOUNT RECOVERY";
  const heading = mode === "login" ? config.title : mode === "register" ? "Create your student account" : mode === "forgot" ? "Reset your password" : "Choose a new password";
  const description = mode === "login" ? config.subtitle : mode === "register" ? "Student accounts can be created here. Verification can wait until you are ready." : "We will guide you through a secure reset.";

  return (
    <div className={`auth-shell portal-${portal}`}>
      <PortalArt config={config} portal={portal} />
      <div className="auth-panel">
        <div className="mobile-brand brand-lockup"><div className="brand-mark"><config.icon /></div><span>SchoolSphere<span className="brand-dot">.</span></span></div>
        <div className="auth-card">
          <div className="eyebrow">{modeLabel}</div>
          <h2>{heading}</h2>
          <p className="muted">{description}</p>
          {notice && <div className="notice success">{notice}</div>}
          {error && <div className="notice error">{error}</div>}
          <form onSubmit={submit} className="auth-form">
            {mode === "register" && <Field label="Full name" name="name" value={form.name} onChange={change} placeholder="Your full name" required />}
            <Field label="Email address" name="email" type="email" value={form.email} onChange={change} placeholder="you@school.edu" required />
            {["login", "register"].includes(mode) && (
              <div className="field"><label>Password</label><div className="password-wrap">
                <input name="password" value={form.password} onChange={change} type={show ? "text" : "password"} minLength="8" placeholder="At least 8 characters" required />
                <button type="button" className="eye-button" onClick={() => setShow(!show)}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </div></div>
            )}
            {mode === "reset" && <><Field label="Email OTP" name="otp" value={form.otp} onChange={change} placeholder="6-digit code" required /><Field label="New password" name="password" value={form.password} onChange={change} type="password" placeholder="At least 8 characters" required /></>}
            <button className="primary-btn full" disabled={busy}>
              {busy ? <><span className="tiny-spinner" /> Please wait…</> : mode === "login" ? "Sign in" : mode === "register" ? "Create account" : mode === "forgot" ? "Send reset code" : "Reset password"}
              <ArrowUpRight size={17} />
            </button>
          </form>
          {config.forgot && mode === "login" && <button className="text-btn centered" onClick={() => { setMode("forgot"); setNotice(""); setError(""); }}>Forgot password?</button>}
          {config.forgot && mode === "forgot" && <button className="text-btn centered" onClick={() => setMode("reset")}>I already have a code</button>}
          {config.register && <div className="auth-switch">
            {mode === "register" ? "Already have an account?" : "New to SchoolSphere?"}
            <button onClick={() => { setMode(mode === "register" ? "login" : "register"); setNotice(""); setError(""); }}>
              {mode === "register" ? "Sign in" : "Create student account"}
            </button>
          </div>}
          <div className="security-note"><ShieldCheck size={15} /> Protected sign-in · Role-based access</div>
        </div>
        <div className="auth-footer">© {new Date().getFullYear()} SchoolSphere ERP <span>{config.badge.toLowerCase()}</span></div>
      </div>
    </div>
  );
}

function Workspace({ user, scope, onLogout, setUser }) {
  const [page, setPage] = useState("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const [socketReady, setSocketReady] = useState(false);
  const [toast, setToast] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const commandInputRef = useRef(null);
  const nav = navByRole[user.role] || navByRole.student;
  const socket = useMemo(() => io(socketUrl, { auth: { token: getToken() }, autoConnect: true }), []);
  const loadNotifications = () => api.get("/notifications")
    .then(response => {
      setNotifications(response.data);
      setUnread(response.data.filter(notification => !notification.read).length);
    })
    .catch(() => {});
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
  }, [socket]);
  useEffect(() => {
    const onKeyDown = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
        setTimeout(() => commandInputRef.current?.focus(), 0);
      }
      if (event.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const markRead = async id => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(previous => previous.map(notification => notification._id === id ? { ...notification, read: true } : notification));
      setUnread(previous => Math.max(0, previous - 1));
    } catch { return; }
  };
  const markAllRead = async () => {
    await Promise.all(notifications.filter(notification => !notification.read).map(notification => api.patch(`/notifications/${notification._id}/read`).catch(() => null)));
    setNotifications(previous => previous.map(notification => ({ ...notification, read: true })));
    setUnread(0);
  };
  const pageMap = {
    Overview: "dashboard", People: "people", Attendance: "attendance",
    "My attendance": "attendance", Results: "marks", "My results": "marks",
    "Notes & resources": "notes", Timetable: "timetable", Admissions: "admissions",
    Fees: "fees", "Live chat": "chat", Announcements: "announcements",
    "Activity logs": "activity", Profile: "profile",
  };
  const current = pageMap[page] || "dashboard";
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="side-brand"><div className="brand-mark"><GraduationCap /></div><div><b>SchoolSphere<span className="brand-dot">.</span></b><small>CAMPUS ERP</small></div><button className="mobile-close" onClick={() => setMobileNav(false)}><X /></button></div>
        <div className="school-switch"><div className="school-avatar">SS</div><div><b>Sunrise Academy</b><small>Academic year 2026–27</small></div><span className="switch-caret">⌄</span></div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="side-nav">
          {nav.map(([label, key]) => {
            const Icon = icons[label] || LayoutDashboard;
            return <button key={key} className={`nav-item ${page === label ? "active" : ""}`} onClick={() => { setPage(label); setMobileNav(false); }}><Icon size={18} /><span>{label}</span>{label === "Live chat" && <span className="nav-live" />}</button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><b>Need a hand?</b><p>Explore your workspace and make the most of your day.</p><button onClick={() => setPage("Profile")}>Account settings <ArrowUpRight size={14} /></button></div>
          <button className="nav-item logout" onClick={onLogout}><LogOut size={18} /><span>Sign out</span></button>
          <div className="user-mini"><div className="avatar">{user.name?.slice(0, 1).toUpperCase()}</div><div className="user-mini-info"><b>{user.name}</b><small>{user.role}{scope === "admin" ? " · admin" : ""}</small></div><span className="online-dot" /></div>
        </div>
      </aside>
      {mobileNav && <div className="nav-backdrop" onClick={() => setMobileNav(false)} />}
      <main className="main-area">
        <header className="topbar">
          <div className="top-left"><button className="menu-button" onClick={() => setMobileNav(true)}><Menu /></button><div className="breadcrumb">Workspace <span>/</span> <b>{page}</b></div></div>
          <div className="top-actions">
            <div className="search-box"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search workspace…" /><kbd>⌘ K</kbd></div>
            <div className="notification-wrap">
              <button className="icon-button notification-button" title="Notifications" onClick={() => setBellOpen(!bellOpen)}><Bell size={19} />{unread > 0 && <span className="notification-badge">{unread}</span>}</button>
              {bellOpen && <div className="notification-panel">
                <div className="notification-head"><b>Notifications</b><button className="text-btn" onClick={markAllRead}>Mark all read</button></div>
                {notifications.length ? notifications.slice(0, 8).map(notification => <button key={notification._id} className={`notification-row ${notification.read ? "read" : ""}`} onClick={() => markRead(notification._id)}><span className="notification-dot" /><div><b>{notification.title}</b><p>{notification.message}</p><small>{new Date(notification.createdAt).toLocaleString()}</small></div></button>) : <div className="notification-empty">No notifications yet.</div>}
                <button className="notification-footer" onClick={() => { setPage("Announcements"); setBellOpen(false); }}>View announcements <ArrowUpRight size={13} /></button>
              </div>}
            </div>
            <div className="top-divider" />
            <div className="top-profile"><div className="avatar small">{user.name?.slice(0, 1).toUpperCase()}</div><div><b>{user.name}</b><small>{user.role}</small></div></div>
          </div>
        </header>
        <div className="page-scroll">
          <AnimatePresence mode="wait">
            <motion.div key={current} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: .22 }}>
              {current === "dashboard"
                ? <Dashboard user={user} setPage={setPage} />
                : <ModulePage page={current} user={user} scope={scope} setUser={setUser} socket={socket} search={search} />}
            </motion.div>
          </AnimatePresence>
        </div>
        <footer className="statusbar"><span><i className={socketReady ? "status-live" : "status-off"} />{socketReady ? "Real-time connection active" : "Connecting to real-time service"}</span><span>SchoolSphere <b>v1.0</b></span></footer>
      </main>
      {commandOpen && <div className="command-backdrop" onMouseDown={() => setCommandOpen(false)}><div className="command-palette" onMouseDown={event => event.stopPropagation()}>
        <div className="command-search"><Search size={17} /><input ref={commandInputRef} value={commandQuery} onChange={event => setCommandQuery(event.target.value)} placeholder="Jump to a page or filter records…" /></div>
        <div className="command-section">PAGES</div>
        <div className="command-list">{nav.filter(([label]) => label.toLowerCase().includes(commandQuery.toLowerCase())).map(([label, key]) => { const Icon = icons[label] || LayoutDashboard; return <button key={key} onClick={() => { setPage(label); setCommandOpen(false); setCommandQuery(""); }}><Icon size={15} /><span>{label}</span><kbd>↵</kbd></button>; })}</div>
        <button className="command-filter" onClick={() => { setSearch(commandQuery); setCommandOpen(false); }}><Search size={15} /> Filter visible records by “{commandQuery || "…"}”</button>
        <div className="command-hint">Esc to close · ⌘K / Ctrl+K to open</div>
      </div></div>}
      {toast && <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="toast"><Bell size={17} />{toast}</motion.div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, desc, action }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{desc}</p></div>{action}</div>;
}
function Empty({ icon: Icon = FileText, title, desc }) {
  return <div className="empty-state"><div><Icon size={22} /></div><b>{title}</b><p>{desc}</p></div>;
}
function Loading() {
  return <div className="loading-box"><div className="spinner" />Loading records…</div>;
}
function Field({ label, ...props }) {
  return <div className="field"><label>{label}</label><input {...props} /></div>;
}
function SelectField({ label, options, ...props }) {
  return <div className="field"><label>{label}</label><select {...props}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></div>;
}
function TextArea({ label, ...props }) {
  return <div className="field field-wide"><label>{label}</label><textarea rows="4" {...props} /></div>;
}
function FormPanel({ title, children, onSubmit, onCancel }) {
  return <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="panel form-panel" onSubmit={onSubmit}>
    <div className="panel-heading"><div><h3>{title}</h3><p>Fill in the details below.</p></div><button type="button" className="icon-button" onClick={onCancel}><X size={17} /></button></div>
    <div className="form-grid">{children}</div>
    <div className="form-actions"><button type="button" className="outline-btn" onClick={onCancel}>Cancel</button><button className="primary-btn"><CheckCircle2 size={16} /> Save record</button></div>
  </motion.form>;
}

function Dashboard({ user, setPage }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = () => api.get("/dashboard").then(response => setData(response.data)).catch(err => setError(err.response?.data?.message || "Could not load dashboard."));
  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("ss-refresh", handler);
    return () => window.removeEventListener("ss-refresh", handler);
  }, []);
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
  const pageTarget = target => {
    const labels = {
      people: "People",
      attendance: user.role === "student" ? "My attendance" : "Attendance",
      marks: user.role === "student" ? "My results" : "Results",
      notes: "Notes & resources",
      timetable: "Timetable",
      admissions: "Admissions",
      fees: "Fees",
    };
    return labels[target] || "Overview";
  };
  return (
    <div className="content-wrap">
      <PageHeading eyebrow={`GOOD TO SEE YOU, ${user.name?.split(" ")[0]?.toUpperCase() || "THERE"}`} title="Your campus, at a glance." desc="Here's what's happening across your school today." action={<button className="outline-btn" onClick={load}><RefreshCw size={15} /> Refresh data</button>} />
      {error && <div className="notice error">{error}</div>}
      <div className="welcome-banner">
        <div className="banner-copy"><div className="banner-tag"><span className="live-dot" /> YOUR DAILY BRIEFING</div><h2>Good things happen<br />when we're <em>in sync.</em></h2><p>Keep learning moving forward. Your school day starts here.</p><button onClick={() => setPage(user.role === "teacher" ? "Attendance" : "Timetable")} className="banner-btn">Open my workspace <ArrowUpRight size={16} /></button></div>
        <div className="banner-art"><div className="art-ring ring-a" /><div className="art-ring ring-b" /><div className="art-sun"><GraduationCap size={49} /></div><div className="art-chip chip-a"><ClipboardCheck size={16} /><span>Attendance</span><b>Live</b></div><div className="art-chip chip-b"><BookOpen size={16} /><span>Learning</span><b>On track</b></div><div className="art-star star-a">✳</div><div className="art-star star-b">✦</div></div>
      </div>
      <div className="section-head"><div><h3>Campus overview</h3><p>Key numbers from your live records</p></div><span className="updated-label"><span className="live-dot" /> LIVE DATA</span></div>
      <div className="stats-grid">
        {statCards.map(([label, value, icon, color, target], index) => {
          const Icon = iconMap[icon] || Activity;
          return <motion.button whileHover={{ y: -3 }} className="stat-card" key={label} onClick={() => setPage(pageTarget(target))}>
            <div className={`stat-icon ${color}`}><Icon size={20} /></div>
            <div className="stat-top"><span>{label}</span><ArrowUpRight size={16} /></div>
            <strong>{typeof value === "number" ? value.toLocaleString("en-IN") : value}</strong>
            <small>{typeof value === "string" ? value : "From current records"}</small>
            <div className="stat-line"><span style={{ width: `${Math.max(4, Math.min(100, bars[index] ?? 0))}%` }} /></div>
          </motion.button>;
        })}
      </div>
      <div className="dashboard-columns">
        <div className="panel activity-panel"><div className="panel-heading"><div><h3>Latest announcements</h3><p>Updates from your school</p></div><button className="text-btn" onClick={() => setPage("Announcements")}>View all <ArrowUpRight size={14} /></button></div>{(data?.announcements || []).length ? data.announcements.map(announcement => <div className="announcement-row" key={announcement._id}><div className="announcement-icon"><Megaphone size={17} /></div><div><b>{announcement.title}</b><p>{announcement.message}</p><small>{new Date(announcement.createdAt).toLocaleDateString()}</small></div></div>) : <Empty icon={Megaphone} title="A little quiet here" desc="School announcements will appear here when published." />}</div>
        <div className="panel quick-panel"><div className="panel-heading"><div><h3>Quick actions</h3><p>Jump into your next task</p></div></div><div className="quick-list">{(user.role === "admin" ? [["Manage people", "Add or update accounts", "People", Users], ["Review admissions", "Track new applications", "Admissions", FileText], ["Record fees", "Update fee records", "Fees", Wallet], ["View activity", "See recent changes", "Activity logs", Activity]] : user.role === "teacher" ? [["Mark attendance", "Record today's register", "Attendance", ClipboardCheck], ["Enter results", "Add assessment marks", "Results", TrendingUp], ["Share notes", "Publish study materials", "Notes & resources", BookOpen]] : [["My timetable", "View upcoming lessons", "Timetable", CalendarDays], ["Study resources", "Open class notes", "Notes & resources", BookOpen], ["Talk to a teacher", "Open live chat", "Live chat", MessageCircle]]).map(([title, sub, target, Icon]) => <button key={title} className="quick-item" onClick={() => setPage(target)}><div className="quick-icon"><Icon size={18} /></div><div><b>{title}</b><small>{sub}</small></div><ArrowUpRight size={16} /></button>)}</div></div>
      </div>
      <div className="bottom-note"><div className="note-icon"><ShieldCheck size={18} /></div><div><b>Your campus data, handled with care</b><p>Each account has role-based access. Admin actions are recorded in activity logs.</p></div><span className="secure-pill">SECURE WORKSPACE</span></div>
    </div>
  );
}

function ModulePage({ page, user, scope, setUser, socket, search }) {
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [loading, setLoading] = useState(true);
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
  const [noteFile, setNoteFile] = useState(null);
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
  useEffect(() => {
    setError("");
    setLoading(true);
    if (page === "chat" || page === "profile") {
      setLoading(false);
      return;
    }
    api.get(c.endpoint).then(response => setItems(Array.isArray(response.data) ? response.data : [])).catch(err => setError(err.response?.data?.message || "This module could not be loaded.")).finally(() => setLoading(false));
    if (page === "people") api.get("/users").then(response => setUsers(response.data)).catch(() => {});
    if (["attendance", "marks", "fees"].includes(page)) {
      api.get("/users?role=student").then(response => setStudentOptions(response.data)).catch(() => {});
    }
  }, [page, refresh]);
  useEffect(() => {
    if (page !== "chat") return;
    socket.emit("chat:join", room);
    const history = messages => setChat(messages);
    const incoming = message => setChat(previous => [...previous, message].slice(-100));
    const chatError = info => setError(info.message || "Chat access denied.");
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
  const editableResources = { people: "users", marks: "marks", notes: "notes", timetable: "timetable" };
  const defaultFormFor = pageName => {
    const today = new Date().toISOString().slice(0, 10);
    if (pageName === "people") return { role: "student" };
    if (pageName === "attendance") return { date: today, status: "present" };
    if (pageName === "marks") return { maxScore: 100, published: false };
    if (pageName === "timetable") return { day: "Monday" };
    if (pageName === "fees") return { status: "due" };
    if (pageName === "announcements") return { audience: "all" };
    return {};
  };
  const startEdit = item => {
    setForm({
      ...item,
      id: item._id || item.id,
      student: typeof item.student === "object" && item.student ? item.student._id : item.student || "",
      teacher: typeof item.teacher === "object" && item.teacher ? item.teacher._id : item.teacher || "",
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  };
  const removeRecord = async item => {
    const resource = editableResources[page];
    if (!resource || !window.confirm("Delete this record? This cannot be undone.")) return;
    try {
      await api.delete(`/${resource}/${item._id || item.id}`);
      setSuccess("Record deleted.");
      setRefresh(value => value + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete this record.");
    }
  };
  const classOptions = [...new Set(studentOptions.map(student => student.className).filter(Boolean))];
  const loadBulkStudents = () => {
    const selected = studentOptions.filter(student => student.className === bulkClass);
    setBulkStudents(selected);
    setBulkStatuses(Object.fromEntries(selected.map(student => [student.id, "present"])));
  };
  const saveBulk = async () => {
    if (!bulkClass || !bulkStudents.length) return;
    setError("");
    setSuccess("");
    try {
      const records = bulkStudents.map(student => ({ student: student.id, status: bulkStatuses[student.id] || "present" }));
      const response = await api.post("/attendance/bulk", { className: bulkClass, date: bulkDate, records });
      setSuccess(response.data.message);
      setBulkMode(false);
      setRefresh(value => value + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save bulk attendance.");
    }
  };
  const submit = async event => {
    event.preventDefault();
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
      if (page === "people") editing ? await api.patch(`/users/${form.id}`, payload) : await api.post("/users", payload);
      if (page === "attendance") await api.post("/attendance", payload);
      if (page === "marks") editing ? await api.patch(`/marks/${form.id}`, payload) : await api.post("/marks", payload);
      if (page === "notes") editing ? await api.patch(`/notes/${form.id}`, payload) : await api.post("/notes", payload);
      if (page === "timetable") editing ? await api.patch(`/timetable/${form.id}`, payload) : await api.post("/timetable", payload);
      if (page === "admissions") await api.patch(`/admissions/${form.id}`, { status: payload.status, notes: payload.notes });
      if (page === "fees") await api.post("/fees", payload);
      if (page === "announcements") await api.post("/announcements", payload);
      setSuccess(editing ? "Changes updated successfully." : "Changes saved successfully.");
      setForm({});
      setNoteFile(null);
      setShowForm(false);
      setRefresh(value => value + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save changes.");
    }
  };
  const filtered = items.filter(item => JSON.stringify(item).toLowerCase().includes(search.toLowerCase()));
  const canManage = Boolean(editableResources[page]) && (page === "people" ? user.role === "admin" : ["admin", "teacher"].includes(user.role) && (page !== "timetable" || user.role === "admin"));
  if (page === "profile") return <Profile user={user} setUser={setUser} />;
  if (page === "chat") {
    return <div className="content-wrap"><PageHeading eyebrow="CAMPUS COMMUNICATION" title="Live chat" desc="Messages sync instantly for everyone in the same room." />{error && <div className="notice error">{error}</div>}<div className="chat-layout panel">
      <div className="chat-sidebar"><b>Channels</b><button className={room === "campus-general" ? "room-active" : ""} onClick={() => { setRoom("campus-general"); setChat([]); }}><MessageCircle size={16} /> General campus</button><button className={room === "teachers-room" ? "room-active" : ""} onClick={() => { setRoom("teachers-room"); setChat([]); }}><Users size={16} /> Teachers room</button><div className="chat-security"><ShieldCheck size={16} /> Sign-in required<br />Room access is verified.</div></div>
      <div className="chat-main"><div className="chat-top"><div className="chat-room-icon"><MessageCircle size={19} /></div><div><b>{room === "campus-general" ? "General campus" : "Teachers room"}</b><small><span className="live-dot" /> Live · messages persist</small></div></div>
        <div className="chat-messages">{chat.length ? chat.map((message, index) => <div key={message._id || message.id || index} className={`message-row ${String(message.sender) === String(user.id || user._id) ? "mine" : ""}`}><div className="message-avatar">{message.senderName?.slice(0, 1) || "U"}</div><div className="message-bubble"><div className="message-meta"><b>{message.senderName || "Member"}</b><small>{message.createdAt ? new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</small></div><p>{message.message}</p></div></div>) : <Empty icon={MessageCircle} title="Start the conversation" desc="Say hello to your campus community. New messages appear without refreshing." />}</div>
        <form className="chat-composer" onSubmit={event => { event.preventDefault(); if (chatText.trim()) { socket.emit("chat:send", { room, message: chatText.trim() }); setChatText(""); } }}><input value={chatText} onChange={event => setChatText(event.target.value)} placeholder="Write a message…" maxLength="2000" /><button className="primary-btn" disabled={!chatText.trim()}><Send size={17} /> Send</button></form>
      </div>
    </div></div>;
  }
  if (page === "people") {
    return <div className="content-wrap"><PageHeading eyebrow={c.eyebrow} title={c.title} desc={c.desc} action={canManage && <button className="primary-btn" onClick={() => { setForm(defaultFormFor("people")); setShowForm(!showForm); }}><Plus size={17} /> Add person</button>} />
      {error && <div className="notice error">{error}</div>}{success && <div className="notice success">{success}</div>}
      {showForm && canManage && <FormPanel title={form.id ? "Update campus account" : "Create a campus account"} onSubmit={submit} onCancel={() => { setForm({}); setShowForm(false); }}>
        <Field label="Full name" value={form.name || ""} onChange={event => set("name", event.target.value)} required />
        <Field label="Email" type="email" value={form.email || ""} onChange={event => set("email", event.target.value)} required disabled={Boolean(form.id)} />
        {!form.id && <Field label="Temporary password" type="password" value={form.password || ""} onChange={event => set("password", event.target.value)} minLength="8" required />}
        <SelectField label="Role" value={form.role || "student"} onChange={event => set("role", event.target.value)} options={roles.map(role => [role, role[0].toUpperCase() + role.slice(1)])} />
        <Field label="Class / grade" value={form.className || ""} onChange={event => set("className", event.target.value)} />
        <Field label="Section" value={form.section || ""} onChange={event => set("section", event.target.value)} />
        <Field label="Phone" value={form.phone || ""} onChange={event => set("phone", event.target.value)} />
        <Field label="Admission number" value={form.admissionNo || ""} onChange={event => set("admissionNo", event.target.value)} />
      </FormPanel>}
      <div className="panel table-panel"><div className="table-toolbar"><div><b>Campus directory</b><small>{filtered.length} records shown</small></div><span className="table-tag"><Users size={14} /> DIRECTORY</span></div>{loading ? <Loading /> : filtered.length ? <div className="table-scroll"><table><thead><tr><th>Person</th><th>Role</th><th>Class</th><th>Email</th><th>Status</th>{canManage && <th>Actions</th>}</tr></thead><tbody>{filtered.map(person => <tr key={person.id || person._id}><td><div className="person-cell"><div className="avatar table-avatar">{person.name?.slice(0, 1)}</div><b>{person.name}</b></div></td><td><span className={`role-pill ${person.role}`}>{person.role}</span></td><td>{person.className || "—"}</td><td>{person.email}</td><td><span className={`status-pill ${person.emailVerified ? "paid" : "pending"}`}>{person.emailVerified ? "Verified" : "Unverified"}</span></td>{canManage && <td><div className="row-actions"><button className="row-action" onClick={() => startEdit(person)}>Edit</button><button className="row-action danger" onClick={() => removeRecord(person)}>Delete</button></div></td>}</tr>)}</tbody></table></div> : <Empty icon={Users} title="No people found" desc="Add a student, teacher or parent to begin." />}</div>
    </div>;
  }
  if (!c) return <div className="content-wrap"><Empty title="Module unavailable" desc="Choose a module from the navigation." /></div>;
  const canCreate = ["attendance", "marks", "notes", "timetable", "fees", "announcements"].includes(page) && ["admin", "teacher"].includes(user.role) && (page !== "timetable" || user.role === "admin") && (page !== "fees" || user.role === "admin");
  const canBulk = page === "attendance" && ["admin", "teacher"].includes(user.role);
  const action = (canCreate || canBulk) ? <div className="heading-actions">{canBulk && <button className="outline-btn" onClick={() => { setBulkMode(!bulkMode); setShowForm(false); }}><ClipboardCheck size={15} /> {bulkMode ? "Single entry" : "Bulk Attendance"}</button>}{canCreate && <button className="primary-btn" onClick={() => { if (!showForm) setForm(defaultFormFor(page)); setShowForm(!showForm); setBulkMode(false); }}><Plus size={17} /> {({ attendance: "Mark attendance", marks: "Add marks", notes: "Add resource", timetable: "Add period", fees: "Add fee record", announcements: "New announcement" })[page]}</button>}</div> : null;
  return <div className="content-wrap">
    <PageHeading eyebrow={c.eyebrow} title={c.title} desc={c.desc} action={action} />
    {error && <div className="notice error">{error}</div>}{success && <div className="notice success">{success}</div>}
    {bulkMode && canBulk && <div className="panel bulk-panel"><div className="panel-heading"><div><h3>Bulk attendance</h3><p>Load a class, set statuses, and save the whole register at once.</p></div><button className="icon-button" onClick={() => setBulkMode(false)}><X size={17} /></button></div><div className="bulk-controls"><SelectField label="Class" value={bulkClass} onChange={event => setBulkClass(event.target.value)} options={[["", "Select class"], ...classOptions.map(name => [name, name])]} /><Field label="Date" type="date" value={bulkDate} onChange={event => setBulkDate(event.target.value)} /><button className="outline-btn" onClick={loadBulkStudents} disabled={!bulkClass}>Load class</button></div>{bulkStudents.length ? <><div className="bulk-toolbar"><b>{bulkStudents.length} students loaded</b><button className="text-btn" onClick={() => setBulkStatuses(Object.fromEntries(bulkStudents.map(student => [student.id, "present"])))}>Mark all present</button></div><div className="bulk-list">{bulkStudents.map(student => <div key={student.id} className="bulk-row"><div><b>{student.name}</b><small>{student.email} · Class {student.className}</small></div><div className="bulk-toggles">{["present", "absent", "late", "leave"].map(value => <button key={value} type="button" className={`bulk-pill ${value} ${(bulkStatuses[student.id] || "present") === value ? "active" : ""}`} onClick={() => setBulkStatuses(previous => ({ ...previous, [student.id]: value }))}>{value}</button>)}</div></div>)}</div><button className="primary-btn bulk-save" onClick={saveBulk}><CheckCircle2 size={16} /> Save bulk attendance</button></> : <Empty icon={ClipboardCheck} title="Choose a class" desc="Select a class and date, then load students to mark the register." />}</div>}
    {showForm && <FormPanel title={({ attendance: "Attendance entry", marks: "Assessment marks", notes: "New learning resource", timetable: "Timetable period", fees: "Fee record", announcements: "Publish announcement" })[page]} onSubmit={submit} onCancel={() => setShowForm(false)}>
      {page === "attendance" && <><SelectField label="Student" value={form.student || ""} onChange={event => set("student", event.target.value)} options={[["", "Select student"], ...studentOptions.map(student => [student.id, `${student.name} · ${student.email} · ${student.className || "—"}`])]} required /><Field label="Date" type="date" value={form.date || new Date().toISOString().slice(0, 10)} onChange={event => set("date", event.target.value)} required /><SelectField label="Attendance status" value={form.status || "present"} onChange={event => set("status", event.target.value)} options={["present", "absent", "late", "leave"].map(value => [value, value])} /><Field label="Note (optional)" value={form.note || ""} onChange={event => set("note", event.target.value)} /></>}
      {page === "marks" && <><SelectField label="Student" value={form.student || ""} onChange={event => set("student", event.target.value)} options={[["", "Select student"], ...studentOptions.map(student => [student.id, `${student.name} · ${student.email} · ${student.className || "—"}`])]} required /><Field label="Subject" value={form.subject || ""} onChange={event => set("subject", event.target.value)} required /><Field label="Exam / assessment" value={form.exam || ""} onChange={event => set("exam", event.target.value)} required /><div className="form-grid"><Field label="Score" type="number" min="0" value={form.score || ""} onChange={event => set("score", event.target.value)} required /><Field label="Maximum marks" type="number" min="1" value={form.maxScore || 100} onChange={event => set("maxScore", event.target.value)} required /></div><SelectField label="Publish to student" value={String(form.published || false)} onChange={event => set("published", event.target.value === "true")} options={[["false", "Keep as draft"], ["true", "Publish result"]]} /></>}
      {page === "notes" && <><Field label="Title" value={form.title || ""} onChange={event => set("title", event.target.value)} required /><Field label="Subject" value={form.subject || ""} onChange={event => set("subject", event.target.value)} /><Field label="Class (optional)" value={form.className || ""} onChange={event => set("className", event.target.value)} /><TextArea label="Notes / description" value={form.body || ""} onChange={event => set("body", event.target.value)} required /><Field label="Resource URL (optional)" value={form.fileUrl || ""} onChange={event => set("fileUrl", event.target.value)} placeholder="https://…" /><Field label="Or upload a file (PDF/DOC/Image, max 10 MB)" type="file" accept=".pdf,.doc,.docx,image/jpeg,image/png,image/webp" onChange={event => setNoteFile(event.target.files?.[0] || null)} /></>}
      {page === "timetable" && <><Field label="Class / grade" value={form.className || ""} onChange={event => set("className", event.target.value)} required /><SelectField label="Day" value={form.day || "Monday"} onChange={event => set("day", event.target.value)} options={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map(value => [value, value])} /><Field label="Subject" value={form.subject || ""} onChange={event => set("subject", event.target.value)} required /><div className="form-grid"><Field label="Start time" type="time" value={form.startTime || ""} onChange={event => set("startTime", event.target.value)} required /><Field label="End time" type="time" value={form.endTime || ""} onChange={event => set("endTime", event.target.value)} required /></div><Field label="Room" value={form.room || ""} onChange={event => set("room", event.target.value)} /></>}
      {page === "fees" && <><SelectField label="Student" value={form.student || ""} onChange={event => set("student", event.target.value)} options={[["", "Select student"], ...studentOptions.map(student => [student.id, `${student.name} · ${student.email} · ${student.className || "—"}`])]} required /><Field label="Fee title" value={form.title || ""} onChange={event => set("title", event.target.value)} required /><Field label="Amount (₹)" type="number" min="0" value={form.amount || ""} onChange={event => set("amount", event.target.value)} required /><Field label="Due date" type="date" value={form.dueDate || ""} onChange={event => set("dueDate", event.target.value)} /><SelectField label="Status" value={form.status || "due"} onChange={event => set("status", event.target.value)} options={[["due", "Due"], ["partial", "Partial"], ["paid", "Paid"]]} /></>}
      {page === "announcements" && <><Field label="Title" value={form.title || ""} onChange={event => set("title", event.target.value)} required /><TextArea label="Message" value={form.message || ""} onChange={event => set("message", event.target.value)} required /><SelectField label="Audience" value={form.audience || "all"} onChange={event => set("audience", event.target.value)} options={[["all", "Everyone"], ["student", "Students"], ["teacher", "Teachers"], ["parent", "Parents"]]} /></>}
    </FormPanel>}
    <div className="panel table-panel"><div className="table-toolbar"><div><b>{({ attendance: "Attendance records", marks: "Assessment records", notes: "Learning resources", timetable: "Scheduled periods", admissions: "Admission enquiries", fees: "Fee ledger", announcements: "School announcements", activity: "Recent activity" })[page]}</b><small>{filtered.length} records</small></div><button className="icon-button" onClick={() => setRefresh(value => value + 1)} title="Refresh"><RefreshCw size={16} /></button></div>
      {loading ? <Loading /> : filtered.length ? <div className="table-scroll"><table><thead><tr>{(page === "attendance" ? ["Student", "Date", "Status", "Note"] : page === "marks" ? ["Student", "Subject", "Exam", "Score", "Result"] : page === "notes" ? ["Title", "Subject", "Class", "Resource"] : page === "timetable" ? ["Class", "Day", "Time", "Subject", "Teacher"] : page === "admissions" ? ["Applicant", "Parent", "Class", "Contact", "Status", "Update"] : page === "fees" ? ["Student", "Fee", "Amount", "Due date", "Status"] : page === "announcements" ? ["Announcement", "Audience", "Published"] : ["Actor", "Action", "Entity", "Details", "When"]).map(heading => <th key={heading}>{heading}</th>)}{canManage && editableResources[page] && <th>Actions</th>}</tr></thead><tbody>{filtered.map((item, index) => <tr key={item._id || index}>
        {page === "attendance" && <><td>{item.student?.name || String(item.student || "").slice(-8)}</td><td>{item.date}</td><td><span className={`status-pill ${item.status === "present" ? "paid" : "pending"}`}>{item.status}</span></td><td>{item.note || "—"}</td></>}
        {page === "marks" && <><td>{item.student?.name || String(item.student || "").slice(-8)}</td><td>{item.subject}</td><td>{item.exam}</td><td>{item.score}/{item.maxScore}</td><td><div className="row-actions"><span className={`status-pill ${item.published ? "paid" : "pending"}`}>{item.published ? "Published" : "Draft"}</span><button className="row-action" onClick={() => printReportCard(item)}><FileText size={12} /> Report card</button></div></td>{canManage && <td><div className="row-actions"><button className="row-action" onClick={() => startEdit(item)}>Edit</button><button className="row-action danger" onClick={() => removeRecord(item)}>Delete</button></div></td>}</>}
        {page === "notes" && <><td><b>{item.title}</b><p className="cell-sub">{item.body}</p></td><td>{item.subject || "—"}</td><td>{item.className || "All classes"}</td><td>{item.fileUrl ? item.fileUrl.startsWith("/api/uploads/") ? <a href={fileUrl(item.fileUrl)} download={item.fileName || "resource"}>Download file ↓</a> : <a href={item.fileUrl} target="_blank" rel="noreferrer">Open resource ↗</a> : "Text note"}</td>{canManage && <td><div className="row-actions"><button className="row-action" onClick={() => startEdit(item)}>Edit</button><button className="row-action danger" onClick={() => removeRecord(item)}>Delete</button></div></td>}</>}
        {page === "timetable" && <><td>{item.className}</td><td>{item.day}</td><td>{item.startTime}–{item.endTime}</td><td><b>{item.subject}</b></td><td>{item.teacher?.name || "—"}</td>{canManage && <td><div className="row-actions"><button className="row-action" onClick={() => startEdit(item)}>Edit</button><button className="row-action danger" onClick={() => removeRecord(item)}>Delete</button></div></td>}</>}
        {page === "admissions" && <><td><b>{item.studentName}</b><p className="cell-sub">{item.email}</p></td><td>{item.parentName || "—"}</td><td>{item.applyingClass || "—"}</td><td>{item.phone}</td><td><span className={`status-pill ${item.status === "accepted" ? "paid" : "pending"}`}>{item.status}</span></td><td><select className="inline-select" value={item.status} onChange={async event => { try { await api.patch(`/admissions/${item._id}`, { status: event.target.value }); setRefresh(value => value + 1); } catch (err) { setError(err.response?.data?.message || "Update failed"); } }}>{["new", "contacted", "documents", "accepted", "rejected"].map(value => <option key={value}>{value}</option>)}</select></td></>}
        {page === "fees" && <><td>{item.student?.name || String(item.student || "").slice(-8)}</td><td>{item.title}</td><td>₹{Number(item.amount).toLocaleString("en-IN")}</td><td>{item.dueDate || "—"}</td><td><div className="row-actions">{user.role === "admin" ? <select className="inline-select" value={["paid", "due", "overdue"].includes(item.status) ? item.status : "due"} onChange={async event => { try { await api.patch(`/fees/${item._id}`, { status: event.target.value }); setRefresh(value => value + 1); } catch (err) { setError(err.response?.data?.message || "Fee update failed."); } }}><option value="paid">Paid</option><option value="due">Pending</option><option value="overdue">Overdue</option></select> : <span className={`status-pill ${item.status === "paid" ? "paid" : "pending"}`}>{item.status}</span>}{item.status === "paid" && <button className="row-action" onClick={() => printReceipt(item)}><FileText size={12} /> Receipt</button>}</div></td></>}
        {page === "announcements" && <><td><b>{item.title}</b><p className="cell-sub">{item.message}</p></td><td>{item.audience}</td><td>{new Date(item.createdAt).toLocaleDateString()}</td></>}
        {page === "activity" && <><td>{item.actorName || "System"}</td><td>{item.action}</td><td>{item.entity}</td><td>{item.details}</td><td>{new Date(item.createdAt).toLocaleString()}</td></>}
      </tr>)}</tbody></table></div> : <Empty icon={page === "attendance" ? ClipboardCheck : page === "marks" ? TrendingUp : page === "notes" ? BookOpen : page === "timetable" ? CalendarDays : page === "fees" ? Wallet : page === "announcements" ? Megaphone : FileText} title="Nothing here yet" desc="When records are created, they will appear here. Use the available action to add your first record." />}</div>
    {page === "admissions" && <div className="public-admission-hint"><div className="quick-icon"><FileText size={18} /></div><div><b>Public admission enquiry form</b><p>Families can submit enquiries without signing in.</p></div><button className="outline-btn" onClick={() => window.open("/admission", "_blank")}>Open form <ArrowUpRight size={14} /></button></div>}
  </div>;
}

function Profile({ user, setUser }) {
  const [otp, setOtp] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setError(""); setNotice("");
    try {
      const response = await api.post("/auth/email-otp");
      setNotice(`${response.data.message} Check your inbox, or the server terminal in local development.`);
    } catch (err) { setError(err.response?.data?.message || "Could not send verification code."); }
  };
  const verify = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await api.post("/auth/verify-email", { otp });
      setUser(response.data.user);
      localStorage.setItem("ss_user", JSON.stringify(response.data.user));
      setNotice(response.data.message);
      setOtp("");
    } catch (err) { setError(err.response?.data?.message || "Verification failed."); } finally { setBusy(false); }
  };
  const isAdmin = user.scope === "admin" || user.role === "admin";
  return <div className="content-wrap"><PageHeading eyebrow="YOUR ACCOUNT" title="Profile & security" desc="Manage your profile and keep your account protected." /><div className="profile-grid">
    <div className="panel profile-card"><div className="profile-cover"><div className="profile-avatar">{user.name?.slice(0, 1)}</div></div><div className="profile-body"><h2>{user.name}</h2><span className={`role-pill ${user.role}`}>{user.role}{isAdmin ? " · restricted" : ""}</span><div className="profile-info"><div><span>Email address</span><b>{user.email}</b></div><div><span>Email verification</span><b className={user.emailVerified ? "verified-text" : "unverified-text"}>{isAdmin ? "Administrative account" : user.emailVerified ? "Verified" : "Not verified yet"}</b></div><div><span>Account type</span><b>{user.role?.[0]?.toUpperCase() + user.role?.slice(1)}</b></div><div><span>Class / grade</span><b>{user.className || "Not assigned"}</b></div></div></div></div>
    <div className="panel verify-card"><div className="verify-symbol"><MailCheck size={24} /></div><div className="eyebrow">ACCOUNT SECURITY</div><h3>{isAdmin ? "Administrative access" : "Verify your email"}</h3><p className="muted">{isAdmin ? "This account signs in through the restricted admin portal and is excluded from regular student, teacher and parent directories." : "You can use SchoolSphere without email OTP during registration. Verification is available here whenever you're ready."}</p>
      {notice && <div className="notice success">{notice}</div>}{error && <div className="notice error">{error}</div>}
      {!isAdmin && !user.emailVerified && <><button className="primary-btn full" onClick={send}>Send verification code <ArrowUpRight size={16} /></button><form className="verify-form" onSubmit={verify}><Field label="6-digit verification code" value={otp} onChange={event => setOtp(event.target.value)} placeholder="000000" inputMode="numeric" required /><button className="outline-btn full" disabled={busy || otp.length < 6}>Verify email</button></form></>}
      {!isAdmin && user.emailVerified && <div className="verified-banner"><CheckCircle2 size={18} /> Your email is verified.</div>}
      <div className="security-list"><div><LockKeyhole size={16} /><span>Password is securely hashed</span></div><div><ShieldCheck size={16} /><span>Role-based access controls</span></div></div>
    </div>
  </div></div>;
}

function AdmissionPage() {
  const [form, setForm] = useState({ studentName: "", parentName: "", email: "", phone: "", applyingClass: "" });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const update = event => setForm({ ...form, [event.target.name]: event.target.value });
  return <div className="public-page"><div className="public-nav"><div className="brand-lockup"><div className="brand-mark"><GraduationCap /></div><span>SchoolSphere<span className="brand-dot">.</span></span></div><a href="/login">Portal sign in <ArrowUpRight size={15} /></a></div>
    <div className="public-hero"><div className="eyebrow">SUNRISE ACADEMY · ADMISSIONS</div><h1>A bright start<br />begins <em>right here.</em></h1><p>Tell us a little about your family. Our admissions team will get in touch with next steps.</p>
      <div className="public-form panel"><div className="public-form-head"><div className="verify-symbol"><GraduationCap size={23} /></div><div><h2>Admission enquiry</h2><p>Fields marked * are required.</p></div></div>{notice && <div className="notice success">{notice}</div>}{error && <div className="notice error">{error}</div>}
        <form onSubmit={async event => { event.preventDefault(); setError(""); setNotice(""); try { const response = await api.post("/admissions", form); setNotice(response.data.message); setForm({ studentName: "", parentName: "", email: "", phone: "", applyingClass: "" }); } catch (err) { setError(err.response?.data?.message || "Could not submit enquiry."); } }} className="form-grid">
          <Field label="Student's full name *" name="studentName" value={form.studentName} onChange={update} required /><Field label="Parent / guardian name" name="parentName" value={form.parentName} onChange={update} /><Field label="Email address" name="email" type="email" value={form.email} onChange={update} /><Field label="Contact phone *" name="phone" type="tel" value={form.phone} onChange={update} required /><Field label="Applying for class" name="applyingClass" value={form.applyingClass} onChange={update} placeholder="e.g. Grade 6" /><button className="primary-btn full field-wide">Submit enquiry <ArrowUpRight size={15} /></button>
        </form>
      </div>
    </div>
    <footer className="public-footer">© {new Date().getFullYear()} SchoolSphere ERP · Admissions portal</footer>
  </div>;
}

export default App;
