import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi, homeApi } from "../lib/api";
import { readFileAsDataUrl } from "../lib/files";
import { mapDepartmentOptions, mapRoutine, mapSemesterOptions } from "../lib/mappers";
import { getAdminSessionCache } from "../lib/session";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import SuccessToast from "../components/SuccessToast";

const DEPT_COLORS = { CSE: "#3b82f6", EEE: "#f59e0b", ME: "#8b5cf6", Civil: "#10b981", Chemical: "#ef4444", Textile: "#06b6d4" };
const DEPT_EMOJIS = { ME: "⚙️", EEE: "💡", Civil: "🏗️", CSE: "💻", Chemical: "🔬", Textile: "🥻" };

const SHARED_CSS = `
  ${ADMIN_SHELL_CSS}
  .dept-card-left { border-radius:6px; cursor:pointer; padding:14px 12px; display:flex; align-items:center; gap:10px; transition:all 0.2s; border:1.5px solid transparent; margin-bottom:8px; }
  .dept-card-left:hover { background:rgba(255,255,255,0.9); border-color:var(--gold); }
  .dept-card-left.active { border-color:var(--gold); background:#fff; }
  .btn-primary { padding:12px 28px; background:var(--navy); color:#fff; border:2px solid var(--navy); border-radius:2px; font-family:'Outfit',sans-serif; font-weight:600; font-size:0.8rem; letter-spacing:0.14em; text-transform:uppercase; cursor:pointer; transition:all 0.25s; }
  .btn-primary:hover { background:var(--gold); border-color:var(--gold); color:var(--navy); }
  .modal-overlay { position:fixed; inset:0; background:rgba(10,22,40,0.6); z-index:500; display:flex; align-items:center; justify-content:center; padding:20px; backdrop-filter:blur(3px); }
  .modal-box { background:#fff; border-radius:6px; width:100%; max-width:580px; max-height:80vh; overflow-y:auto; box-shadow:0 20px 60px rgba(0,0,0,0.3); }
  @media(max-width:900px) { .routine-layout{flex-direction:column !important;} .routine-left{width:100% !important; max-width:100% !important;} }
  @media(max-width:640px) { .main-pad{padding:16px !important;} .dept-grid-left{grid-template-columns:repeat(2,1fr) !important;} }
`;

function Sidebar({ sidebarOpen, setSidebarOpen }) {
  return <AdminNav active="manage-routine" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function ViewRoutineModal({ routine, onClose }) {
  if (!routine) return null;
  const isPdf = (routine.fileType || "").toLowerCase().includes("pdf");

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div className="modal-box" initial={{ opacity: 0, scale: 0.95, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 16 }} onClick={(event) => event.stopPropagation()}>
        <div style={{ padding: "18px 22px", borderBottom: "1px solid #ebe8e0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
              <span style={{ padding: "2px 9px", background: `${DEPT_COLORS[routine.dept] || "#999"}15`, color: DEPT_COLORS[routine.dept] || "#999", borderRadius: 100, fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>{routine.dept}</span>
              <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>{routine.semester}</span>
              <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>Uploaded {routine.uploadedAt}</span>
            </div>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.35rem", fontWeight: 700, color: "var(--navy)", lineHeight: 1.3 }}>{routine.fileName}</h3>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.1rem", color: "var(--muted)", padding: "2px 6px", flexShrink: 0, lineHeight: 1 }}>x</button>
        </div>
        <div style={{ padding: "20px 22px" }}>
          <p style={{ fontSize: "0.64rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Routine Preview</p>
          {isPdf ? (
            <div style={{ border: "1px solid #ebe8e0", borderRadius: 3, overflow: "hidden" }}>
              <iframe src={routine.file} title="routine-preview" style={{ width: "100%", height: 420, border: "none", display: "block" }} />
            </div>
          ) : (
            <img src={routine.file} alt={routine.fileName} style={{ width: "100%", borderRadius: 3, border: "1px solid #ebe8e0", objectFit: "contain", maxHeight: 420 }} />
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
            {routine.file && (
              <a
                href={routine.file}
                download={routine.fileName || "routine-attachment"}
                style={{ padding: "9px 18px", background: "rgba(59,130,246,0.08)", color: "#2563eb", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "0.76rem", cursor: "pointer", letterSpacing: "0.08em", textTransform: "uppercase", textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              >
                Download
              </a>
            )}
            <button type="button" onClick={onClose} style={{ padding: "9px 18px", background: "var(--navy)", color: "#fff", border: "none", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "0.76rem", cursor: "pointer", letterSpacing: "0.08em", textTransform: "uppercase" }}>Close</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function ManageRoutine() {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [selectedDept, setSelectedDept] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({ dept: "", semester: "", uploadDate: new Date().toISOString().slice(0, 10), file: "", fileName: "", fileType: "" });
  const [routines, setRoutines] = useState([]);
  const [viewRoutine, setViewRoutine] = useState(null);
  const [deleteRoutineId, setDeleteRoutineId] = useState(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [departmentItems, semesterItems, routineItems] = await Promise.all([
        homeApi.getDepartments(),
        homeApi.getSemesters(),
        adminApi.getRoutines(),
      ]);
      const mappedDepartments = mapDepartmentOptions(departmentItems);
      setDepartments(mappedDepartments);
      setSemesters(mapSemesterOptions(semesterItems));
      setRoutines(routineItems.map(mapRoutine));
      if (!selectedDept && mappedDepartments[0]) setSelectedDept(mappedDepartments[0].code);
    } finally {
      setLoading(false);
    }
  }

  const currentRoutines = useMemo(
    () => routines.filter((item) => !selectedDept || item.dept === selectedDept),
    [routines, selectedDept]
  );

  const inp = { width: "100%", padding: "11px 14px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.88rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff", transition: "border-color 0.2s" };

  const handleFileChange = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setForm((prev) => ({
        ...prev,
        file: dataUrl,
        fileName: file.name,
        fileType: file.type || "application/octet-stream",
      }));
      setError("");
    } catch (fileError) {
      setError(fileError.message || "Failed to read file.");
    }
  };

  const addRoutine = async (event) => {
    event.preventDefault();
    if (!form.dept || !form.semester || !form.file) {
      setError("Department, semester, and file are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      const created = await adminApi.createRoutine({
        department: form.dept,
        semester: Number(form.semester),
        upload_date: form.uploadDate,
        attachment_url: form.file,
        attachment_name: form.fileName,
        attachment_type: form.fileType,
      });
      setRoutines((prev) => [mapRoutine(created), ...prev]);
      setSelectedDept(form.dept);
      setForm({ dept: "", semester: "", uploadDate: new Date().toISOString().slice(0, 10), file: "", fileName: "", fileType: "" });
      setShowAddForm(false);
      setSuccessMessage("Routine Added Successfully.");
      setTimeout(() => setSuccessMessage(""), 1800);
    } catch (saveError) {
      setError(saveError.message || "Routine save failed.");
    } finally {
      setSaving(false);
    }
  };

  const deleteRoutine = async (routineId) => {
    try {
      await adminApi.deleteRoutine(routineId);
      setRoutines((prev) => prev.filter((item) => item.id !== routineId));
      setDeleteRoutineId(null);
      setSuccessMessage("Successfully deleted");
      setTimeout(() => setSuccessMessage(""), 1800);
    } catch (deleteError) {
      alert(deleteError.message || "Delete failed.");
    }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{SHARED_CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <AnimatePresence>
        {sidebarOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }} />}
      </AnimatePresence>

      <AnimatePresence>
        {viewRoutine && <ViewRoutineModal routine={viewRoutine} onClose={() => setViewRoutine(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {deleteRoutineId && (
          <DeleteConfirmModal
            onCancel={() => setDeleteRoutineId(null)}
            onConfirm={() => deleteRoutine(deleteRoutineId)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{successMessage && <SuccessToast message={successMessage} variant={successMessage.includes("Successfully.") ? "download" : "delete"} />}</AnimatePresence>

      <div className="main-content" style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 28px", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4 }}>
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
              <span style={{ display: "block", width: 16, height: 2, background: "var(--gold)" }} />
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
            </button>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Manage Routine</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--navy)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.95rem", color: "var(--gold)" }}>👨🏻‍💻</div>
            <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--navy)" }}>{adminUsername}</span>
          </div>
        </div>

        <main className="main-pad" style={{ flex: 1, padding: "26px 28px" }}>
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>Schedule</p>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Manage Routine</h2>
          </div>

          <div className="routine-layout" style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
            <div className="routine-left" style={{ width: 260, flexShrink: 0 }}>
              <button className="btn-primary" onClick={() => setShowAddForm((prev) => !prev)} style={{ width: "100%", marginBottom: 20, padding: "13px", justifyContent: "center", display: "flex", alignItems: "center", gap: 8 }}>
                {showAddForm ? "Close Form" : "✚ Add Routine"}
              </button>

              <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 10 }}>Departments</p>
              {departments.map((item) => (
                <div key={item.code} className={`dept-card-left ${selectedDept === item.code ? "active" : ""}`} style={{ background: selectedDept === item.code ? "#fff" : "rgba(255,255,255,0.6)", borderColor: selectedDept === item.code ? DEPT_COLORS[item.code] || "var(--gold)" : "transparent" }} onClick={() => setSelectedDept(item.code)}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: `${DEPT_COLORS[item.code] || "#999"}20`, border: `2px solid ${DEPT_COLORS[item.code] || "#999"}40`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem", flexShrink: 0 }}>{DEPT_EMOJIS[item.code] || "D"}</div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.88rem", color: selectedDept === item.code ? DEPT_COLORS[item.code] || "var(--navy)" : "var(--navy)" }}>{item.code}</div>
                    <div style={{ fontSize: "0.68rem", color: "var(--muted)", marginTop: 1 }}>{routines.filter((routine) => routine.dept === item.code).length} routines</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <AnimatePresence>
                {showAddForm && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ overflow: "hidden", marginBottom: 22 }}>
                    <form onSubmit={addRoutine} style={{ background: "#fff", border: "1px solid var(--gold)", borderRadius: 6, padding: "26px 28px" }}>
                      <p style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 20, paddingBottom: 10, borderBottom: "2px solid var(--gold)", display: "inline-block" }}>Upload Routine</p>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
                        <div>
                          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>Department</label>
                          <select required value={form.dept} onChange={(event) => setForm((prev) => ({ ...prev, dept: event.target.value }))} style={inp}>
                            <option value="">Select Department</option>
                            {departments.map((item) => <option key={item.code} value={item.code}>{item.code}</option>)}
                          </select>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>Semester</label>
                          <select required value={form.semester} onChange={(event) => setForm((prev) => ({ ...prev, semester: event.target.value }))} style={inp}>
                            <option value="">Select Semester</option>
                            {semesters.map((item) => <option key={item.semesterNo} value={item.semesterNo}>{item.title}</option>)}
                          </select>
                        </div>
                        <div style={{ gridColumn: "1 / -1", maxWidth: 240 }}>
                          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>Upload Date</label>
                          <input type="date" value={form.uploadDate} onChange={(event) => setForm((prev) => ({ ...prev, uploadDate: event.target.value }))} style={inp} />
                        </div>
                        <div style={{ gridColumn: "1 / -1" }}>
                          <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>Select File (PDF / JPG / PNG)</label>
                          <div style={{ border: "2px dashed #e0dbd0", borderRadius: 4, padding: "20px", textAlign: "center", cursor: "pointer", position: "relative", transition: "border-color 0.2s" }} onMouseOver={(event) => (event.currentTarget.style.borderColor = "var(--gold)")} onMouseOut={(event) => (event.currentTarget.style.borderColor = "#e0dbd0")}>
                            <input type="file" accept=".pdf,.jpg,.jpeg,.png" required onChange={async (event) => { await handleFileChange(event.target.files[0]); }} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }} />
                            {form.fileName ? (
                              <div>
                                <div style={{ fontSize: "1.5rem", marginBottom: 6 }}>File</div>
                                <p style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--gold)" }}>{form.fileName}</p>
                                <p style={{ fontSize: "0.72rem", color: "var(--muted)", marginTop: 2 }}>Click to change file</p>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontSize: "2rem", marginBottom: 8, opacity: 0.5 }}>File</div>
                                <p style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--muted)" }}>Click to browse or drag file here</p>
                                <p style={{ fontSize: "0.72rem", color: "var(--muted)", marginTop: 4 }}>PDF, JPG, PNG accepted</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      {error && <div style={{ marginTop: 14, padding: "10px 12px", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 3, background: "rgba(239,68,68,0.08)", color: "#b91c1c", fontSize: "0.76rem", lineHeight: 1.5 }}>{error}</div>}
                      <div style={{ display: "flex", gap: 12, marginTop: 18 }}>
                        <button type="submit" className="btn-primary" style={{ padding: "11px 26px" }} disabled={saving}>{saving ? "Saving..." : "Upload Routine"}</button>
                        <button type="button" onClick={() => setShowAddForm(false)} style={{ padding: "11px 20px", background: "transparent", color: "var(--muted)", border: "1.5px solid #e0dbd0", borderRadius: 2, fontFamily: "'Outfit',sans-serif", cursor: "pointer" }}>Cancel</button>
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>

              {selectedDept ? (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                    <span style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--navy)" }}>{selectedDept}</span>
                    <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>- {currentRoutines.length} routine{currentRoutines.length !== 1 ? "s" : ""}</span>
                  </div>

                  {loading ? (
                    <div style={{ background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 6, padding: "48px", textAlign: "center" }}>
                      <p style={{ fontSize: "0.88rem", color: "var(--muted)" }}>Loading routines...</p>
                    </div>
                  ) : currentRoutines.length === 0 ? (
                    <div style={{ background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 6, padding: "48px", textAlign: "center" }}>
                      <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.4 }}>Routine</div>
                      <p style={{ fontSize: "0.88rem", color: "var(--muted)", fontWeight: 300 }}>No routines uploaded yet for {selectedDept}</p>
                      <button className="btn-primary" onClick={() => setShowAddForm(true)} style={{ marginTop: 16, padding: "10px 22px", fontSize: "0.78rem" }}>✚ Add Routine</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {currentRoutines.map((item, index) => (
                        <motion.div key={item.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 6, background: `${DEPT_COLORS[item.dept] || "#888"}12`, border: `1.5px solid ${DEPT_COLORS[item.dept] || "#888"}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem" }}>
                              {(item.fileType || "").includes("pdf") ? "PDF" : "IMG"}
                            </div>
                            <div>
                              <p style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--navy)", marginBottom: 3 }}>{item.fileName}</p>
                              <div style={{ display: "flex", gap: 8, fontSize: "0.72rem", color: "var(--muted)", flexWrap: "wrap" }}>
                                <span style={{ padding: "2px 7px", background: `${DEPT_COLORS[item.dept] || "#888"}15`, color: DEPT_COLORS[item.dept] || "#888", borderRadius: 100, fontWeight: 700 }}>{item.dept}</span>
                                <span>{item.semester}</span>
                                <span>{item.uploadedAt}</span>
                              </div>
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: 8 }}>
                            <button onClick={() => setViewRoutine(item)} style={{ padding: "7px 14px", fontSize: "0.74rem", fontWeight: 600, background: "rgba(59,130,246,0.08)", color: "#2563eb", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 2, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>View</button>
                            <button onClick={() => setDeleteRoutineId(item.id)} style={{ padding: "7px 14px", fontSize: "0.74rem", fontWeight: 600, background: "rgba(239,68,68,0.08)", color: "#dc2626", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 2, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>Delete</button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </motion.div>
              ) : (
                <div style={{ background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 6, padding: "56px 32px", textAlign: "center" }}>
                  <div style={{ fontSize: "3rem", marginBottom: 14, opacity: 0.35 }}>Routine</div>
                  <p style={{ fontSize: "0.92rem", fontWeight: 500, color: "var(--navy)", marginBottom: 6 }}>Select a department</p>
                  <p style={{ fontSize: "0.82rem", color: "var(--muted)", fontWeight: 300 }}>Routines will appear here</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
