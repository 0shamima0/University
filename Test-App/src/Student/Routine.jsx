import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import StudentNav, { STUDENT_NAV_CSS } from "./StudentNav";
import { studentApi } from "../lib/api";
import { mapRoutine, mapStudent } from "../lib/mappers";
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
  :root{--navy:#0a1628;--gold:#c9a84c;--muted:#7a7a8a;--sidebar-w:230px;}
  ${STUDENT_NAV_CSS}
  @media(max-width:900px){.s-sidebar{transform:translateX(-100%)!important}.s-sidebar.open{transform:translateX(0)!important}.s-main{margin-left:0!important}.s-topbar-btn{display:flex!important}}
  @media(max-width:640px){.s-main-pad{padding:14px!important}}
`;

function Sidebar({ sidebarOpen, setSidebarOpen, student }) {
  return (
    <StudentNav
      active="routine"
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      student={student}
      deptColors={DEPT_COLORS}
      feeSemesters={{}}
    />
  );
}

function Topbar({ setSidebarOpen }) {
  return (
    <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 24px", height: 56, display: "flex", alignItems: "center", position: "sticky", top: 0, zIndex: 100 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
        <button className="s-topbar-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4 }}>
          <span style={{ display: "block", width: 21, height: 2, background: "var(--navy)" }} />
          <span style={{ display: "block", width: 15, height: 2, background: "var(--gold)" }} />
          <span style={{ display: "block", width: 21, height: 2, background: "var(--navy)" }} />
        </button>
        <span style={{ fontSize: "0.73rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Routine</span>
      </div>
    </div>
  );
}

export default function Routine() {
  const cachedStudent = getStudentSessionCache()?.student;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(cachedStudent ? mapStudent(cachedStudent) : null);
  const [routines, setRoutines] = useState([]);
  const [viewRoutine, setViewRoutine] = useState(null);

  useEffect(() => {
    studentApi
      .profile()
      .then((data) => setStudent(mapStudent(data)))
      .catch(() => {});

    studentApi
      .routine()
      .then((items) => setRoutines(items.map(mapRoutine)))
      .catch(() => setRoutines([]));
  }, []);

  const dept = student?.dept || "";
  const deptColor = DEPT_COLORS[dept] || "#3b82f6";

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} student={student} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }} />
        )}
      </AnimatePresence>

      <div className="s-main" style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <Topbar setSidebarOpen={setSidebarOpen} />

        <main className="s-main-pad" style={{ flex: 1, padding: "22px 24px", overflowY: "auto" }}>
          <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 8, padding: "22px 24px" }}>
            <div style={{ marginBottom: 22 }}>
              <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>Schedule</p>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Class Routine</h2>
              <p style={{ fontSize: "0.84rem", color: "var(--muted)", fontWeight: 300, marginTop: 4 }}>
                {dept ? <>Showing routines for <span style={{ fontWeight: 600, color: deptColor }}>{dept} Department</span></> : "Routine data will appear here after backend sync."}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {routines.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px", color: "var(--muted)" }}>
                  <div style={{ fontSize: "2.5rem", marginBottom: 10, opacity: 0.4 }}>📅</div>
                  No routine uploaded yet.
                </div>
              ) : (
                routines.map((routine, index) => (
                  <motion.div key={routine.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 8, background: `${deptColor}15`, border: `1.5px solid ${deptColor}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", flexShrink: 0 }}>
                        {routine.fileType?.toLowerCase().includes("pdf") ? "📄" : "🖼️"}
                      </div>
                      <div>
                        <p style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>{routine.semester}</p>
                        <div style={{ display: "flex", gap: 8, fontSize: "0.71rem", color: "var(--muted)", marginTop: 2, flexWrap: "wrap" }}>
                          <span style={{ padding: "1px 7px", background: `${deptColor}12`, color: deptColor, borderRadius: 100, fontWeight: 700 }}>{routine.dept}</span>
                          <span>📎 {routine.fileName}</span>
                          <span>Uploaded: {routine.uploadedAt}</span>
                        </div>
                      </div>
                    </div>
                    <button onClick={() => setViewRoutine(routine)} style={{ padding: "8px 18px", fontSize: "0.76rem", fontWeight: 700, background: "var(--navy)", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontFamily: "'Outfit',sans-serif", letterSpacing: "0.08em", whiteSpace: "nowrap" }}>
                      View Routine
                    </button>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </main>
      </div>

      <AnimatePresence>
        {viewRoutine && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.65)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", padding: 20 }} onClick={() => setViewRoutine(null)}>
            <motion.div initial={{ scale: 0.93, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.93 }} onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: 8, width: "100%", maxWidth: 560, border: "1px solid #ebe8e0", overflow: "hidden" }}>
              <div style={{ background: "var(--navy)", padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <p style={{ fontSize: "0.64rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 3 }}>Routine</p>
                  <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.3rem", fontWeight: 700, color: "#fff", fontStyle: "italic" }}>{viewRoutine.semester}</h3>
                </div>
                <button onClick={() => setViewRoutine(null)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: "1rem" }}>✕</button>
              </div>
              <div style={{ padding: "24px" }}>
                {viewRoutine.fileType?.toLowerCase().includes("pdf") ? (
                  <iframe src={viewRoutine.file} title="routine-preview" style={{ width: "100%", height: 420, border: "1px solid #ebe8e0", borderRadius: 4 }} />
                ) : (
                  <img src={viewRoutine.file} alt={viewRoutine.fileName} style={{ width: "100%", borderRadius: 4, border: "1px solid #ebe8e0", objectFit: "contain", maxHeight: 420 }} />
                )}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
                  <a href={viewRoutine.file} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", padding: "11px 18px", background: "var(--navy)", color: "#fff", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.8rem", letterSpacing: "0.1em", textTransform: "uppercase", textDecoration: "none" }}>
                    Download Routine
                  </a>
                  <button onClick={() => setViewRoutine(null)} style={{ padding: "11px 18px", background: "#f5f3ee", color: "var(--muted)", border: "none", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.8rem", letterSpacing: "0.1em", textTransform: "uppercase", cursor: "pointer" }}>
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
