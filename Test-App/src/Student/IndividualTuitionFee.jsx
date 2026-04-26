import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import StudentNav, { STUDENT_NAV_CSS } from "./StudentNav";
import { studentApi } from "../lib/api";
import { buildStudentFeeRecord, mapStudent } from "../lib/mappers";
import { getStudentSessionCache } from "../lib/session";

const DEPT_COLORS = { CSE: "#3b82f6", EEE: "#f59e0b", ME: "#8b5cf6", Civil: "#10b981", Chemical: "#ef4444", Textile: "#06b6d4" };
const ONE_TIME_FEE_LABELS = [
  { key: "admissionFee", paidKey: "admissionPaid", label: "Admission Fee", icon: "🎓" },
  { key: "libraryFee", paidKey: "libraryPaid", label: "Library Fee", icon: "📚" },
  { key: "labFee", paidKey: "labPaid", label: "Lab Fee", icon: "🔬" },
  { key: "idCardFee", paidKey: "idCardPaid", label: "ID Card Fee", icon: "🪪" },
];
const SEM_FEE_LABELS = [
  { key: "semFee", paidKey: "semPaid", label: "Semester Fee" },
  { key: "midFee", paidKey: "midPaid", label: "Mid Term Exam Fee" },
  { key: "finalFee", paidKey: "finalPaid", label: "Semester Final Exam Fee" },
  { key: "markSheetFee", paidKey: "markSheetPaid", label: "Mark Sheet Fee" },
];
const SEMESTER_STATUS_META = {
  paid: { dot: "#10b981", bg: "rgba(16,185,129,0.1)", color: "#059669", label: "Paid" },
  partial: { dot: "#f59e0b", bg: "rgba(245,158,11,0.12)", color: "#b45309", label: "Partially Paid" },
  unpaid: { dot: "#ef4444", bg: "rgba(239,68,68,0.1)", color: "#dc2626", label: "Unpaid" },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400&family=Outfit:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  :root{--navy:#0a1628;--gold:#c9a84c;--muted:#7a7a8a;--sidebar-w:230px;}
  ${STUDENT_NAV_CSS}
  .sem-row{display:flex;align-items:center;justify-content:space-between;padding:13px 18px;cursor:pointer;border-radius:6px;border:1.5px solid #e8e4dc;background:#fff;transition:all .25s;margin-bottom:9px;flex-wrap:wrap;gap:8px}
  .sem-row.open{border-color:var(--gold);border-bottom-left-radius:0;border-bottom-right-radius:0;margin-bottom:0}
  .sem-detail{background:#fdfcfa;border:1.5px solid var(--gold);border-top:none;border-radius:0 0 6px 6px;padding:16px 18px;margin-bottom:9px}
  .pay-btn{width:100%;margin-top:14px;padding:11px;background:linear-gradient(135deg,#0a1628,#1a2d4d);color:#fff;border:none;border-radius:4px;font-family:'Outfit',sans-serif;font-weight:700;font-size:.8rem;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}
  @media(max-width:900px){.s-sidebar{transform:translateX(-100%)!important}.s-sidebar.open{transform:translateX(0)!important}.s-main{margin-left:0!important}.s-topbar-btn{display:flex!important}}
  @media(max-width:640px){.s-main-pad{padding:14px!important}.stat-grid{grid-template-columns:1fr 1fr!important}.ot-grid{grid-template-columns:1fr!important}}
`;

function Sidebar({ sidebarOpen, setSidebarOpen, student, semesters }) {
  return (
    <StudentNav
      active="fees"
      sidebarOpen={sidebarOpen}
      setSidebarOpen={setSidebarOpen}
      student={student}
      deptColors={DEPT_COLORS}
      feeSemesters={semesters}
    />
  );
}

export default function IndividualTuitionFee() {
  const cachedStudent = getStudentSessionCache()?.student;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(cachedStudent ? mapStudent(cachedStudent) : null);
  const [feeRecord, setFeeRecord] = useState({ oneTime: {}, semesters: {} });
  const [loadError, setLoadError] = useState("");
  const [openSem, setOpenSem] = useState(null);
  const [selectedOneTimeFees, setSelectedOneTimeFees] = useState([]);
  const [selectedFees, setSelectedFees] = useState({});
  const [modal, setModal] = useState(null);
  const [message, setMessage] = useState("");

  const loadFees = () => {
    setLoadError("");
    studentApi
      .fees()
      .then((data) => {
        const mappedStudent = mapStudent(data.student);
        setStudent(mappedStudent);
        setFeeRecord(
          buildStudentFeeRecord(
            mappedStudent,
            data.one_time_fees || [],
            data.semester_fees || [],
            data.fee_notes || []
          )
        );
        setLoadError("");
      })
      .catch((error) => {
        setFeeRecord({ oneTime: {}, semesters: {} });
        setLoadError(error.message || "Payment data load failed.");
      });
  };

  useEffect(() => {
    loadFees();
  }, []);

  const ot = feeRecord.oneTime || {};
  const semesters = feeRecord.semesters || {};
  const semesterKeys = Object.keys(semesters);
  const dc = DEPT_COLORS[student?.dept] || "#3b82f6";

  const otTotal = useMemo(
    () => ONE_TIME_FEE_LABELS.reduce((sum, { key }) => sum + (parseFloat(ot[key]) || 0), 0),
    [ot]
  );
  const otUnpaidCount = ONE_TIME_FEE_LABELS.filter(({ paidKey }) => !ot[paidKey] && (parseFloat(ot[paidKey?.replace("Paid", "Fee")] || 0) >= 0)).length;
  const selectedOneTimeTotal = selectedOneTimeFees.reduce((sum, key) => sum + (parseFloat(ot[key]) || 0), 0);
  const paidSemesterCount = semesterKeys.filter((key) => semesters[key]?.paid).length;

  const toggleOneTimeFeeSelection = (feeKey) => {
    setSelectedOneTimeFees((prev) => (prev.includes(feeKey) ? prev.filter((key) => key !== feeKey) : [...prev, feeKey]));
  };

  const toggleSemesterFeeSelection = (semester, feeKey) => {
    setSelectedFees((prev) => {
      const current = prev[semester] || [];
      return {
        ...prev,
        [semester]: current.includes(feeKey) ? current.filter((item) => item !== feeKey) : [...current, feeKey],
      };
    });
  };

  const getSelectedSemesterTotal = (semester, semData) => {
    const activeKeys = selectedFees[semester] || [];
    return activeKeys.reduce((sum, key) => sum + (parseFloat(semData[key]) || 0), 0);
  };

  const refreshFees = () => {
    loadFees();
  };

  const confirmOneTimePayment = async () => {
    if (!modal?.feeIds?.length) return;
    await studentApi.payOneTime(modal.feeIds);
    setMessage("Payment Successful");
    setSelectedOneTimeFees([]);
    setModal(null);
    refreshFees();
  };

  const confirmSemesterPayment = async () => {
    if (!modal?.feeIds?.length) return;
    await studentApi.paySemester(modal.feeIds);
    setMessage("Payment Successful");
    setSelectedFees((prev) => ({ ...prev, [modal.semester]: [] }));
    setModal(null);
    refreshFees();
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} student={student} semesters={semesters} />

      <AnimatePresence>
        {sidebarOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }} />}
      </AnimatePresence>

      <AnimatePresence>
        {modal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.65)", zIndex: 500, display: "grid", placeItems: "center", padding: 20 }} onClick={() => setModal(null)}>
            <motion.div initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 20 }} onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 420, background: "#fff", borderRadius: 8, border: "1px solid #ebe8e0", padding: "28px 26px" }}>
              <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.45rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic", marginBottom: 10 }}>Confirm Payment</h3>
              <p style={{ fontSize: "0.84rem", color: "var(--muted)", lineHeight: 1.7, marginBottom: 18 }}>
                You selected <strong>{modal.count}</strong> fee item(s) for a total of <strong>৳{modal.total.toLocaleString()}</strong>.
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={modal.type === "one-time" ? confirmOneTimePayment : confirmSemesterPayment} style={{ flex: 1, padding: "11px", background: "var(--navy)", color: "#fff", border: "none", borderRadius: 4, fontWeight: 700, cursor: "pointer" }}>Confirm</button>
                <button onClick={() => setModal(null)} style={{ padding: "11px 18px", background: "transparent", color: "var(--muted)", border: "1px solid #e0dbd0", borderRadius: 4, cursor: "pointer" }}>Cancel</button>
              </div>
            </motion.div>
          </motion.div>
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
            <span style={{ fontSize: "0.73rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Tuition Fees</span>
          </div>
        </div>

        <main className="s-main-pad" style={{ flex: 1, padding: "22px 24px", overflowY: "auto" }}>
          <div style={{ marginBottom: 24 }}>
            <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>Finance</p>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>My Tuition Fees</h2>
          </div>

          {message && (
            <div style={{ marginBottom: 16, padding: "12px 14px", background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", borderRadius: 4, color: "#059669", fontSize: "0.82rem", fontWeight: 600 }}>
              {message}
            </div>
          )}

          {loadError && (
            <div style={{ marginBottom: 16, padding: "12px 14px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 4, color: "#b91c1c", fontSize: "0.82rem", fontWeight: 600 }}>
              {loadError}
            </div>
          )}

          <div className="stat-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 22 }}>
            {[
              { label: "One-Time Total", value: `৳${otTotal.toLocaleString()}`, sub: "Paid at admission", icon: "🏛️", color: "#10b981" },
              { label: "Semesters Paid", value: `${paidSemesterCount} / ${semesterKeys.length || 0}`, sub: "Fee cleared", icon: "✅", color: "#3b82f6" },
              { label: "Pending Payment", value: `${semesterKeys.length - paidSemesterCount} Semester(s)`, sub: "Needs attention", icon: "⚠️", color: "#ef4444" },
            ].map((item) => (
              <div key={item.label} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "16px 18px", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: 0, left: 0, width: 3, height: "100%", background: item.color }} />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <p style={{ fontSize: "0.64rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>{item.label}</p>
                    <p style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--navy)", lineHeight: 1.1 }}>{item.value}</p>
                    <p style={{ fontSize: "0.7rem", color: "var(--muted)", marginTop: 4, fontWeight: 300 }}>{item.sub}</p>
                  </div>
                  <span style={{ fontSize: "1.3rem", opacity: 0.75 }}>{item.icon}</span>
                </div>
              </div>
            ))}
          </div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "20px 22px", marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
              <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)" }}>One Time Fees</p>
              <span style={{ padding: "3px 10px", background: otUnpaidCount === 0 ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)", color: otUnpaidCount === 0 ? "#059669" : "#dc2626", borderRadius: 100, fontSize: "0.7rem", fontWeight: 700 }}>
                {otUnpaidCount === 0 ? "✓ Paid" : `${otUnpaidCount} Unpaid`}
              </span>
            </div>

            <div className="ot-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {ONE_TIME_FEE_LABELS.map(({ label, key, paidKey, icon }) => {
                const isPaid = !!ot[paidKey];
                return (
                  <div key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 14px", background: "#f8f6f1", borderRadius: 5, border: "1px solid #ede9e0", gap: 12, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span>{icon}</span>
                      <span style={{ fontSize: "0.84rem", color: "var(--navy)", fontWeight: 600 }}>{label}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginLeft: "auto" }}>
                      {!isPaid && (
                        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.74rem", fontWeight: 600, color: "var(--navy)", cursor: "pointer" }}>
                          <input type="checkbox" checked={selectedOneTimeFees.includes(key)} onChange={() => toggleOneTimeFeeSelection(key)} style={{ width: 15, height: 15, accentColor: "#0a1628" }} />
                          Select
                        </label>
                      )}
                      <span style={{ padding: "2px 9px", borderRadius: 100, fontSize: "0.68rem", fontWeight: 700, background: isPaid ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)", color: isPaid ? "#059669" : "#dc2626" }}>
                        {isPaid ? "Paid" : "Unpaid"}
                      </span>
                      <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "var(--navy)" }}>৳{(ot[key] || 0).toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {otUnpaidCount > 0 && (
              <>
                <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(10,22,40,0.04)", border: "1px solid rgba(10,22,40,0.08)", borderRadius: 4, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted)" }}>Selected for payment</span>
                  <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--navy)" }}>
                    {selectedOneTimeFees.length ? `${selectedOneTimeFees.length} item(s) · ৳${selectedOneTimeTotal.toLocaleString()}` : "No fee selected"}
                  </span>
                </div>
                <button className="pay-btn" disabled={!selectedOneTimeFees.length} style={{ opacity: selectedOneTimeFees.length ? 1 : 0.45, cursor: selectedOneTimeFees.length ? "pointer" : "not-allowed" }} onClick={() => {
                  const feeIds = ONE_TIME_FEE_LABELS
                    .filter(({ key }) => selectedOneTimeFees.includes(key))
                    .map(({ key }) => {
                      const feeTypeMap = { admissionFee: "Admission Fee", libraryFee: "Library Fee", labFee: "Lab Fee", idCardFee: "ID Card Fee" };
                      return (feeRecord.rawOneTime || []).find((item) => item.feeType === feeTypeMap[key])?.id;
                    })
                    .filter(Boolean);
                  setModal({ type: "one-time", feeIds, total: selectedOneTimeTotal, count: selectedOneTimeFees.length });
                }}>
                  {selectedOneTimeFees.length ? `Pay Now — ৳${selectedOneTimeTotal.toLocaleString()}` : "Select fee items to pay"}
                </button>
              </>
            )}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, padding: "20px 22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
              <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)" }}>Semester Fees</p>
            </div>
            {semesterKeys.map((semester) => {
              const semData = semesters[semester];
              const total = SEM_FEE_LABELS.reduce((sum, item) => sum + (parseFloat(semData[item.key]) || 0), 0);
              const selectedTotal = getSelectedSemesterTotal(semester, semData);
              const semesterStatus = SEMESTER_STATUS_META[semData.status || (semData.paid ? "paid" : "unpaid")] || SEMESTER_STATUS_META.unpaid;
              return (
                <div key={semester}>
                  <div className={`sem-row ${openSem === semester ? "open" : ""}`} onClick={() => setOpenSem((prev) => (prev === semester ? null : semester))}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: semesterStatus.dot }} />
                      <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>{semester}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--navy)" }}>৳{total.toLocaleString()}</span>
                      <span style={{ padding: "2px 9px", borderRadius: 100, fontSize: "0.7rem", fontWeight: 700, background: semesterStatus.bg, color: semesterStatus.color }}>
                        {semesterStatus.label}
                      </span>
                    </div>
                  </div>

                  <AnimatePresence>
                    {openSem === semester && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: "hidden" }}>
                        <div className="sem-detail">
                          {SEM_FEE_LABELS.map(({ key, paidKey, label }, index) => (
                            <div key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: index < SEM_FEE_LABELS.length - 1 ? "1px solid #ede9e0" : "none", gap: 10, flexWrap: "wrap" }}>
                              <span style={{ fontSize: "0.84rem", color: "var(--muted)" }}>{label}</span>
                              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                {!semData[paidKey] && (
                                  <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.74rem", fontWeight: 600, color: "var(--navy)", cursor: "pointer" }}>
                                    <input type="checkbox" checked={(selectedFees[semester] || []).includes(key)} onChange={() => toggleSemesterFeeSelection(semester, key)} style={{ width: 15, height: 15, accentColor: "#0a1628" }} />
                                    Select
                                  </label>
                                )}
                                <span style={{ padding: "2px 9px", borderRadius: 100, fontSize: "0.68rem", fontWeight: 700, background: semData[paidKey] ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)", color: semData[paidKey] ? "#059669" : "#dc2626" }}>
                                  {semData[paidKey] ? "Paid" : "Unpaid"}
                                </span>
                                <span style={{ fontSize: "0.88rem", fontWeight: 700, color: "var(--navy)" }}>৳{(semData[key] || 0).toLocaleString()}</span>
                              </div>
                            </div>
                          ))}

                          {semData.status !== "paid" && (
                            <>
                              <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(10,22,40,0.04)", border: "1px solid rgba(10,22,40,0.08)", borderRadius: 4, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                                <span style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--muted)" }}>Selected for payment</span>
                                <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--navy)" }}>
                                  {(selectedFees[semester] || []).length ? `${(selectedFees[semester] || []).length} item(s) · ৳${selectedTotal.toLocaleString()}` : "No fee selected"}
                                </span>
                              </div>
                              <button className="pay-btn" disabled={!(selectedFees[semester] || []).length} style={{ opacity: (selectedFees[semester] || []).length ? 1 : 0.45, cursor: (selectedFees[semester] || []).length ? "pointer" : "not-allowed" }} onClick={() => {
                                const feeTypeMap = { semFee: "Semester Fee", midFee: "Mid Term Exam Fee", finalFee: "Semester Final Exam Fee", markSheetFee: "Mark Sheet Fee" };
                                const feeIds = (feeRecord.rawSemester || [])
                                  .filter((item) => item.semester === semester && (selectedFees[semester] || []).includes(Object.keys(feeTypeMap).find((key) => feeTypeMap[key] === item.feeType)))
                                  .map((item) => item.id);
                                setModal({ type: "semester", semester, feeIds, total: selectedTotal, count: (selectedFees[semester] || []).length });
                              }}>
                                {(selectedFees[semester] || []).length ? `Pay Now — ৳${selectedTotal.toLocaleString()}` : "Select fee items to pay"}
                              </button>
                            </>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
