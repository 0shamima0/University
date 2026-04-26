import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi, homeApi } from "../lib/api";
import { mapDepartmentOptions, mapSemesterOptions, mapStudent } from "../lib/mappers";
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

const DEPT_EMOJIS = {
  ME: "⚙️",
  EEE: "💡",
  Civil: "🏗️",
  CSE: "💻",
  Chemical: "🔬",
  Textile: "🥻",
};

const SHARED_CSS = `
  ${ADMIN_SHELL_CSS}
  .dept-card { border-radius:6px; cursor:pointer; padding:20px 16px; text-align:center; transition:all 0.25s; border:2px solid transparent; }
  .dept-card:hover { transform:translateY(-3px); box-shadow:0 10px 28px rgba(10,22,40,0.12); }
  .dept-card.selected { border-color:var(--gold); }
  .sem-chip { padding:8px 16px; border-radius:20px; cursor:pointer; font-size:0.78rem; font-weight:600; font-family:'Outfit',sans-serif; border:1.5px solid #e0dbd0; background:#fff; color:var(--muted); transition:all 0.2s; white-space:nowrap; }
  .sem-chip:hover { border-color:var(--gold); color:var(--navy); }
  .sem-chip.active { background:var(--navy); color:#fff; border-color:var(--navy); }
  .btn-sm { padding:5px 12px; font-size:0.72rem; font-weight:600; border-radius:2px; cursor:pointer; font-family:'Outfit',sans-serif; border:1px solid; }
  @media(max-width:640px) { .dept-grid{grid-template-columns:repeat(2,1fr) !important;} .main-pad{padding:16px !important;} }
`;

function Sidebar({ sidebarOpen, setSidebarOpen }) {
  return <AdminNav active="manage-students" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function StudentEditModal({ student, departments, semesters, onClose, onSave }) {
  const [form, setForm] = useState({
    fullName: student.fullName || "",
    email: student.email || "",
    mobile: student.mobile || "",
    fatherName: student.fatherName || "",
    fatherMobile: student.fatherMobile || "",
    motherName: student.motherName || "",
    motherMobile: student.motherMobile || "",
    dob: student.dob || "",
    sscRoll: student.sscRoll || "",
    sscReg: student.sscReg || "",
    hscRoll: student.hscRoll || "",
    hscReg: student.hscReg || "",
    presentAddress: student.presentAddress || "",
    permanentAddress: student.permanentAddress || "",
    dept: student.dept || "",
    session: student.session || "",
    year: student.year || "",
    semester: `${student.semesterNo || ""}`,
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fieldStyle = { width: "100%", padding: "10px 13px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.88rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setErrors({});
      const updated = await adminApi.updateStudent(student.id, {
        full_name: form.fullName,
        email: form.email,
        mobile_no: form.mobile,
        father_name: form.fatherName,
        father_mobile_no: form.fatherMobile,
        mother_name: form.motherName,
        mother_mobile_no: form.motherMobile,
        date_of_birth: form.dob,
        ssc_roll: form.sscRoll,
        ssc_reg: form.sscReg,
        hsc_roll: form.hscRoll,
        hsc_reg: form.hscReg,
        present_address: form.presentAddress,
        permanent_address: form.permanentAddress,
        department: form.dept,
        session: form.session,
        year: form.year,
        semester: Number(form.semester),
      });
      onSave(mapStudent(updated));
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors);
      } else {
        setErrors({ form: error.message || "Update failed." });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.55)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", padding: 16 }} onClick={onClose}>
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92 }} onClick={(event) => event.stopPropagation()} style={{ background: "#fff", borderRadius: 6, width: "100%", maxWidth: 760, maxHeight: "88vh", overflowY: "auto", border: "1px solid #ebe8e0" }}>
        <div style={{ padding: "22px 26px", borderBottom: "1px solid #ebe8e0" }}>
          <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.5rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Update Student</h3>
          <p style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: 4 }}>ID: {student.id}</p>
        </div>
        <form onSubmit={handleSubmit} style={{ padding: "22px 26px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            {[
              ["Full Name", "fullName"],
              ["Email", "email"],
              ["Mobile", "mobile"],
              ["Father's Name", "fatherName"],
              ["Father's Mobile", "fatherMobile"],
              ["Mother's Name", "motherName"],
              ["Mother's Mobile", "motherMobile"],
              ["Date of Birth", "dob", "date"],
              ["SSC Roll", "sscRoll"],
              ["SSC Registration", "sscReg"],
              ["HSC Roll", "hscRoll"],
              ["HSC Registration", "hscReg"],
              ["Session", "session"],
              ["Year", "year"],
            ].map(([label, key, type]) => (
              <div key={key}>
                <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>{label}</label>
                <input type={type || "text"} value={form[key]} onChange={(event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))} style={fieldStyle} />
              </div>
            ))}

            <div>
              <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Department</label>
              <select value={form.dept} onChange={(event) => setForm((prev) => ({ ...prev, dept: event.target.value }))} style={fieldStyle}>
                {departments.map((item) => <option key={item.code} value={item.code}>{item.code}</option>)}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Semester</label>
              <select value={form.semester} onChange={(event) => setForm((prev) => ({ ...prev, semester: event.target.value }))} style={fieldStyle}>
                {semesters.map((item) => <option key={item.semesterNo} value={item.semesterNo}>{item.title}</option>)}
              </select>
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Present Address</label>
              <textarea value={form.presentAddress} onChange={(event) => setForm((prev) => ({ ...prev, presentAddress: event.target.value }))} rows={3} style={{ ...fieldStyle, resize: "vertical" }} />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Permanent Address</label>
              <textarea value={form.permanentAddress} onChange={(event) => setForm((prev) => ({ ...prev, permanentAddress: event.target.value }))} rows={3} style={{ ...fieldStyle, resize: "vertical" }} />
            </div>
          </div>

          {errors.form && <div style={{ marginTop: 14, padding: "10px 12px", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 3, background: "rgba(239,68,68,0.08)", color: "#b91c1c", fontSize: "0.76rem", lineHeight: 1.5 }}>{errors.form}</div>}

          <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
            <button type="submit" disabled={saving} style={{ flex: 1, padding: "11px", background: "var(--navy)", color: "#fff", border: "none", borderRadius: 2, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", cursor: "pointer" }}>
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button type="button" onClick={onClose} style={{ padding: "11px 18px", background: "transparent", color: "var(--muted)", border: "1.5px solid #e0dbd0", borderRadius: 2, fontFamily: "'Outfit',sans-serif", cursor: "pointer" }}>Cancel</button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

export default function ManageStudent() {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedSem, setSelectedSem] = useState("");
  const [viewStudent, setViewStudent] = useState(null);
  const [editStudent, setEditStudent] = useState(null);
  const [deleteStudentId, setDeleteStudentId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [studentItems, departmentItems, semesterItems] = await Promise.all([
        adminApi.getStudents(),
        homeApi.getDepartments(),
        homeApi.getSemesters(),
      ]);
      const mappedDepartments = mapDepartmentOptions(departmentItems);
      setStudents(studentItems.map(mapStudent));
      setDepartments(mappedDepartments);
      setSemesters(mapSemesterOptions(semesterItems));
      if (!selectedDept && mappedDepartments[0]) setSelectedDept(mappedDepartments[0].code);
    } finally {
      setLoading(false);
    }
  }

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((item) => {
      if (query) {
        return [item.name, item.studentId, item.email].some((value) => (value || "").toLowerCase().includes(query));
      }
      if (!selectedDept || !selectedSem) return false;
      return item.dept === selectedDept && String(item.semesterNo) === String(selectedSem);
    });
  }, [search, selectedDept, selectedSem, students]);

  const showStudentList = search.trim() || (selectedDept && selectedSem);

  const deleteStudent = async (studentId) => {
    try {
      await adminApi.deleteStudent(studentId);
      setStudents((prev) => prev.filter((item) => item.id !== studentId));
      setDeleteStudentId(null);
      setSuccessMessage("Successfully deleted");
      setTimeout(() => setSuccessMessage(""), 1800);
    } catch (error) {
      alert(error.message || "Delete failed.");
    }
  };

  const handleStudentSave = (updated) => {
    setStudents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setEditStudent(null);
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{SHARED_CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
      <AnimatePresence>
        {sidebarOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }} />}
      </AnimatePresence>
      <AnimatePresence>
        {deleteStudentId && (
          <DeleteConfirmModal
            onCancel={() => setDeleteStudentId(null)}
            onConfirm={() => deleteStudent(deleteStudentId)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{successMessage && <SuccessToast message={successMessage} />}</AnimatePresence>

      <div className="main-content" style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 28px", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4 }}>
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
              <span style={{ display: "block", width: 16, height: 2, background: "var(--gold)" }} />
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
            </button>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Manage Students</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--navy)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.95rem", color: "var(--gold)" }}>👨🏻‍💻</div>
            <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--navy)" }}>{adminUsername}</span>
          </div>
        </div>

        <main className="main-pad" style={{ flex: 1, padding: "26px 28px" }}>
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>Students</p>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Manage Students</h2>
          </div>

          <div style={{ position: "relative", maxWidth: 440, marginBottom: 28 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}>Search</span>
            <input placeholder="Search by name, student ID, or email..." value={search} onChange={(event) => { setSearch(event.target.value); if (event.target.value.trim()) { setSelectedDept(""); setSelectedSem(""); } }} style={{ width: "100%", padding: "11px 14px 11px 70px", border: "1.5px solid #e0dbd0", borderRadius: 3, fontSize: "0.88rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff", transition: "border-color 0.2s" }} onFocus={(event) => (event.target.style.borderColor = "var(--gold)")} onBlur={(event) => (event.target.style.borderColor = "#e0dbd0")} />
          </div>

          {!search && (
            <>
              <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 14 }}>Select Department</p>
              <div className="dept-grid" style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 14, marginBottom: 26 }}>
                {departments.map((item) => (
                  <motion.div key={item.code} className={`dept-card ${selectedDept === item.code ? "selected" : ""}`} style={{ background: selectedDept === item.code ? `${DEPT_COLORS[item.code] || "#999"}18` : "#fff", border: `2px solid ${selectedDept === item.code ? DEPT_COLORS[item.code] || "#999" : "#ebe8e0"}` }} onClick={() => { setSelectedDept(item.code); setSelectedSem(""); }} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", background: `${DEPT_COLORS[item.code] || "#999"}20`, border: `2px solid ${DEPT_COLORS[item.code] || "#999"}40`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px", fontSize: "1.1rem" }}>{DEPT_EMOJIS[item.code] || "D"}</div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", color: selectedDept === item.code ? DEPT_COLORS[item.code] || "var(--navy)" : "var(--navy)" }}>{item.code}</div>
                  </motion.div>
                ))}
              </div>

              {selectedDept && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 12 }}>{selectedDept} - Select Semester</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 24 }}>
                    {semesters.map((item) => (
                      <button key={item.semesterNo} className={`sem-chip ${selectedSem === String(item.semesterNo) ? "active" : ""}`} onClick={() => setSelectedSem(String(item.semesterNo))}>{item.title}</button>
                    ))}
                  </div>
                </motion.div>
              )}
            </>
          )}

          {showStudentList && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16, fontSize: "0.8rem", color: "var(--muted)" }}>
                {search ? (
                  <span>Search results for <strong style={{ color: "var(--navy)" }}>{search}</strong> - {filteredStudents.length} found</span>
                ) : (
                  <>
                    <span style={{ cursor: "pointer", color: "var(--gold)" }} onClick={() => { setSelectedDept(""); setSelectedSem(""); }}>Departments</span>
                    <span>&gt;</span>
                    <span style={{ cursor: "pointer", color: "var(--gold)" }} onClick={() => setSelectedSem("")}>{selectedDept}</span>
                    <span>&gt;</span>
                    <span style={{ color: "var(--navy)", fontWeight: 600 }}>{semesters.find((item) => String(item.semesterNo) === String(selectedSem))?.title || selectedSem}</span>
                    <span style={{ marginLeft: 8, padding: "2px 8px", background: `${DEPT_COLORS[selectedDept] || "#999"}15`, color: DEPT_COLORS[selectedDept] || "#999", borderRadius: 100, fontSize: "0.7rem", fontWeight: 700 }}>{filteredStudents.length} students</span>
                  </>
                )}
              </div>

              <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
                    <thead>
                      <tr style={{ background: "var(--navy)" }}>
                        {["#", "Name", "Student ID", "Department", "Semester", "Actions"].map((heading) => (
                          <th key={heading} style={{ padding: "12px 14px", textAlign: "left", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.7)", whiteSpace: "nowrap" }}>{heading}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "var(--muted)", fontSize: "0.88rem" }}>Loading students...</td></tr>
                      ) : filteredStudents.length === 0 ? (
                        <tr><td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "var(--muted)", fontSize: "0.88rem" }}>No students found.</td></tr>
                      ) : filteredStudents.map((item, index) => (
                        <motion.tr key={item.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.03 }} style={{ borderTop: "1px solid #f0ede8" }} onMouseOver={(event) => (event.currentTarget.style.background = "#fdfcfa")} onMouseOut={(event) => (event.currentTarget.style.background = "transparent")}>
                          <td style={{ padding: "12px 14px", color: "var(--muted)", fontSize: "0.78rem" }}>{index + 1}</td>
                          <td style={{ padding: "12px 14px", fontWeight: 600, color: "var(--navy)", whiteSpace: "nowrap" }}>{item.name}</td>
                          <td style={{ padding: "12px 14px", color: "var(--gold)", fontWeight: 700, whiteSpace: "nowrap", fontFamily: "monospace", fontSize: "0.82rem" }}>{item.id}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <span style={{ padding: "2px 8px", borderRadius: 100, fontSize: "0.7rem", fontWeight: 700, background: `${DEPT_COLORS[item.dept] || "#999"}15`, color: DEPT_COLORS[item.dept] || "#999" }}>{item.dept}</span>
                          </td>
                          <td style={{ padding: "12px 14px", color: "var(--muted)", whiteSpace: "nowrap", fontSize: "0.8rem" }}>{item.semester}</td>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <button className="btn-sm" onClick={() => setViewStudent(item)} style={{ marginRight: 6, background: "rgba(59,130,246,0.08)", color: "#2563eb", borderColor: "rgba(59,130,246,0.25)" }}>View</button>
                            <button className="btn-sm" onClick={() => setEditStudent(item)} style={{ marginRight: 6, background: "rgba(201,168,76,0.1)", color: "var(--gold)", borderColor: "rgba(201,168,76,0.3)" }}>Edit</button>
                            <button className="btn-sm" onClick={() => setDeleteStudentId(item.id)} style={{ background: "rgba(239,68,68,0.08)", color: "#dc2626", borderColor: "rgba(239,68,68,0.2)" }}>Delete</button>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {!showStudentList && !selectedDept && (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--muted)", fontSize: "0.88rem", fontWeight: 300 }}>Select a department to browse students</div>
          )}
        </main>
      </div>

      <AnimatePresence>
        {viewStudent && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.55)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", padding: 16 }} onClick={() => setViewStudent(null)}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92 }} onClick={(event) => event.stopPropagation()} style={{ background: "#fff", borderRadius: 6, width: "100%", maxWidth: 560, maxHeight: "88vh", overflowY: "auto", border: "1px solid #ebe8e0" }}>
              <div style={{ background: "var(--navy)", padding: "24px 28px", borderRadius: "6px 6px 0 0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <p style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>Student Profile</p>
                    <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.5rem", fontWeight: 700, color: "#fff", fontStyle: "italic" }}>{viewStudent.name}</h3>
                  </div>
                  <button onClick={() => setViewStudent(null)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", width: 32, height: 32, borderRadius: "50%", cursor: "pointer", fontSize: "1rem" }}>x</button>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  <span style={{ padding: "3px 10px", background: `${DEPT_COLORS[viewStudent.dept] || "#999"}30`, color: "#e8c96d", borderRadius: 100, fontSize: "0.72rem", fontWeight: 700 }}>{viewStudent.dept}</span>
                  <span style={{ padding: "3px 10px", background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)", borderRadius: 100, fontSize: "0.72rem" }}>{viewStudent.semester}</span>
                </div>
              </div>
              <div style={{ padding: "24px 28px" }}>
                {[
                  ["Student ID", viewStudent.id],
                  ["Full Name", viewStudent.fullName || viewStudent.name],
                  ["Department", viewStudent.dept],
                  ["Semester", viewStudent.semester],
                  ["Admission Date", viewStudent.admissionDate],
                  ["Email", viewStudent.email],
                  ["Mobile", viewStudent.mobile],
                  ["Date of Birth", viewStudent.dob],
                  ["Session", viewStudent.session],
                  ["Year", viewStudent.year ? `${viewStudent.year} Year` : ""],
                  ["Father's Name", viewStudent.fatherName],
                  ["Father's Mobile", viewStudent.fatherMobile],
                  ["Mother's Name", viewStudent.motherName],
                  ["Mother's Mobile", viewStudent.motherMobile],
                  ["SSC Roll", viewStudent.sscRoll],
                  ["SSC Registration", viewStudent.sscReg],
                  ["HSC Roll", viewStudent.hscRoll],
                  ["HSC Registration", viewStudent.hscReg],
                  ["Present Address", viewStudent.presentAddress],
                  ["Permanent Address", viewStudent.permanentAddress],
                ].map(([key, value]) => (
                  <div key={key} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid #f0ede8" }}>
                    <span style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)", minWidth: 140, flexShrink: 0 }}>{key}</span>
                    <span style={{ fontSize: "0.88rem", color: "var(--navy)", fontWeight: 500 }}>{value || "-"}</span>
                  </div>
                ))}
                <button onClick={() => setViewStudent(null)} style={{ marginTop: 20, width: "100%", padding: "11px", background: "var(--navy)", color: "#fff", border: "none", borderRadius: 2, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "0.8rem", cursor: "pointer" }}>Close</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editStudent && <StudentEditModal student={editStudent} departments={departments} semesters={semesters} onClose={() => setEditStudent(null)} onSave={handleStudentSave} />}
      </AnimatePresence>
    </div>
  );
}
