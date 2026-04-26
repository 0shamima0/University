import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

import StudentNav, { STUDENT_NAV_CSS, STUDENT_NAV_ITEMS } from "./StudentNav";
import { studentApi } from "../lib/api";
import { buildStudentFeeRecord, mapStudent } from "../lib/mappers";
import { getStudentSessionCache } from "../lib/session";

const DEPT_COLORS = {
  CSE: "#3b82f6",
  EEE: "#f59e0b",
  ME: "#8b5cf6",
  Civil: "#10b981",
  Chemical: "#ef4444",
  Textile: "#06b6d4",
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400&family=Outfit:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  :root{--navy:#0a1628;--gold:#c9a84c;--cream:#f8f6f1;--muted:#7a7a8a;--sidebar-w:230px;}
  ${STUDENT_NAV_CSS}
  .feature-card{background:#fff;border:1px solid #ebe8e0;border-radius:8px;padding:22px;cursor:pointer;transition:all .25s;}
  .feature-card:hover{transform:translateY(-4px);box-shadow:0 16px 40px rgba(10,22,40,.12);border-color:var(--gold);}
  @media(max-width:900px){.s-sidebar{transform:translateX(-100%)!important}.s-sidebar.open{transform:translateX(0)!important}.s-main{margin-left:0!important}.s-topbar-btn{display:flex!important}}
  @media(max-width:640px){.s-main-pad{padding:16px!important}.feature-grid{grid-template-columns:1fr!important}.summary-grid{grid-template-columns:1fr 1fr!important}}
`;

function Sidebar({ sidebarOpen, setSidebarOpen, student, feeSemesters }) {
  return (
    <StudentNav
      active="overview"
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      student={student}
      deptColors={DEPT_COLORS}
      feeSemesters={feeSemesters}
    />
  );
}

function Topbar({ setSidebarOpen }) {
  const label = STUDENT_NAV_ITEMS.find((item) => item.key === "overview")?.label || "Dashboard";

  return (
    <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 24px", height: 56, display: "flex", alignItems: "center", position: "sticky", top: 0, zIndex: 100 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button className="s-topbar-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4, padding: 4 }}>
          <span style={{ display: "block", width: 21, height: 2, background: "var(--navy)" }} />
          <span style={{ display: "block", width: 15, height: 2, background: "var(--gold)" }} />
          <span style={{ display: "block", width: 21, height: 2, background: "var(--navy)" }} />
        </button>
        <span style={{ fontSize: "0.73rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>{label}</span>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const cachedStudent = getStudentSessionCache()?.student;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(cachedStudent ? mapStudent(cachedStudent) : null);
  const [summary, setSummary] = useState(null);
  const [feeRecord, setFeeRecord] = useState({ semesters: {} });

  useEffect(() => {
    studentApi
      .dashboard()
      .then((data) => {
        const mappedStudent = mapStudent(data.student);
        setStudent(mappedStudent);
        setSummary(data.summary);
      })
      .catch(() => {});

    studentApi
      .fees()
      .then((data) => {
        const mappedStudent = mapStudent(data.student);
        setStudent((prev) => prev || mappedStudent);
        setFeeRecord(
          buildStudentFeeRecord(
            mappedStudent,
            data.one_time_fees || [],
            data.semester_fees || [],
            data.fee_notes || []
          )
        );
      })
      .catch(() => {});
  }, []);

  const studentName = student?.name || "Student";
  const studentDept = student?.dept || "Not loaded";
  const studentSemester = student?.semester || "Not loaded";
  const studentSession = student?.session || "Not loaded";
  const unpaidBadge = summary?.unpaid_semester_count || summary?.unpaid_one_time_count
    ? `${(summary?.unpaid_semester_count || 0) + (summary?.unpaid_one_time_count || 0)} unpaid`
    : null;

  const features = [
    { key: "result", label: "Result", icon: "📊", desc: "View your published exam results.", color: "#3b82f6", path: "/student/result" },
    { key: "routine", label: "Routine", icon: "📅", desc: "Check current class routine and schedule.", color: "#10b981", path: "/student/routine" },
    { key: "profile", label: "Profile", icon: "👤", desc: "See your profile and academic details.", color: "#8b5cf6", path: "/student/profile" },
    { key: "fees", label: "Tuition Fee", icon: "💳", desc: "Track paid and unpaid fee items.", color: "#f59e0b", path: "/student/fees", badge: unpaidBadge },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} student={student} feeSemesters={feeRecord.semesters} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }} />
        )}
      </AnimatePresence>

      <div className="s-main" style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <Topbar setSidebarOpen={setSidebarOpen} />

        <main className="s-main-pad" style={{ flex: 1, padding: "24px 26px", overflowY: "auto" }}>
          <div style={{ marginBottom: 28 }}>
            <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 7 }}>Welcome Back</p>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "2rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic", lineHeight: 1.2 }}>
              Hello, {studentName}!
            </h2>
            <p style={{ fontSize: "0.85rem", color: "var(--muted)", fontWeight: 300, marginTop: 5 }}>
              {studentDept} Department · {studentSemester} · Session {studentSession}
            </p>
          </div>

          <div className="summary-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 28 }}>
            {[
              { label: "Student ID", value: student?.id || "Not loaded", icon: "🎓", color: "#3b82f6" },
              { label: "Department", value: studentDept, icon: "🏛️", color: DEPT_COLORS[student?.dept] || "#10b981" },
              { label: "Published Results", value: summary?.result_count ?? 0, icon: "📊", color: "#8b5cf6" },
              { label: "Pending Fees", value: summary ? `${(summary.unpaid_one_time_count || 0) + (summary.unpaid_semester_count || 0)}` : "0", icon: "💳", color: unpaidBadge ? "#ef4444" : "#10b981" },
            ].map((item) => (
              <div key={item.label} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "18px 16px", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, width: 3, height: "100%", background: item.color }} />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <p style={{ fontSize: "0.64rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>{item.label}</p>
                    <p style={{ fontSize: "0.98rem", fontWeight: 700, color: "var(--navy)" }}>{item.value}</p>
                  </div>
                  <span style={{ fontSize: "1.2rem", opacity: 0.75 }}>{item.icon}</span>
                </div>
              </div>
            ))}
          </div>

          <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 14 }}>
            Quick Access
          </p>

          <div className="feature-grid" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14 }}>
            {features.map((item, index) => (
              <motion.div key={item.key} className="feature-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + index * 0.08 }} onClick={() => navigate(item.path)}>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: `${item.color}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", marginBottom: 14 }}>
                  {item.icon}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <h3 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--navy)" }}>{item.label}</h3>
                  {item.badge && (
                    <span style={{ padding: "2px 7px", background: "rgba(239,68,68,0.1)", color: "#dc2626", borderRadius: 100, fontSize: "0.64rem", fontWeight: 700 }}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: "0.8rem", color: "var(--muted)", fontWeight: 300, lineHeight: 1.6 }}>{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
