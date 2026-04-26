import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Header from "./Header";
import Footer from "./Footer";
import { homeApi } from "../lib/api";
import { mapResultBundle } from "../lib/mappers";
const DEPT_COLORS = { CSE: "#3b82f6", EEE: "#f59e0b", ME: "#8b5cf6", Civil: "#10b981", Chemical: "#ef4444", Textile: "#06b6d4" };
const GRADES = { "A+": 4, A: 3.75, "A-": 3.5, "B+": 3.25, B: 3, "B-": 2.75, "C+": 2.5, C: 2.25, "C-": 2, D: 1.75, F: 0 };
const GRADE_COLOR = { "A+": "#059669", A: "#10b981", "A-": "#34d399", "B+": "#3b82f6", B: "#6366f1", "B-": "#8b5cf6", "C+": "#f59e0b", C: "#f97316", "C-": "#fb923c", D: "#ef4444", F: "#dc2626" };

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400&family=Outfit:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  :root{--navy:#0a1628;--gold:#c9a84c;--cream:#f8f6f1;--muted:#7a7a8a;}
  .sem-chip{padding:8px 14px;border-radius:20px;cursor:pointer;font-size:.78rem;font-weight:600;font-family:'Outfit',sans-serif;border:1.5px solid #e0dbd0;background:#fff;color:var(--muted);transition:all .2s;white-space:nowrap;}
  .sem-chip.active{background:var(--navy);color:#fff;border-color:var(--navy);}
  .result-table{width:100%;border-collapse:collapse;}
  .result-table th{background:#f4f2ed;padding:9px 12px;text-align:left;font-size:.66rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);border:1px solid #e8e4dc;white-space:nowrap;}
  .result-table td{padding:9px 12px;border:1px solid #e8e4dc;font-size:.83rem;color:var(--navy);}
  @media(max-width:768px){.hero-title{font-size:2rem !important;}.search-row{flex-direction:column !important;}}
`;
const box = { background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6 };
const heroInput = { padding: "12px 14px", background: "rgba(255,255,255,0.1)", border: "1.5px solid rgba(255,255,255,0.2)", borderRadius: 3, fontSize: "0.88rem", fontFamily: "'Outfit',sans-serif", color: "#fff", outline: "none" };
const muted = { color: "var(--muted)" };
function ResultTable({ data }) {
  if (!data) return null;
  const total = data.courses.reduce((sum, course) => sum + (Number(course.credit) || 0), 0);
  const points = data.courses.reduce((sum, course) => sum + (Number(course.credit) || 0) * (GRADES[course.grade] || 0), 0);
  const summary = [
    ["Credits Offered", total],
    ["Credits Earned", total],
    ["Points Secured", points.toFixed(2)],
    ["GPA", data.gpa],
    ["Result", data.result],
  ];
  return (
    <div>
      <div style={{ overflowX: "auto", marginBottom: 14 }}>
        <table className="result-table">
          <thead>
            <tr>
              <th>#</th><th>Course Code</th><th>Course Title</th><th>Credit</th>
              <th>Letter Grade</th><th>Grade Point</th><th>Point Secured</th>
            </tr>
          </thead>
          <tbody>
            {data.courses.map((course, index) => (
              <tr key={index}>
                <td style={{ ...muted, fontSize: "0.76rem" }}>{index + 1}</td>
                <td style={{ fontWeight: 600, color: "var(--navy)" }}>{course.code}</td>
                <td>{course.title}</td>
                <td style={{ textAlign: "center" }}>{course.credit}</td>
                <td style={{ textAlign: "center" }}>
                  <span style={{ padding: "2px 8px", borderRadius: 100, fontSize: "0.72rem", fontWeight: 700, background: `${GRADE_COLOR[course.grade] || "#888"}15`, color: GRADE_COLOR[course.grade] || "#888" }}>
                    {course.grade}
                  </span>
                </td>
                <td style={{ textAlign: "center" }}>{course.gp.toFixed(2)}</td>
                <td style={{ textAlign: "center", fontWeight: 600 }}>{((Number(course.credit) || 0) * (GRADES[course.grade] || 0)).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 10, padding: 14, background: "var(--navy)", borderRadius: 4 }}>
        {summary.map(([label, value]) => (
          <div key={label} style={{ textAlign: "center" }}>
            <p style={{ fontSize: "0.62rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(255,255,255,0.5)", fontWeight: 600, marginBottom: 4 }}>{label}</p>
            <p style={{ fontWeight: 700, fontSize: "0.95rem", color: label === "Result" ? (value === "Passed" ? "#6ee7b7" : value === "Failed" ? "#fca5a5" : "var(--gold)") : "var(--gold)" }}>{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function Results() {
  const [studentId, setStudentId] = useState("");
  const [studentData, setStudentData] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedSem, setSelectedSem] = useState(null);
  const [selectedExam, setSelectedExam] = useState(null);
  const availableSems = studentData ? Object.keys(studentData.semesters) : [];
  const activeSem = selectedSem ? studentData?.semesters[selectedSem] : null;
  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await homeApi.searchResults({
        student_id: studentId.trim(),
      });
      const mapped = mapResultBundle(data);
      if (!mapped) {
        setStudentData(null);
        setNotFound(true);
      } else {
        setStudentData(mapped);
        setNotFound(false);
        setSelectedSem(null);
        setSelectedExam(null);
      }
    } catch {
      setStudentData(null);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };
  const selectSem = (semester) => {
    const sem = studentData.semesters[semester];
    setSelectedSem(semester);
    if (sem.midTerm && !sem.semFinal) setSelectedExam("midTerm");
    else if (!sem.midTerm && sem.semFinal) setSelectedExam("semFinal");
    else setSelectedExam(null);
  };
  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'Outfit',sans-serif" }}>
      <style>{CSS}</style>
      {/* Header */}
      <Header activePage="result" />
      {/* Hero + Search */}
      <div style={{ background: "var(--navy)", padding: "44px 28px 36px", textAlign: "center" }}>
        <div style={{ maxWidth: 680, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 12 }}>
            <span style={{ display: "block", width: 28, height: 1, background: "var(--gold)" }} />
            <span style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.28em", textTransform: "uppercase", color: "var(--gold)" }}>Academic Results</span>
            <span style={{ display: "block", width: 28, height: 1, background: "var(--gold)" }} />
          </div>
          <h1 className="hero-title" style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "2.6rem", fontWeight: 700, color: "#fff", fontStyle: "italic", lineHeight: 1.15, marginBottom: 10 }}>Result Search</h1>
          <p style={{ fontSize: "0.88rem", fontWeight: 300, color: "rgba(255,255,255,0.6)", lineHeight: 1.7, marginBottom: 24 }}>Enter your Student ID to view exam results.</p>
          <form onSubmit={handleSearch}>
            <div className="search-row" style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <input
                required
                value={studentId}
                placeholder="Student ID (e.g. CIET2023001)"
                onChange={(e) => setStudentId(e.target.value)}
                style={{ ...heroInput, flex: 1, minWidth: 200, maxWidth: 260 }}
                onFocus={(e) => (e.target.style.borderColor = "var(--gold)")}
                onBlur={(e) => (e.target.style.borderColor = "rgba(255,255,255,0.2)")}
              />
              <button type="submit" style={{ padding: "12px 26px", background: "var(--gold)", color: "var(--navy)", border: "none", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 700, fontSize: "0.8rem", letterSpacing: "0.14em", textTransform: "uppercase", cursor: "pointer", whiteSpace: "nowrap", opacity: loading ? 0.7 : 1 }} disabled={loading}>
                {loading ? "Searching..." : "Search Result"}
              </button>
            </div>
          </form>
        </div>
      </div>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 28px 40px" }}>
        <AnimatePresence mode="wait">
        {notFound && (
          <motion.div key="not-found" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ ...box, textAlign: "center", padding: 48 }}>
            <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.4 }}>🔍</div>
            <p style={{ fontWeight: 600, fontSize: "0.9rem", color: "var(--navy)", marginBottom: 6 }}>No results found</p>
            <p style={{ fontSize: "0.84rem", ...muted, fontWeight: 300 }}>Please check your Student ID.</p>
          </motion.div>
        )}
        {studentData && (
          <motion.div key="results" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            {/* Student info card */}
            <div style={{ ...box, padding: "18px 22px", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 46, height: 46, borderRadius: "50%", background: `${DEPT_COLORS[studentData.dept]}20`, border: `2px solid ${DEPT_COLORS[studentData.dept]}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem" }}>🎓</div>
                <div>
                  <p style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--navy)" }}>{studentData.name}</p>
                  <div style={{ display: "flex", gap: 8, marginTop: 3, fontSize: "0.72rem", ...muted }}>
                    <span style={{ padding: "2px 7px", background: `${DEPT_COLORS[studentData.dept]}15`, color: DEPT_COLORS[studentData.dept], borderRadius: 100, fontWeight: 700 }}>{studentData.dept}</span>
                    <span>{studentData.studentId}</span>
                  </div>
                </div>
              </div>
              <span style={{ fontSize: "0.78rem", ...muted }}>{availableSems.length} semester result{availableSems.length !== 1 ? "s" : ""} available</span>
            </div>
            {/* Semester chips */}
            <p style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", ...muted, marginBottom: 10 }}>Select Semester</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 22 }}>
              {availableSems.map((semester) => (
                <button key={semester} className={`sem-chip ${selectedSem === semester ? "active" : ""}`} onClick={() => selectSem(semester)}>
                  {semester}
                </button>
              ))}
            </div>
            {/* Exam type tabs */}
            <AnimatePresence>
              {activeSem && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {activeSem.midTerm && activeSem.semFinal && (
                    <div style={{ display: "flex", gap: 0, marginBottom: 16, ...box, borderRadius: 4, overflow: "hidden", width: "fit-content" }}>
                      {[["midTerm", "Mid Term"], ["semFinal", "Semester Final"]].map(([key, label]) => (
                        <button
                          key={key}
                          onClick={() => setSelectedExam(key)}
                          style={{ padding: "9px 20px", background: selectedExam === key ? "var(--navy)" : "transparent", color: selectedExam === key ? "#fff" : "var(--muted)", border: "none", cursor: "pointer", fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "0.78rem", letterSpacing: "0.08em", transition: "all 0.2s" }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                  {selectedExam && activeSem[selectedExam] && (
                    <div style={{ ...box, padding: "20px 22px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <div>
                          <p style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>{selectedSem}</p>
                          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.3rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>{activeSem[selectedExam].exam} Result</h3>
                        </div>
                      </div>
                      <ResultTable data={activeSem[selectedExam]} />
                    </div>
                  )}
                  {!selectedExam && (activeSem.midTerm || activeSem.semFinal) && (
                    <p style={{ fontSize: "0.84rem", ...muted, fontStyle: "italic" }}>Select an exam type above to view results.</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
        </AnimatePresence>
        {!studentData && !notFound && (
          <div style={{ textAlign: "center", padding: "60px 28px", ...muted }}>
            <div style={{ fontSize: "3rem", marginBottom: 14, opacity: 0.35 }}>📊</div>
            <p style={{ fontSize: "0.9rem", fontWeight: 300 }}>Enter your Student ID above to search for results.</p>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
