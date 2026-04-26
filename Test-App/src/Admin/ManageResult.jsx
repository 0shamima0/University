import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi, homeApi } from "../lib/api";
import { mapDepartmentOptions, mapResult, mapSemesterOptions, mapStudent } from "../lib/mappers";
import { getAdminSessionCache } from "../lib/session";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import SuccessToast from "../components/SuccessToast";

const DEPT_COLORS = {
  CSE: "#3b82f6",
  EEE: "#f59e0b",
  ME: "#8b5cf6",
  Civil: "#10b981",
  Chemical: "#ef4444",
  Textile: "#06b6d4",
};

const GRADES = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F"];
const GRADE_POINTS = { "A+": 4.0, A: 3.75, "A-": 3.5, "B+": 3.25, B: 3.0, "B-": 2.75, "C+": 2.5, C: 2.25, "C-": 2.0, D: 1.75, F: 0.0 };
const RESULT_OPTIONS = ["Passed", "Failed", "Promoted"];
const EXAM_ORDER = { "Mid Term": 1, "Semester Final": 2 };
const RESULT_STYLES = {
  Passed: { background: "rgba(16,185,129,0.1)", color: "#059669" },
  Failed: { background: "rgba(239,68,68,0.1)", color: "#dc2626" },
  Promoted: { background: "rgba(59,130,246,0.1)", color: "#2563eb" },
};

const SHARED_CSS = `
  ${ADMIN_SHELL_CSS}
  .dept-chip { padding:10px 18px; border-radius:6px; cursor:pointer; font-size:0.82rem; font-weight:600; font-family:'Outfit',sans-serif; border:2px solid #e0dbd0; background:#fff; color:var(--muted); transition:all 0.2s; }
  .dept-chip:hover { transform:translateY(-2px); box-shadow:0 6px 18px rgba(10,22,40,0.08); }
  .result-chip { padding:8px 14px; border-radius:20px; cursor:pointer; font-size:0.78rem; font-weight:600; font-family:'Outfit',sans-serif; border:1.5px solid #e0dbd0; background:#fff; color:var(--muted); transition:all 0.2s; white-space:nowrap; }
  .result-chip.active { background:var(--navy); color:#fff; border-color:var(--navy); }
  .btn-sm { padding:5px 12px; font-size:0.72rem; font-weight:600; border-radius:2px; cursor:pointer; font-family:'Outfit',sans-serif; border:1px solid; }
  .result-table th { background:#f4f2ed; padding:10px 12px; text-align:left; font-size:0.68rem; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; color:var(--muted); white-space:nowrap; border:1px solid #e8e4dc; }
  .result-table td { padding:8px 10px; border:1px solid #e8e4dc; font-size:0.83rem; color:var(--navy); }
  .result-table input, .result-table select { width:100%; padding:6px 8px; border:1.5px solid #e0dbd0; border-radius:2px; font-size:0.82rem; font-family:'Outfit',sans-serif; color:var(--navy); outline:none; background:#fff; }
  .result-table input:focus, .result-table select:focus { border-color:var(--gold); }
  .btn-primary { padding:12px 28px; background:var(--navy); color:#fff; border:2px solid var(--navy); border-radius:2px; font-family:'Outfit',sans-serif; font-weight:600; font-size:0.8rem; letter-spacing:0.14em; text-transform:uppercase; cursor:pointer; transition:all 0.25s; }
  .btn-primary:hover { background:var(--gold); border-color:var(--gold); color:var(--navy); }
  @media(max-width:640px) {
    .main-pad{padding:16px !important;}
    .result-top{flex-direction:column !important; align-items:stretch !important;}
    .student-modal-meta{flex-direction:column !important; align-items:flex-start !important;}
  }
`;

function Sidebar({ sidebarOpen, setSidebarOpen }) {
  return <AdminNav active="manage-results" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function createEmptyRow() {
  return {
    id: Date.now() + Math.random(),
    courseCode: "",
    courseTitle: "",
    credit: "",
    letterGrade: "",
    gradePoint: "",
    pointSecured: "",
  };
}

function ResultFormModal({ students, departments, semesters, initialData, onClose, onSaved }) {
  const isEdit = Boolean(initialData);
  const [studentId, setStudentId] = useState(initialData?.studentId || "");
  const [department, setDepartment] = useState(initialData?.dept || "");
  const [sessionValue, setSessionValue] = useState(initialData?.session || "");
  const [semester, setSemester] = useState(`${initialData?.semesterNo || ""}`);
  const [exam, setExam] = useState(initialData?.exam || "");
  const [rows, setRows] = useState(
    initialData?.rows?.length
      ? initialData.rows.map((row) => ({ ...row, id: row.id || Date.now() + Math.random() }))
      : [createEmptyRow(), createEmptyRow(), createEmptyRow()]
  );
  const [resultStatus, setResultStatus] = useState(initialData?.result || "");
  const [resultTouched, setResultTouched] = useState(Boolean(initialData?.result));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const student = useMemo(
    () => students.find((item) => item.id.toLowerCase() === studentId.trim().toLowerCase()),
    [students, studentId]
  );

  const summary = useMemo(() => {
    const filled = rows.filter((row) => row.courseCode || row.courseTitle || row.credit || row.letterGrade);
    const credits = filled.reduce((total, row) => total + (Number(row.credit) || 0), 0);
    const totalPoints = filled.reduce((total, row) => total + (Number(row.pointSecured) || 0), 0);
    const hasFail = filled.some((row) => row.letterGrade === "F");
    const gpa = credits ? (totalPoints / credits).toFixed(2) : "0.00";
    return {
      creditsOffered: credits.toFixed(2),
      creditsEarned: credits.toFixed(2),
      totalPoints: totalPoints.toFixed(2),
      gpa,
      result: hasFail ? "Failed" : "Passed",
    };
  }, [rows]);

  useEffect(() => {
    if (!resultTouched) {
      setResultStatus(summary.result);
    }
  }, [summary.result, resultTouched]);

  useEffect(() => {
    if (!student) return;
    setDepartment(student.dept || "");
    setSessionValue(student.session || "");
  }, [student]);

  const updateRow = (index, key, value) => {
    setRows((prev) =>
      prev.map((row, rowIndex) => {
        if (rowIndex !== index) return row;
        const updated = { ...row, [key]: value };
        if (key === "letterGrade") {
          updated.gradePoint = GRADE_POINTS[value] !== undefined ? GRADE_POINTS[value].toFixed(2) : "";
        }
        const credit = Number(key === "credit" ? value : updated.credit || 0);
        const gradePoint = Number(key === "letterGrade" ? GRADE_POINTS[value] || 0 : updated.gradePoint || 0);
        updated.pointSecured = updated.credit || updated.letterGrade ? (credit * gradePoint).toFixed(2) : "";
        return updated;
      })
    );
    setError("");
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const trimmedRows = rows
      .map((row) => ({
        ...row,
        courseCode: row.courseCode.trim(),
        courseTitle: row.courseTitle.trim(),
        credit: `${row.credit}`.trim(),
        letterGrade: `${row.letterGrade}`.trim(),
        gradePoint: `${row.gradePoint}`.trim(),
        pointSecured: `${row.pointSecured}`.trim(),
      }))
      .filter((row) => row.courseCode || row.courseTitle || row.credit || row.letterGrade);

    if (!student) {
      setError("Please enter a valid student ID.");
      return;
    }
    if (!semester || !exam) {
      setError("Semester and exam are required.");
      return;
    }
    if (!department || !sessionValue.trim()) {
      setError("Department and session are required.");
      return;
    }
    if (!trimmedRows.length) {
      setError("At least one course row is required.");
      return;
    }

    const invalidRow = trimmedRows.findIndex((row) => !row.courseCode || !row.courseTitle || !row.credit || !row.letterGrade);
    if (invalidRow !== -1) {
      setError(`Row ${invalidRow + 1} is incomplete.`);
      return;
    }

    const courseCodeSet = new Set();
    const courseTitleSet = new Set();
    for (const row of trimmedRows) {
      const code = row.courseCode.toUpperCase();
      const title = row.courseTitle.toLowerCase();
      if (courseCodeSet.has(code)) {
        setError("Same exam e duplicate course code allowed na.");
        return;
      }
      if (courseTitleSet.has(title)) {
        setError("Same exam e duplicate course title allowed na.");
        return;
      }
      courseCodeSet.add(code);
      courseTitleSet.add(title);
    }

    try {
      setSaving(true);
      setError("");
      const payload = {
        student_id: student.id,
        session: sessionValue,
        department,
        semester: Number(semester),
        exam,
        total_credit_offered: Number(summary.creditsOffered),
        total_credit_earned: Number(summary.creditsEarned),
        total_point_secured: Number(summary.totalPoints),
        grade_point_average: Number(summary.gpa),
        result: resultStatus || summary.result,
        items: trimmedRows.map((row) => ({
          course_code: row.courseCode,
          course_title: row.courseTitle,
          credit: Number(row.credit),
          letter_grade: row.letterGrade,
          grade_point: Number(row.gradePoint || GRADE_POINTS[row.letterGrade] || 0),
          point_secured: Number(row.pointSecured || 0),
        })),
      };

      const saved = isEdit
        ? await adminApi.updateResult(initialData.id, payload)
        : await adminApi.createResult(payload);

      onSaved(mapResult(saved));
    } catch (saveError) {
      setError(saveError.message || "Result save failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.6)", zIndex: 600, display: "flex", alignItems: "flex-start", justifyContent: "center", backdropFilter: "blur(4px)", padding: "24px 16px", overflowY: "auto" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95 }}
        onClick={(event) => event.stopPropagation()}
        style={{ background: "#f4f2ed", borderRadius: 8, width: "100%", maxWidth: 920, border: "1px solid #ebe8e0", overflow: "hidden" }}
      >
        <div style={{ background: "var(--navy)", padding: "22px 28px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>Result Management</p>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.5rem", fontWeight: 700, color: "#fff", fontStyle: "italic" }}>
              {isEdit ? "Update Result" : "Add New Result"}
            </h3>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", width: 34, height: 34, borderRadius: "50%", cursor: "pointer", fontSize: "1rem" }}>x</button>
        </div>

        <form onSubmit={handleSave} style={{ padding: "24px 28px" }}>
          <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "22px 24px", marginBottom: 18 }}>
            <p style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 16, paddingBottom: 10, borderBottom: "2px solid var(--gold)", display: "inline-block" }}>
              Student & Exam Information
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginTop: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Student ID</label>
                <input
                  value={studentId}
                  placeholder="Enter student ID"
                  onChange={(event) => setStudentId(event.target.value)}
                  style={{ width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.85rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Department</label>
                <select value={department} onChange={(event) => setDepartment(event.target.value)} style={{ width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.85rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }}>
                  <option value="">Select department</option>
                  {departments.map((item) => <option key={item.code} value={item.code}>{item.code}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Session</label>
                <input value={sessionValue} onChange={(event) => setSessionValue(event.target.value)} style={{ width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.85rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Semester</label>
                <select value={semester} onChange={(event) => setSemester(event.target.value)} style={{ width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.85rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }}>
                  <option value="">Select semester</option>
                  {semesters.map((item) => <option key={item.semesterNo} value={item.semesterNo}>{item.title}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Exam</label>
                <select value={exam} onChange={(event) => setExam(event.target.value)} style={{ width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.85rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }}>
                  <option value="">Select exam</option>
                  {["Mid Term", "Semester Final"].map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "22px 24px", marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <p style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)", paddingBottom: 10, borderBottom: "2px solid var(--gold)", display: "inline-block" }}>Course Results</p>
              <button type="button" onClick={() => setRows((prev) => [...prev, createEmptyRow()])} style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--navy)", color: "var(--gold)", border: "none", cursor: "pointer", fontSize: "1.2rem", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>+</button>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table className="result-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>#</th>
                    <th style={{ minWidth: 110 }}>Course Code</th>
                    <th style={{ minWidth: 170 }}>Course Title</th>
                    <th style={{ width: 70 }}>Credit</th>
                    <th style={{ width: 110 }}>Letter Grade</th>
                    <th style={{ width: 100 }}>Grade Point</th>
                    <th style={{ width: 110 }}>Point Secured</th>
                    <th style={{ width: 38 }} />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={row.id}>
                      <td style={{ textAlign: "center", color: "var(--muted)", fontSize: "0.78rem", padding: "8px 6px" }}>{index + 1}</td>
                      <td><input placeholder="CSE-101" value={row.courseCode} onChange={(event) => updateRow(index, "courseCode", event.target.value)} /></td>
                      <td><input placeholder="Course title" value={row.courseTitle} onChange={(event) => updateRow(index, "courseTitle", event.target.value)} /></td>
                      <td><input type="number" min="0" step="0.5" placeholder="3" value={row.credit} onChange={(event) => updateRow(index, "credit", event.target.value)} /></td>
                      <td>
                        <select value={row.letterGrade} onChange={(event) => updateRow(index, "letterGrade", event.target.value)}>
                          <option value="">--</option>
                          {GRADES.map((item) => <option key={item}>{item}</option>)}
                        </select>
                      </td>
                      <td><input readOnly value={row.gradePoint} style={{ background: "#f8f6f1", cursor: "default" }} /></td>
                      <td><input readOnly value={row.pointSecured} style={{ background: "#f8f6f1", cursor: "default" }} /></td>
                      <td style={{ textAlign: "center", padding: "8px 4px" }}>
                        {rows.length > 1 && <button type="button" onClick={() => setRows((prev) => prev.filter((item) => item.id !== row.id))} style={{ background: "none", border: "none", color: "#dc2626", cursor: "pointer", fontSize: "1rem", padding: 2 }}>x</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "22px 24px", marginBottom: 22 }}>
            <p style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 16, paddingBottom: 10, borderBottom: "2px solid var(--gold)", display: "inline-block" }}>Summary</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, marginTop: 12 }}>
              {[
                ["Total Credits Offered", summary.creditsOffered],
                ["Total Credits Earned", summary.creditsEarned],
                ["Total Point Secured", summary.totalPoints],
                ["Average Grade Point", summary.gpa],
              ].map(([label, value]) => (
                <div key={label}>
                  <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>{label}</label>
                  <input readOnly value={value} style={{ width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.85rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#f8f6f1" }} />
                </div>
              ))}
              <div>
                <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Result</label>
                <select
                  value={resultStatus}
                  onChange={(event) => {
                    setResultStatus(event.target.value);
                    setResultTouched(true);
                  }}
                  style={{ width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.85rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }}
                >
                  {RESULT_OPTIONS.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
            </div>
          </div>

          {error && <div style={{ marginBottom: 16, padding: "12px 14px", borderRadius: 4, background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#b91c1c", fontSize: "0.8rem" }}>{error}</div>}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" onClick={onClose} style={{ padding: "11px 18px", background: "#fff", color: "var(--muted)", border: "1.5px solid #e0dbd0", borderRadius: 2, fontFamily: "'Outfit',sans-serif", cursor: "pointer" }}>Cancel</button>
            <button className="btn-primary" type="submit" disabled={saving} style={{ opacity: saving ? 0.7 : 1 }}>
              {saving ? "Saving..." : isEdit ? "Update Result" : "Save Result"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function StudentResultsModal({ student, results, onClose, onEdit, onDelete }) {
  const [selectedSemester, setSelectedSemester] = useState("");
  const [selectedExam, setSelectedExam] = useState("");

  const semesters = useMemo(() => {
    const map = new Map();
    results
      .slice()
      .sort((a, b) => a.semesterNo - b.semesterNo || (EXAM_ORDER[a.exam] || 99) - (EXAM_ORDER[b.exam] || 99))
      .forEach((item) => {
        if (!map.has(item.semesterNo)) {
          map.set(item.semesterNo, { semesterNo: item.semesterNo, title: item.semester, results: [] });
        }
        map.get(item.semesterNo).results.push(item);
      });
    return Array.from(map.values());
  }, [results]);

  useEffect(() => {
    if (!semesters.length) {
      setSelectedSemester("");
      return;
    }
    setSelectedSemester((prev) => (semesters.some((item) => String(item.semesterNo) === String(prev)) ? prev : String(semesters[0].semesterNo)));
  }, [semesters]);

  const activeSemester = useMemo(
    () => semesters.find((item) => String(item.semesterNo) === String(selectedSemester)) || null,
    [semesters, selectedSemester]
  );

  const exams = activeSemester?.results || [];

  useEffect(() => {
    if (!exams.length) {
      setSelectedExam("");
      return;
    }
    if (exams.length === 1) {
      setSelectedExam(exams[0].exam);
      return;
    }
    setSelectedExam((prev) => (exams.some((item) => item.exam === prev) ? prev : exams[0].exam));
  }, [exams]);

  const activeResult = useMemo(
    () => exams.find((item) => item.exam === selectedExam) || exams[0] || null,
    [exams, selectedExam]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.55)", zIndex: 600, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", padding: 16 }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.94 }}
        onClick={(event) => event.stopPropagation()}
        style={{ background: "#fff", borderRadius: 8, width: "100%", maxWidth: 980, maxHeight: "90vh", overflow: "hidden", border: "1px solid #ebe8e0", display: "flex", flexDirection: "column" }}
      >
        <div style={{ background: "var(--navy)", padding: "22px 28px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <p style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>Student Results</p>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.5rem", fontWeight: 700, color: "#fff", fontStyle: "italic" }}>{student.name}</h3>
            <div className="student-modal-meta" style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
              <span style={{ padding: "3px 10px", background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.85)", borderRadius: 100, fontSize: "0.72rem" }}>{student.id}</span>
              <span style={{ padding: "3px 10px", background: `${DEPT_COLORS[student.dept] || "#888"}25`, color: "var(--gold)", borderRadius: 100, fontSize: "0.72rem", fontWeight: 700 }}>{student.dept}</span>
              <span style={{ padding: "3px 10px", background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)", borderRadius: 100, fontSize: "0.72rem" }}>Running Semester: {student.semester}</span>
            </div>
          </div>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", width: 34, height: 34, borderRadius: "50%", cursor: "pointer", fontSize: "1rem" }}>x</button>
        </div>

        <div style={{ padding: "22px 28px", overflowY: "auto" }}>
          {semesters.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--muted)" }}>No published results found for this student.</div>
          ) : (
            <>
              <p style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 10 }}>Semesters</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                {semesters.map((item) => (
                  <button key={item.semesterNo} className={`result-chip ${String(item.semesterNo) === String(selectedSemester) ? "active" : ""}`} onClick={() => setSelectedSemester(String(item.semesterNo))}>
                    {item.title}
                  </button>
                ))}
              </div>

              {exams.length > 1 && (
                <>
                  <p style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 10 }}>Exams</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
                    {exams.map((item) => (
                      <button key={item.id} className={`result-chip ${item.exam === selectedExam ? "active" : ""}`} onClick={() => setSelectedExam(item.exam)}>
                        {item.exam}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {activeResult && (
                <div style={{ background: "#f8f6f1", border: "1px solid #ebe8e0", borderRadius: 6, padding: "20px 22px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 18 }}>
                    {[
                      ["Exam", activeResult.exam],
                      ["GPA", activeResult.gpa],
                      ["Result", activeResult.result],
                      ["Total Credit Offered", activeResult.creditsOffered],
                      ["Total Credit Earned", activeResult.creditsEarned],
                      ["Total Point Secured", activeResult.totalPoints],
                    ].map(([label, value]) => (
                      <div key={label} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 4, padding: "12px 14px" }}>
                        <p style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>{label}</p>
                        {label === "Result" ? (
                          <span style={{ padding: "3px 10px", borderRadius: 100, fontSize: "0.72rem", fontWeight: 700, background: RESULT_STYLES[value]?.background || "rgba(122,122,138,0.12)", color: RESULT_STYLES[value]?.color || "var(--muted)" }}>{value}</span>
                        ) : (
                          <p style={{ fontSize: "0.95rem", color: "var(--navy)", fontWeight: 700 }}>{value || "-"}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", background: "#fff" }}>
                      <thead>
                        <tr style={{ background: "var(--navy)" }}>
                          {["#", "Course Code", "Course Title", "Credit", "Letter Grade", "Grade Point", "Point Secured"].map((heading) => (
                            <th key={heading} style={{ padding: "11px 12px", textAlign: "left", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.75)", whiteSpace: "nowrap" }}>{heading}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeResult.rows.map((row, index) => (
                          <tr key={row.id || `${row.courseCode}-${index}`} style={{ borderTop: "1px solid #f0ede8" }}>
                            <td style={{ padding: "11px 12px", color: "var(--muted)", fontSize: "0.78rem" }}>{index + 1}</td>
                            <td style={{ padding: "11px 12px", fontWeight: 700, color: "var(--gold)" }}>{row.courseCode}</td>
                            <td style={{ padding: "11px 12px", color: "var(--navy)" }}>{row.courseTitle}</td>
                            <td style={{ padding: "11px 12px", color: "var(--muted)" }}>{row.credit}</td>
                            <td style={{ padding: "11px 12px", color: "var(--navy)", fontWeight: 600 }}>{row.letterGrade}</td>
                            <td style={{ padding: "11px 12px", color: "var(--muted)" }}>{row.gradePoint}</td>
                            <td style={{ padding: "11px 12px", color: "var(--muted)" }}>{row.pointSecured}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
                    <button className="btn-sm" onClick={() => onEdit(activeResult)} style={{ padding: "10px 18px", background: "rgba(201,168,76,0.1)", color: "var(--gold)", borderColor: "rgba(201,168,76,0.3)" }}>Update</button>
                    <button className="btn-sm" onClick={() => onDelete(activeResult)} style={{ padding: "10px 18px", background: "rgba(239,68,68,0.08)", color: "#dc2626", borderColor: "rgba(239,68,68,0.2)" }}>Delete</button>
                    <button className="btn-sm" onClick={onClose} style={{ padding: "10px 18px", background: "rgba(10,22,40,0.08)", color: "var(--navy)", borderColor: "rgba(10,22,40,0.18)" }}>Close</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function ManageResult() {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState([]);
  const [results, setResults] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editResult, setEditResult] = useState(null);
  const [viewStudent, setViewStudent] = useState(null);
  const [deleteResult, setDeleteResult] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [resultItems, studentItems, departmentItems, semesterItems] = await Promise.all([
        adminApi.getResults(),
        adminApi.getStudents(),
        homeApi.getDepartments(),
        homeApi.getSemesters(),
      ]);
      const mappedDepartments = mapDepartmentOptions(departmentItems);
      const mappedStudents = studentItems.map(mapStudent);
      setResults(resultItems.map(mapResult));
      setStudents(mappedStudents);
      setDepartments(mappedDepartments);
      setSemesters(mapSemesterOptions(semesterItems));
      setSelectedDept((prev) => prev || mappedDepartments[0]?.code || "");
      if (viewStudent?.id) {
        setViewStudent(mappedStudents.find((item) => item.id === viewStudent.id) || null);
      }
    } finally {
      setLoading(false);
    }
  }

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students
      .filter((item) => !selectedDept || item.dept === selectedDept)
      .filter((item) => {
        if (!query) return true;
        return [item.name, item.id, item.dept, item.semester].some((value) => (value || "").toLowerCase().includes(query));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [students, selectedDept, search]);

  const studentResults = useMemo(() => {
    if (!viewStudent) return [];
    return results
      .filter((item) => item.studentId === viewStudent.id)
      .slice()
      .sort((a, b) => a.semesterNo - b.semesterNo || (EXAM_ORDER[a.exam] || 99) - (EXAM_ORDER[b.exam] || 99));
  }, [results, viewStudent]);

  const handleSaved = async () => {
    setShowAddForm(false);
    setEditResult(null);
    await loadData();
    setSuccessMessage("Result Saved Successfully.");
    setTimeout(() => setSuccessMessage(""), 1800);
  };

  const handleDelete = async (resultItem) => {
    try {
      await adminApi.deleteResult(resultItem.id);
      setResults((prev) => prev.filter((item) => item.id !== resultItem.id));
      setStudents((prev) => prev.map((item) => (item.id === resultItem.studentId ? item : item)));
      setDeleteResult(null);
      setSuccessMessage("Successfully deleted");
      setTimeout(() => setSuccessMessage(""), 1800);
    } catch (error) {
      alert(error.message || "Delete failed.");
      return;
    }
    await loadData();
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{SHARED_CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <AnimatePresence>
        {sidebarOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }} />}
      </AnimatePresence>

      <div className="main-content" style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 28px", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4 }}>
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
              <span style={{ display: "block", width: 16, height: 2, background: "var(--gold)" }} />
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
            </button>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Manage Results</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--navy)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.95rem", color: "var(--gold)" }}>👨🏻‍💻</div>
            <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--navy)" }}>{adminUsername}</span>
          </div>
        </div>

        <main className="main-pad" style={{ flex: 1, padding: "26px 28px" }}>
          <div style={{ marginBottom: 22 }}>
            <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>Results</p>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Manage Results</h2>
          </div>

          <div className="result-top" style={{ display: "flex", gap: 18, justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div style={{ position: "relative", width: "100%", maxWidth: 420 }}>
              <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}>Search</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, student ID, semester..." style={{ width: "100%", padding: "11px 14px 11px 70px", border: "1.5px solid #e0dbd0", borderRadius: 3, fontSize: "0.88rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }} />
            </div>
            <button className="btn-primary" onClick={() => setShowAddForm(true)} style={{ whiteSpace: "nowrap" }}>Add Result</button>
          </div>

          <p style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 12 }}>Browse by Department</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
            {departments.map((item) => (
              <button
                key={item.code}
                className="dept-chip"
                style={{
                  borderColor: selectedDept === item.code ? DEPT_COLORS[item.code] || "#888" : "#e0dbd0",
                  color: selectedDept === item.code ? DEPT_COLORS[item.code] || "var(--muted)" : "var(--muted)",
                  background: selectedDept === item.code ? `${DEPT_COLORS[item.code] || "#888"}10` : "#fff",
                }}
                onClick={() => setSelectedDept(item.code)}
              >
                {item.code}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 6, padding: "48px", textAlign: "center" }}>
              <p style={{ fontSize: "0.88rem", color: "var(--muted)" }}>Loading students...</p>
            </div>
          ) : !selectedDept ? (
            <div style={{ background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 6, padding: "48px", textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.4 }}>Results</div>
              <p style={{ fontSize: "0.88rem", color: "var(--muted)", fontWeight: 300 }}>Select a department to browse students.</p>
            </div>
          ) : visibleStudents.length === 0 ? (
            <div style={{ background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 6, padding: "48px", textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.4 }}>Results</div>
              <p style={{ fontSize: "0.88rem", color: "var(--muted)", fontWeight: 300 }}>No students found for {selectedDept}.</p>
            </div>
          ) : (
            <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
                  <thead>
                    <tr style={{ background: "var(--navy)" }}>
                      {["#", "Name", "Student ID", "Department", "Running Semester", "Actions"].map((heading) => (
                        <th key={heading} style={{ padding: "12px 14px", textAlign: "left", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.7)", whiteSpace: "nowrap" }}>{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleStudents.map((item, index) => (
                      <motion.tr key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.02 }} style={{ borderTop: "1px solid #f0ede8" }} onMouseOver={(event) => (event.currentTarget.style.background = "#fdfcfa")} onMouseOut={(event) => (event.currentTarget.style.background = "transparent")}>
                        <td style={{ padding: "12px 14px", color: "var(--muted)", fontSize: "0.78rem" }}>{index + 1}</td>
                        <td style={{ padding: "12px 14px", fontWeight: 600, color: "var(--navy)", whiteSpace: "nowrap" }}>{item.name}</td>
                        <td style={{ padding: "12px 14px", color: "var(--gold)", fontWeight: 700, fontFamily: "monospace", fontSize: "0.82rem", whiteSpace: "nowrap" }}>{item.id}</td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <span style={{ padding: "2px 8px", borderRadius: 100, fontSize: "0.7rem", fontWeight: 700, background: `${DEPT_COLORS[item.dept] || "#888"}15`, color: DEPT_COLORS[item.dept] || "#888" }}>{item.dept}</span>
                        </td>
                        <td style={{ padding: "12px 14px", color: "var(--muted)", whiteSpace: "nowrap" }}>{item.semester}</td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          <button className="btn-sm" onClick={() => setViewStudent(item)} style={{ background: "rgba(59,130,246,0.08)", color: "#2563eb", borderColor: "rgba(59,130,246,0.25)" }}>View All Result</button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      <AnimatePresence>
        {showAddForm && <ResultFormModal students={students} departments={departments} semesters={semesters} onClose={() => setShowAddForm(false)} onSaved={handleSaved} />}
      </AnimatePresence>
      <AnimatePresence>
        {editResult && <ResultFormModal students={students} departments={departments} semesters={semesters} initialData={editResult} onClose={() => setEditResult(null)} onSaved={handleSaved} />}
      </AnimatePresence>
      <AnimatePresence>
        {viewStudent && (
          <StudentResultsModal
            student={viewStudent}
            results={studentResults}
            onClose={() => setViewStudent(null)}
            onEdit={(item) => {
              setViewStudent(null);
              setEditResult(item);
            }}
            onDelete={setDeleteResult}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {deleteResult && (
          <DeleteConfirmModal
            onCancel={() => setDeleteResult(null)}
            onConfirm={() => handleDelete(deleteResult)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{successMessage && <SuccessToast message={successMessage} variant={successMessage.includes("Successfully.") ? "download" : "delete"} />}</AnimatePresence>
    </div>
  );
}
