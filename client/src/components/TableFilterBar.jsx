import React from "react";
import { Search, Edit3, Trash2 } from "lucide-react";

export const CLASS_LIST = ["JKG", "SKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const TIME_SLOTS = [
  ["09:00", "09:50"],
  ["10:00", "10:50"],
  ["11:00", "11:50"],
  ["12:00", "12:50"],
  ["14:00", "14:50"],
];

export function classRank(value) {
  const s = String(value || "").replace(/^class\s*/i, "").trim().toUpperCase();
  if (s === "JKG") return -2;
  if (s === "SKG") return -1;
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) ? n : 999;
}

export function naturalCompare(a, b) {
  return String(a || "").localeCompare(String(b || ""), undefined, { numeric: true, sensitivity: "base" });
}

export function TableFilterBar({
  search = "",
  onSearch,
  searchPlaceholder = "Search by name, email, subject or ref no…",
  classFilter,
  onClassChange,
  classOptions = null,
  tabs,
  activeTab,
  onTabChange,
  extra,
}) {
  const effectiveClasses = Array.isArray(classOptions) && classOptions.length ? classOptions : CLASS_LIST;
  return (
    <div className="panel tfb-wrap no-print">
      {tabs && tabs.length > 0 && (
        <div className="tfb-tabs">
          {tabs.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`tfb-tab ${activeTab === value ? "active" : ""}`}
              onClick={() => onTabChange(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="tfb-controls">
        {onSearch && (
          <div className="notices-search-wrap" style={{ minWidth: 200 }}>
            <Search size={15} />
            <input
              value={search}
              onChange={e => onSearch(e.target.value)}
              placeholder={searchPlaceholder}
            />
          </div>
        )}
        <div className="notices-select-group">
          {onClassChange && (
            <select value={classFilter} onChange={e => onClassChange(e.target.value)} aria-label="Filter by class">
              <option value="All">All Classes</option>
              {effectiveClasses.map(c => (
                <option key={c} value={c}>
                  {c === "JKG" || c === "SKG" ? c : `Class ${c}`}
                </option>
              ))}
            </select>
          )}
          {extra}
        </div>
      </div>
    </div>
  );
}

export function PaginationFooter({ shown, total, onShowMore, step = 20 }) {
  if (total <= 0) return null;
  const remaining = Math.max(0, total - shown);
  return (
    <div className="tfb-pagination no-print">
      <span>Showing <b>{Math.min(shown, total)}</b> of <b>{total}</b> records</span>
      {remaining > 0 && (
        <button type="button" className="outline-btn" onClick={onShowMore}>
          Show {Math.min(step, remaining)} more
        </button>
      )}
    </div>
  );
}

export function WeeklyTimetableGrid({
  items = [],
  teachers = [],
  mode,
  onModeChange,
  selectedClass,
  onClassChange,
  selectedTeacher,
  onTeacherChange,
  canEdit,
  onEdit,
  onDelete,
  allowedClasses = null,
  readOnly = false,
  teacherMode = false,
}) {
  const dynamicSlots = [...new Set([...TIME_SLOTS.map(([s, e]) => `${s}-${e}`), ...items.map(i => `${i.startTime}-${i.endTime}`)])]
    .filter(s => s && s !== "-")
    .sort();

  const classOptions = Array.isArray(allowedClasses) && allowedClasses.length
    ? allowedClasses
    : CLASS_LIST;

  const effectiveClass = classOptions.includes(String(selectedClass))
    ? selectedClass
    : (readOnly ? classOptions[0] : (teacherMode ? "All" : selectedClass));

  const filtered = items.filter(item => {
    if (teacherMode) {
      if (selectedClass && selectedClass !== "All") {
        return String(item.className) === String(selectedClass);
      }
      return true;
    }
    if (!readOnly && mode === "teacher" && selectedTeacher) {
      const tid = typeof item.teacher === "object" ? item.teacher?._id || item.teacher?.id : item.teacher;
      return String(tid) === String(selectedTeacher);
    }
    if (effectiveClass && effectiveClass !== "All") {
      return String(item.className) === String(effectiveClass);
    }
    return true;
  });

  const cellFor = (slotKey, day) => {
    const [startTime] = slotKey.split("-");
    return filtered.filter(i => i.day === day && i.startTime === startTime);
  };

  return (
    <div className="panel tt-grid-panel">
      <div className="tfb-wrap" style={{ border: 0, boxShadow: "none", marginBottom: 0 }}>
        {teacherMode ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className="role-pill teacher">My Teaching Schedule</span>
            <small style={{ color: "#475569", fontWeight: 600 }}>Assigned classes only · Read-only</small>
          </div>
        ) : readOnly ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span className="role-pill student">
              {effectiveClass ? (effectiveClass === "JKG" || effectiveClass === "SKG" ? effectiveClass : `Class ${effectiveClass}`) : "Assigned Class"}
            </span>
            <small style={{ color: "#475569", fontWeight: 600 }}>Read-only Mon–Sat schedule</small>
          </div>
        ) : (
          <div className="tfb-tabs">
            <button type="button" className={`tfb-tab ${mode === "class" ? "active" : ""}`} onClick={() => onModeChange("class")}>
              By Class
            </button>
            <button type="button" className={`tfb-tab ${mode === "teacher" ? "active" : ""}`} onClick={() => onModeChange("teacher")}>
              By Teacher
            </button>
          </div>
        )}
        <div className="notices-select-group">
          {teacherMode ? (
            classOptions.length > 0 ? (
              <select value={selectedClass} onChange={e => onClassChange(e.target.value)} aria-label="Filter assigned class">
                <option value="All">All My Assigned Classes</option>
                {classOptions.map(c => (
                  <option key={c} value={c}>{c === "JKG" || c === "SKG" ? c : `Class ${c}`}</option>
                ))}
              </select>
            ) : null
          ) : readOnly ? (
            classOptions.length > 1 ? (
              <select value={effectiveClass} onChange={e => onClassChange(e.target.value)} aria-label="Select child's class">
                {classOptions.map(c => (
                  <option key={c} value={c}>{c === "JKG" || c === "SKG" ? c : `Class ${c}`}</option>
                ))}
              </select>
            ) : null
          ) : mode === "class" ? (
            <select value={effectiveClass} onChange={e => onClassChange(e.target.value)}>
              {classOptions.map(c => (
                <option key={c} value={c}>{c === "JKG" || c === "SKG" ? c : `Class ${c}`}</option>
              ))}
            </select>
          ) : (
            <select value={selectedTeacher} onChange={e => onTeacherChange(e.target.value)}>
              <option value="">Select Teacher</option>
              {teachers.map(t => (
                <option key={t.id || t._id} value={t.id || t._id}>{t.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="table-scroll">
        <table className="tt-grid-table">
          <thead>
            <tr>
              <th style={{ minWidth: 110 }}>Time Slot</th>
              {WEEK_DAYS.map(day => <th key={day}>{day}</th>)}
            </tr>
          </thead>
          <tbody>
            {dynamicSlots.map(slotKey => (
              <tr key={slotKey}>
                <td className="tt-slot-col"><b>{slotKey}</b></td>
                {WEEK_DAYS.map(day => {
                  const entries = cellFor(slotKey, day);
                  return (
                    <td key={day} className="tt-cell">
                      {entries.length ? entries.map(entry => (
                        <div key={entry._id} className="tt-entry">
                          <b>{entry.subject}</b>
                          <small>
                            {mode === "teacher" ? `Class ${entry.className}` : (entry.teacher?.name || "Unassigned")}
                            {entry.room ? ` · ${entry.room}` : ""}
                          </small>
                          {canEdit && (
                            <div className="tt-cell-actions">
                              <button type="button" onClick={() => onEdit(entry)} title="Edit period"><Edit3 size={11} /></button>
                              <button type="button" onClick={() => onDelete(entry)} title="Delete period" className="danger"><Trash2 size={11} /></button>
                            </div>
                          )}
                        </div>
                      )) : <span className="tt-empty">—</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
