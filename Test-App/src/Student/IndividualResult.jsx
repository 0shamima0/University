import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import StudentNav, { STUDENT_NAV_CSS } from "./StudentNav";
import { homeApi, studentApi } from "../lib/api";
import { mapResultBundle, mapStudent } from "../lib/mappers";
import { getStudentSessionCache } from "../lib/session";

const DEPT_COLORS = { CSE: "#3b82f6", EEE: "#f59e0b", ME: "#8b5cf6", Civil: "#10b981", Chemical: "#ef4444", Textile: "#06b6d4" };
const GRADE_POINTS = { "A+": 4.0, A: 3.75, "A-": 3.5, "B+": 3.25, B: 3.0, "B-": 2.75, "C+": 2.5, C: 2.25, "C-": 2.0, D: 1.75, F: 0.0 };
const GRADE_COLOR = { "A+": "#059669", A: "#10b981", "A-": "#34d399", "B+": "#3b82f6", B: "#6366f1", "B-": "#8b5cf6", "C+": "#f59e0b", C: "#f97316", "C-": "#fb923c", D: "#ef4444", F: "#dc2626" };

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400&family=Outfit:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  :root{--navy:#0a1628;--gold:#c9a84c;--muted:#7a7a8a;--sidebar-w:230px;}
  ${STUDENT_NAV_CSS}
  .sem-chip{padding:8px 14px;border-radius:20px;cursor:pointer;font-size:.78rem;font-weight:600;font-family:'Outfit',sans-serif;border:1.5px solid #e0dbd0;background:#fff;color:var(--muted);transition:all .2s;white-space:nowrap}
  .sem-chip.active{background:var(--navy);color:#fff;border-color:var(--navy)}
  .result-table{width:100%;border-collapse:collapse}
  .result-table th{background:#f4f2ed;padding:9px 12px;text-align:left;font-size:.64rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);border:1px solid #e8e4dc;white-space:nowrap}
  .result-table td{padding:9px 12px;border:1px solid #e8e4dc;font-size:.83rem;color:var(--navy)}
  .exam-tab{padding:9px 20px;background:transparent;color:var(--muted);border:none;cursor:pointer;font-family:'Outfit',sans-serif;font-weight:600;font-size:.78rem;transition:all .2s}
  .exam-tab.active{background:var(--navy);color:#fff}
  @media(max-width:900px){.s-sidebar{transform:translateX(-100%)!important}.s-sidebar.open{transform:translateX(0)!important}.s-main{margin-left:0!important}.s-topbar-btn{display:flex!important}}
  @media(max-width:640px){.s-main-pad{padding:14px!important}.search-flex{flex-direction:column!important}.summary-grid{grid-template-columns:repeat(2,1fr)!important}}
`;

function Sidebar({ sidebarOpen, setSidebarOpen, student }) {
  return <StudentNav active="result" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} student={student} deptColors={DEPT_COLORS} feeSemesters={{}} />;
}

function ResultTable({ data }) {
  if (!data) return null;
  const totalCredit = data.courses.reduce((a, c) => a + (parseFloat(c.credit) || 0), 0);
  const totalPts = data.courses.reduce((a, c) => a + (parseFloat(c.credit) || 0) * (GRADE_POINTS[c.grade] || 0), 0);
  return (
    <div>
      <div style={{ overflowX: "auto", marginBottom: 14 }}>
        <table className="result-table">
          <thead>
            <tr>
              <th>#</th><th>Course Code</th><th>Course Title</th><th>Credit</th><th>Letter Grade</th><th>Grade Point</th><th>Point Secured</th>
            </tr>
          </thead>
          <tbody>
            {data.courses.map((course, index) => {
              const pointSecured = ((parseFloat(course.credit) || 0) * (GRADE_POINTS[course.grade] || 0)).toFixed(2);
              return (
                <tr key={`${course.code}-${index}`}>
                  <td>{index + 1}</td>
                  <td style={{ fontWeight: 700 }}>{course.code}</td>
                  <td>{course.title}</td>
                  <td>{course.credit}</td>
                  <td>
                    <span style={{ padding: "2px 9px", borderRadius: 100, fontSize: "0.74rem", fontWeight: 700, background: `${GRADE_COLOR[course.grade] || "#888"}18`, color: GRADE_COLOR[course.grade] || "#888" }}>
                      {course.grade}
                    </span>
                  </td>
                  <td>{Number(course.gp).toFixed(2)}</td>
                  <td>{pointSecured}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="summary-grid" style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 8 }}>
        {[
          ["Credits Offered", totalCredit],
          ["Credits Earned", totalCredit],
          ["Points Secured", totalPts.toFixed(2)],
          ["GPA", data.gpa],
          ["Result", data.result],
        ].map(([label, value]) => (
          <div key={label} style={{ background: "var(--navy)", borderRadius: 4, padding: "12px 10px", textAlign: "center" }}>
            <p style={{ fontSize: "0.6rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(255,255,255,0.45)", fontWeight: 600, marginBottom: 4 }}>{label}</p>
            <p style={{ fontWeight: 700, fontSize: "0.92rem", color: label === "Result" ? (value === "Passed" ? "#6ee7b7" : "#fca5a5") : "var(--gold)" }}>{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ResultSection({ studentData }) {
  const semesters = Object.keys(studentData?.semesters || {});
  const [selectedSem, setSelectedSem] = useState(semesters[0] || null);
  const [selectedExam, setSelectedExam] = useState(null);
  const semData = selectedSem ? studentData.semesters[selectedSem] : null;

  useEffect(() => {
    if (!semData) return;
    if (semData.midTerm && !semData.semFinal) setSelectedExam("midTerm");
    else if (!semData.midTerm && semData.semFinal) setSelectedExam("semFinal");
    else setSelectedExam(null);
  }, [selectedSem]);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", padding: "12px 16px", background: "#f8f6f1", borderRadius: 6, marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: "50%", background: `${DEPT_COLORS[studentData.dept] || "#888"}20`, border: `2px solid ${DEPT_COLORS[studentData.dept] || "#888"}40`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: DEPT_COLORS[studentData.dept] || "#888" }}>
          {studentData.name.charAt(0)}
        </div>
        <div>
          <p style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--navy)" }}>{studentData.name}</p>
          <div style={{ display: "flex", gap: 8, marginTop: 2, flexWrap: "wrap" }}>
            <span style={{ padding: "1px 7px", background: `${DEPT_COLORS[studentData.dept] || "#888"}15`, color: DEPT_COLORS[studentData.dept] || "#888", borderRadius: 100, fontSize: "0.7rem", fontWeight: 700 }}>{studentData.dept}</span>
            <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>{studentData.studentId}</span>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
        {semesters.map((semester) => (
          <button key={semester} className={`sem-chip ${selectedSem === semester ? "active" : ""}`} onClick={() => setSelectedSem(semester)}>
            {semester}
          </button>
        ))}
      </div>

      {semData && (
        <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, overflow: "hidden" }}>
          {semData.midTerm && semData.semFinal && (
            <div style={{ display: "flex", borderBottom: "1px solid #ebe8e0" }}>
              <button className={`exam-tab ${selectedExam === "midTerm" ? "active" : ""}`} onClick={() => setSelectedExam("midTerm")}>Mid Term</button>
              <button className={`exam-tab ${selectedExam === "semFinal" ? "active" : ""}`} onClick={() => setSelectedExam("semFinal")}>Semester Final</button>
            </div>
          )}
          <div style={{ padding: "16px 18px" }}>
            {(selectedExam === "midTerm" || (semData.midTerm && !semData.semFinal)) && <ResultTable data={semData.midTerm} />}
            {(selectedExam === "semFinal" || (!semData.midTerm && semData.semFinal)) && <ResultTable data={semData.semFinal} />}
          </div>
        </div>
      )}
    </div>
  );
}

export default function IndividualResult() {
  const cachedStudent = getStudentSessionCache()?.student;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(cachedStudent ? mapStudent(cachedStudent) : null);
  const [ownData, setOwnData] = useState(null);
  const [searchId, setSearchId] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    studentApi
      .profile()
      .then((data) => setStudent(mapStudent(data)))
      .catch(() => {});

    studentApi
      .results()
      .then((data) => setOwnData(mapResultBundle(data)))
      .catch(() => setOwnData(null));
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchError("");
    try {
      const data = await homeApi.searchResults({
        student_id: searchId.trim(),
      });
      setSearchResult(mapResultBundle(data));
    } catch (err) {
      setSearchResult(null);
      setSearchError(err.message || "No results found.");
    }
  };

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
        <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 24px", height: 56, display: "flex", alignItems: "center", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
            <button className="s-topbar-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4 }}>
              <span style={{ display: "block", width: 21, height: 2, background: "var(--navy)" }} />
              <span style={{ display: "block", width: 15, height: 2, background: "var(--gold)" }} />
              <span style={{ display: "block", width: 21, height: 2, background: "var(--navy)" }} />
            </button>
            <span style={{ fontSize: "0.73rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Academic Results</span>
          </div>
        </div>

        <main className="s-main-pad" style={{ flex: 1, padding: "22px 24px", overflowY: "auto" }}>
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>Results</p>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Academic Results</h2>
          </div>

          <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "20px 22px", marginBottom: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
              <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)" }}>Search Any Student Result</p>
            </div>
            <form onSubmit={handleSearch}>
              <div className="search-flex" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input required placeholder="Enter Student ID..." value={searchId} onChange={(e) => setSearchId(e.target.value)} style={{ width: "100%", maxWidth: 260, minWidth: 170, padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 3, fontSize: "0.86rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none" }} />
                <button type="submit" style={{ padding: "10px 22px", background: "var(--navy)", color: "#fff", border: "none", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.79rem", letterSpacing: "0.12em", textTransform: "uppercase", cursor: "pointer", whiteSpace: "nowrap" }}>Search</button>
              </div>
            </form>
            {searchError && <div style={{ marginTop: 14, padding: "12px 14px", background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 4, fontSize: "0.83rem", color: "#dc2626" }}>⚠ {searchError}</div>}
            {searchResult && <div style={{ marginTop: 16 }}><ResultSection studentData={searchResult} /></div>}
          </div>

          <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "20px 22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
              <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)" }}>My Results</p>
              <span style={{ padding: "2px 8px", background: `${DEPT_COLORS[student?.dept] || "#3b82f6"}15`, color: DEPT_COLORS[student?.dept] || "#3b82f6", borderRadius: 100, fontSize: "0.7rem", fontWeight: 700 }}>
                {student?.name || "Not loaded"}
              </span>
            </div>
            {ownData ? (
              <ResultSection studentData={ownData} />
            ) : (
              <div style={{ textAlign: "center", padding: "36px", color: "var(--muted)" }}>
                <p style={{ fontSize: "0.86rem", fontStyle: "italic" }}>No results published yet for your account.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
