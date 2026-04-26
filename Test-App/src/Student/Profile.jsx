import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import StudentNav, { STUDENT_NAV_CSS } from "./StudentNav";
import { studentApi } from "../lib/api";
import { mapStudent } from "../lib/mappers";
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
  .info-row{display:flex;padding:11px 0;border-bottom:1px solid #f0ede8;gap:12px;}
  .info-label{font-size:.68rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);min-width:150px;flex-shrink:0;padding-top:1px;}
  .info-value{font-size:.88rem;color:var(--navy);font-weight:500;line-height:1.5;}
  @media(max-width:900px){.s-sidebar{transform:translateX(-100%)!important}.s-sidebar.open{transform:translateX(0)!important}.s-main{margin-left:0!important}.s-topbar-btn{display:flex!important}}
  @media(max-width:640px){.s-main-pad{padding:14px!important}.profile-grid{grid-template-columns:1fr!important}.info-row{flex-direction:column;gap:4px}.info-label{min-width:auto}}
`;

function Sidebar({ sidebarOpen, setSidebarOpen, student }) {
  return (
    <StudentNav
      active="profile"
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
        <span style={{ fontSize: "0.73rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Profile</span>
      </div>
    </div>
  );
}

export default function Profile() {
  const cachedStudent = getStudentSessionCache()?.student;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(cachedStudent ? mapStudent(cachedStudent) : null);

  useEffect(() => {
    studentApi
      .profile()
      .then((data) => setStudent(mapStudent(data)))
      .catch(() => {});
  }, []);

  const profile = student || {};
  const deptColor = DEPT_COLORS[profile.dept] || "#3b82f6";
  const sections = [
    {
      title: "Personal Information",
      rows: [
        ["Full Name", profile.name || "Not available"],
        ["Father's Name", profile.fatherName || "Not available"],
        ["Mother's Name", profile.motherName || "Not available"],
        ["Date of Birth", profile.dob || "Not available"],
        ["Mobile Number", profile.mobile || "Not available"],
        ["Email Address", profile.email || "Not available"],
        ["Present Address", profile.presentAddress || "Not available"],
        ["Permanent Address", profile.permanentAddress || "Not available"],
      ],
    },
    {
      title: "Academic Information",
      rows: [
        ["Student ID", profile.id || "Not available"],
        ["Department", profile.dept || "Not available"],
        ["Session", profile.session || "Not available"],
        ["Current Year", profile.year ? `${profile.year} Year` : "Not available"],
        ["Running Semester", profile.semester || "Not available"],
        ["Admission Date", profile.admissionDate || "Not available"],
      ],
    },
    {
      title: "Previous Education",
      rows: [
        ["SSC Roll", profile.sscRoll || "Not available"],
        ["SSC Registration", profile.sscReg || "Not available"],
        ["HSC Roll", profile.hscRoll || "Not available"],
        ["HSC Registration", profile.hscReg || "Not available"],
      ],
    },
  ];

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
              <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>Account</p>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>My Profile</h2>
            </div>

            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ background: "var(--navy)", borderRadius: 8, padding: "28px", marginBottom: 20, display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap" }}>
              <div style={{ width: 72, height: 72, borderRadius: "50%", background: `${deptColor}30`, border: `3px solid ${deptColor}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Cormorant Garamond',serif", fontSize: "2rem", fontWeight: 700, color: "var(--gold)" }}>
                {(profile.name || "Student").charAt(0)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.5rem", fontWeight: 700, color: "#fff", fontStyle: "italic", marginBottom: 5 }}>
                  {profile.name || "Student Profile"}
                </h3>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span style={{ padding: "3px 10px", background: `${deptColor}25`, color: "var(--gold)", borderRadius: 100, fontSize: "0.72rem", fontWeight: 700 }}>
                    {profile.dept || "Department Pending"}
                  </span>
                  <span style={{ padding: "3px 10px", background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)", borderRadius: 100, fontSize: "0.72rem" }}>
                    {profile.semester || "Semester Pending"}
                  </span>
                </div>
                <p style={{ fontSize: "0.76rem", color: "rgba(255,255,255,0.4)", marginTop: 6 }}>
                  {(profile.id || "Student ID Pending")} · Session {profile.session || "Pending"}
                </p>
              </div>
            </motion.div>

            <div className="profile-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {sections.map((section, index) => (
                <motion.div key={section.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + index * 0.08 }} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "20px 22px", gridColumn: index === 0 ? "1/-1" : "auto" }}>
                  <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 14, paddingBottom: 10, borderBottom: "2px solid var(--gold)", display: "inline-block" }}>
                    {section.title}
                  </p>
                  <div style={{ marginTop: 6 }}>
                    {section.rows.map(([label, value]) => (
                      <div key={label} className="info-row">
                        <span className="info-label">{label}</span>
                        <span className="info-value">{value}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
