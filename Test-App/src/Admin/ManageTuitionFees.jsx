import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi, homeApi } from "../lib/api";
import {
  buildStudentFeeRecord,
  mapDepartmentOptions,
  mapOneTimeFee,
  mapSemesterFee,
  mapSemesterOptions,
  mapStudent,
} from "../lib/mappers";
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

const ONE_TIME_FIELDS = [
  { key: "admissionFee", paidKey: "admissionPaid", label: "Admission Fee", defaultAmount: 15000 },
  { key: "libraryFee", paidKey: "libraryPaid", label: "Library Fee", defaultAmount: 4000 },
  { key: "labFee", paidKey: "labPaid", label: "Lab Fee", defaultAmount: 6000 },
  { key: "idCardFee", paidKey: "idCardPaid", label: "ID Card Fee", defaultAmount: 500 },
];

const SEMESTER_FIELDS = [
  { key: "semFee", paidKey: "semPaid", label: "Semester Fee", defaultAmount: 25000 },
  { key: "midFee", paidKey: "midPaid", label: "Mid Term Exam Fee", defaultAmount: 700 },
  { key: "finalFee", paidKey: "finalPaid", label: "Semester Final Exam Fee", defaultAmount: 6000 },
  { key: "markSheetFee", paidKey: "markSheetPaid", label: "Mark Sheet Fee", defaultAmount: 500 },
];

const CSS = `
  ${ADMIN_SHELL_CSS}
  .btn-primary{padding:10px 24px;background:var(--navy);color:#fff;border:2px solid var(--navy);border-radius:2px;font-family:'Outfit',sans-serif;font-weight:600;font-size:0.78rem;letter-spacing:0.13em;text-transform:uppercase;cursor:pointer;transition:all 0.25s;}
  .btn-primary:hover{background:var(--gold);border-color:var(--gold);color:var(--navy);}
  .dept-chip{padding:10px 16px;border-radius:6px;cursor:pointer;font-size:0.81rem;font-weight:600;font-family:'Outfit',sans-serif;border:2px solid #e0dbd0;background:#fff;color:var(--muted);transition:all 0.2s;}
  .dept-chip:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(10,22,40,0.08);}
  .sem-chip{padding:7px 13px;border-radius:20px;cursor:pointer;font-size:0.77rem;font-weight:600;font-family:'Outfit',sans-serif;border:1.5px solid #e0dbd0;background:#fff;color:var(--muted);transition:all 0.2s;white-space:nowrap;}
  .sem-chip.active{background:var(--navy);color:#fff;border-color:var(--navy);}
  .status-toggle{display:flex;border-radius:4px;overflow:hidden;border:1.5px solid #e0dbd0;flex-shrink:0;}
  .status-btn{padding:6px 13px;font-size:0.68rem;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;border:none;font-family:'Outfit',sans-serif;transition:all 0.2s;background:#fff;color:var(--muted);}
  .status-btn.paid-active{background:#059669;color:#fff;}
  .status-btn.unpaid-active{background:#dc2626;color:#fff;}
  .fee-row{display:grid;grid-template-columns:1fr auto;gap:14px;align-items:center;padding:14px 16px;background:#fff;border-radius:6px;border:1px solid #ebe8e0;}
  .fee-input{width:100%;padding:9px 12px;border:1.5px solid #e0dbd0;border-radius:3px;font-size:0.87rem;font-family:'Outfit',sans-serif;color:var(--navy);outline:none;background:#f8f6f1;transition:all 0.2s;}
  .fee-input:focus{border-color:var(--gold);background:#fff;box-shadow:0 0 0 3px rgba(201,168,76,0.1);}
  .modal-section{background:#fff;border:1px solid #ebe8e0;border-radius:8px;padding:20px 22px;margin-bottom:16px;}
  .modal-steps{display:flex;gap:0;margin-bottom:20px;background:#f4f2ed;border-radius:6px;padding:3px;border:1px solid #ebe8e0;}
  .modal-step-btn{flex:1;padding:9px;border:none;border-radius:4px;cursor:pointer;font-family:'Outfit',sans-serif;font-weight:600;font-size:0.76rem;letter-spacing:0.04em;transition:all 0.2s;background:transparent;color:var(--muted);}
  .modal-step-btn.active{background:var(--navy);color:#fff;}
  .modal-step-btn.done{background:rgba(201,168,76,0.12);color:var(--gold);}
  @media(max-width:640px){
    .main-pad{padding:14px !important;}
    .fees-top{flex-direction:column !important;align-items:stretch !important;}
    .fee-row{grid-template-columns:1fr;gap:10px;}
    .student-head{flex-direction:column !important;align-items:flex-start !important;}
  }
`;

function Sidebar({ sidebarOpen, setSidebarOpen }) {
  return <AdminNav active="manage-fees" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function semesterTitleFromNo(value) {
  const number = Number(value);
  if (!number) return "";
  const suffix = { 1: "st", 2: "nd", 3: "rd" }[number] || "th";
  return `${number}${suffix} Semester`;
}

function formatCurrency(value) {
  return `Tk ${Number(value || 0).toLocaleString()}`;
}

function getDefaultOneTime() {
  return ONE_TIME_FIELDS.reduce(
    (acc, item) => ({ ...acc, [item.key]: item.defaultAmount, [item.paidKey]: false }),
    {}
  );
}

function getDefaultSemester() {
  return SEMESTER_FIELDS.reduce(
    (acc, item) => ({ ...acc, [item.key]: item.defaultAmount, [item.paidKey]: false }),
    {}
  );
}

function normalizeOneTimeData(record) {
  return { ...getDefaultOneTime(), ...(record?.oneTime || {}) };
}

function normalizeSemesterData(record, semesterTitle) {
  return { ...getDefaultSemester(), ...((record?.semesters || {})[semesterTitle] || {}) };
}

function PaidToggle({ paid, onChange }) {
  return (
    <div className="status-toggle">
      <button type="button" className={`status-btn ${!paid ? "unpaid-active" : ""}`} onClick={() => onChange(false)}>
        Unpaid
      </button>
      <button type="button" className={`status-btn ${paid ? "paid-active" : ""}`} onClick={() => onChange(true)}>
        Paid
      </button>
    </div>
  );
}

function FeeRow({ item, data, setData }) {
  return (
    <div className="fee-row">
      <div>
        <label
          style={{
            display: "block",
            fontSize: "0.69rem",
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--muted)",
            marginBottom: 6,
          }}
        >
          {item.label}
        </label>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: "0.88rem", color: "var(--muted)", fontWeight: 600 }}>Tk</span>
          <input
            type="number"
            min="0"
            placeholder="0.00"
            value={data[item.key]}
            onChange={(event) => setData((prev) => ({ ...prev, [item.key]: event.target.value }))}
            className="fee-input"
          />
        </div>
      </div>
      <PaidToggle paid={data[item.paidKey]} onChange={(value) => setData((prev) => ({ ...prev, [item.paidKey]: value }))} />
    </div>
  );
}

function NoteField({ note, setNote, placeholder }) {
  return (
    <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 8, padding: "18px 20px", marginBottom: 16 }}>
      <label
        style={{
          display: "block",
          fontSize: "0.68rem",
          fontWeight: 700,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          color: "var(--muted)",
          marginBottom: 6,
        }}
      >
        Note (Text)
      </label>
      <textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder={placeholder}
        rows={3}
        style={{
          width: "100%",
          padding: "10px 13px",
          border: "1.5px solid #e0dbd0",
          borderRadius: 3,
          fontSize: "0.86rem",
          fontFamily: "'Outfit',sans-serif",
          color: "var(--navy)",
          outline: "none",
          background: "#fff",
          resize: "vertical",
          lineHeight: 1.6,
        }}
      />
    </div>
  );
}

function getSemesterEntries(record, semesters) {
  const semesterMap = new Map();
  (record?.rawSemester || []).forEach((item) => {
    const semesterNo = Number(item.semesterNo);
    const title =
      item.semester ||
      semesters.find((semester) => Number(semester.semesterNo) === semesterNo)?.title ||
      semesterTitleFromNo(semesterNo);
    if (!semesterMap.has(semesterNo)) {
      semesterMap.set(semesterNo, { semesterNo, title });
    }
  });
  return Array.from(semesterMap.values()).sort((a, b) => a.semesterNo - b.semesterNo);
}

function PaymentModal({ students, semesters, recordsByStudentId, initialRecord, onClose, onSaved }) {
  const isEdit = Boolean(initialRecord);
  const [studentId, setStudentId] = useState(initialRecord?.studentId || "");
  const [matchedStudent, setMatchedStudent] = useState(
    initialRecord ? students.find((item) => item.id === initialRecord.studentId) || null : null
  );
  const [selectedSemesterNo, setSelectedSemesterNo] = useState(
    initialRecord?.semesterNo ? String(initialRecord.semesterNo) : ""
  );
  const [oneTime, setOneTime] = useState(normalizeOneTimeData(initialRecord));
  const [semesterData, setSemesterData] = useState(normalizeSemesterData(initialRecord, initialRecord?.semester || ""));
  const [oneTimeNote, setOneTimeNote] = useState("");
  const [semesterNote, setSemesterNote] = useState("");
  const [step, setStep] = useState(isEdit ? 2 : 1);
  const [lookupErr, setLookupErr] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedSemesterTitle = useMemo(
    () => semesters.find((item) => String(item.semesterNo) === String(selectedSemesterNo))?.title || "",
    [semesters, selectedSemesterNo]
  );

  useEffect(() => {
    if (!initialRecord) return;
    const oneTimeExisting = initialRecord.notes?.find((item) => item.feeCategory === "One Time");
    const semesterExisting = initialRecord.notes?.find(
      (item) => item.feeCategory === "Semester" && String(item.semester) === String(initialRecord.semesterNo)
    );
    setOneTimeNote(oneTimeExisting?.note || "");
    setSemesterNote(semesterExisting?.note || "");
  }, [initialRecord]);

  useEffect(() => {
    if (!matchedStudent) return;
    const liveRecord = recordsByStudentId[matchedStudent.id];
    if (!liveRecord) {
      setOneTime(getDefaultOneTime());
      setSemesterData(getDefaultSemester());
      setOneTimeNote("");
      setSemesterNote("");
      return;
    }

    setOneTime(normalizeOneTimeData(liveRecord));
    setOneTimeNote(liveRecord.notes?.find((item) => item.feeCategory === "One Time")?.note || "");

    if (selectedSemesterTitle) {
      setSemesterData(normalizeSemesterData(liveRecord, selectedSemesterTitle));
      setSemesterNote(
        liveRecord.notes?.find(
          (item) => item.feeCategory === "Semester" && String(item.semester) === String(selectedSemesterNo)
        )?.note || ""
      );
    }
  }, [matchedStudent, recordsByStudentId, selectedSemesterNo, selectedSemesterTitle]);

  const oneTimeTotal = ONE_TIME_FIELDS.reduce((total, item) => total + (Number(oneTime[item.key]) || 0), 0);
  const semesterTotal = SEMESTER_FIELDS.reduce(
    (total, item) => total + (Number(semesterData[item.key]) || 0),
    0
  );

  const stepLabels = isEdit
    ? ["One-Time Fees", "Semester Fees"]
    : ["Student Lookup", "One-Time Fees", "Semester Fees"];

  function lookupStudent() {
    const found = students.find((item) => item.id.toLowerCase() === studentId.trim().toLowerCase());
    if (!found) {
      setMatchedStudent(null);
      setLookupErr("Student not found. Please verify the ID.");
      return;
    }
    setMatchedStudent(found);
    setLookupErr("");
    if (!selectedSemesterNo && found.semesterNo) {
      setSelectedSemesterNo(String(found.semesterNo));
    }
  }

  async function saveFees() {
    if (!matchedStudent) {
      setFormError("Please look up a valid student first.");
      return;
    }
    if (!selectedSemesterNo) {
      setFormError("Please select a semester.");
      return;
    }

    try {
      setSaving(true);
      setFormError("");

      const liveRecord = recordsByStudentId[matchedStudent.id];
      const oneTimeMap = new Map((liveRecord?.rawOneTime || []).map((item) => [item.feeType, item]));
      const semesterMap = new Map(
        (liveRecord?.rawSemester || [])
          .filter((item) => String(item.semesterNo) === String(selectedSemesterNo))
          .map((item) => [item.feeType, item])
      );
      const notes = liveRecord?.notes || [];

      await Promise.all(
        ONE_TIME_FIELDS.map(async (item) => {
          const payload = {
            student_id: matchedStudent.id,
            department: matchedStudent.dept,
            session: matchedStudent.session,
            fee_type: item.label,
            amount: Number(oneTime[item.key] || 0),
            payment_status: oneTime[item.paidKey] ? "Paid" : "Unpaid",
          };
          const existing = oneTimeMap.get(item.label);
          return existing
            ? adminApi.updateOneTimeFee(existing.id, payload)
            : adminApi.createOneTimeFee(payload);
        })
      );

      await Promise.all(
        SEMESTER_FIELDS.map(async (item) => {
          const payload = {
            student_id: matchedStudent.id,
            department: matchedStudent.dept,
            semester: Number(selectedSemesterNo),
            fee_type: item.label,
            amount: Number(semesterData[item.key] || 0),
            payment_status: semesterData[item.paidKey] ? "Paid" : "Unpaid",
          };
          const existing = semesterMap.get(item.label);
          return existing
            ? adminApi.updateSemesterFee(existing.id, payload)
            : adminApi.createSemesterFee(payload);
        })
      );

      const oneTimeExisting = notes.find((item) => item.feeCategory === "One Time");
      if (oneTimeNote.trim()) {
        const payload = {
          student_id: matchedStudent.id,
          fee_category: "One Time",
          session: matchedStudent.session,
          semester: null,
          note: oneTimeNote.trim(),
        };
        if (oneTimeExisting) await adminApi.updateFeeNote(oneTimeExisting.id, payload);
        else await adminApi.createFeeNote(payload);
      } else if (oneTimeExisting) {
        await adminApi.deleteFeeNote(oneTimeExisting.id);
      }

      const semesterExisting = notes.find(
        (item) => item.feeCategory === "Semester" && String(item.semester) === String(selectedSemesterNo)
      );
      if (semesterNote.trim()) {
        const payload = {
          student_id: matchedStudent.id,
          fee_category: "Semester",
          session: "",
          semester: Number(selectedSemesterNo),
          note: semesterNote.trim(),
        };
        if (semesterExisting) await adminApi.updateFeeNote(semesterExisting.id, payload);
        else await adminApi.createFeeNote(payload);
      } else if (semesterExisting) {
        await adminApi.deleteFeeNote(semesterExisting.id);
      }

      await onSaved();
      onClose();
    } catch (error) {
      setFormError(error.message || "Payment data save failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,22,40,0.7)",
        zIndex: 600,
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        backdropFilter: "blur(6px)",
        padding: "24px 16px",
        overflowY: "auto",
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.93, y: 24 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.93, opacity: 0 }}
        onClick={(event) => event.stopPropagation()}
        style={{
          background: "#f4f2ed",
          borderRadius: 10,
          width: "100%",
          maxWidth: 700,
          border: "1px solid #e0dbd0",
          overflow: "hidden",
          boxShadow: "0 28px 70px rgba(10,22,40,0.3)",
        }}
      >
        <div style={{ background: "linear-gradient(135deg,#0a1628 0%,#122040 100%)", padding: "22px 26px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <p style={{ fontSize: "0.61rem", letterSpacing: "0.26em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>
                {isEdit ? "Update Record" : "New Record"} - Tuition Fees
              </p>
              <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.55rem", fontWeight: 700, color: "#fff", fontStyle: "italic" }}>
                {isEdit ? "Update Payment Data" : "Add Payment Data"}
              </h3>
              {matchedStudent && (
                <p style={{ fontSize: "0.74rem", color: "rgba(255,255,255,0.5)", marginTop: 5 }}>
                  {matchedStudent.name} - {matchedStudent.dept} - {matchedStudent.semester}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              style={{
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "#fff",
                width: 34,
                height: 34,
                borderRadius: "50%",
                cursor: "pointer",
                fontSize: "1rem",
              }}
            >
              x
            </button>
          </div>
        </div>

        <div style={{ padding: "22px 24px" }}>
          <div className="modal-steps">
            {stepLabels.map((label, index) => {
              const stepNo = isEdit ? index + 2 : index + 1;
              const isDone = step > stepNo;
              const isActive = step === stepNo;
              return (
                <button
                  key={label}
                  className={`modal-step-btn${isActive ? " active" : isDone ? " done" : ""}`}
                  onClick={() => {
                    if (stepNo <= step) setStep(stepNo);
                  }}
                >
                  {isDone ? "Done: " : ""}
                  {label}
                </button>
              );
            })}
          </div>

          {step === 1 && !isEdit && (
            <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
              <div className="modal-section">
                <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 16, paddingBottom: 10, borderBottom: "2px solid var(--gold)", display: "inline-block" }}>
                  Student Lookup
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>
                      Student ID
                    </label>
                    <input
                      placeholder="e.g. CIET2023001"
                      value={studentId}
                      onChange={(event) => {
                        setStudentId(event.target.value);
                        setLookupErr("");
                      }}
                      onKeyDown={(event) => event.key === "Enter" && lookupStudent()}
                      style={{
                        width: "100%",
                        padding: "10px 13px",
                        border: `1.5px solid ${lookupErr ? "#ef4444" : "#e0dbd0"}`,
                        borderRadius: 3,
                        fontSize: "0.86rem",
                        fontFamily: "'Outfit',sans-serif",
                        color: "var(--navy)",
                        outline: "none",
                        background: "#fff",
                      }}
                    />
                    {lookupErr && <p style={{ fontSize: "0.7rem", color: "#ef4444", marginTop: 5, fontWeight: 500 }}>{lookupErr}</p>}
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end" }}>
                    <button onClick={lookupStudent} className="btn-primary" style={{ padding: "10px 18px", whiteSpace: "nowrap" }}>
                      Lookup
                    </button>
                  </div>
                </div>
                {matchedStudent && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    style={{
                      marginTop: 16,
                      background: "rgba(16,185,129,0.05)",
                      border: "1px solid rgba(16,185,129,0.2)",
                      borderRadius: 6,
                      padding: "14px 16px",
                    }}
                  >
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                      {[
                        ["Full Name", matchedStudent.name],
                        ["Department", matchedStudent.dept],
                        ["Running Semester", matchedStudent.semester],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <p style={{ fontSize: "0.61rem", textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--muted)", fontWeight: 600, marginBottom: 3 }}>
                            {label}
                          </p>
                          <p style={{ fontWeight: 700, fontSize: "0.86rem", color: "var(--navy)" }}>{value}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button
                  onClick={() => matchedStudent && setStep(2)}
                  disabled={!matchedStudent}
                  className="btn-primary"
                  style={{ opacity: matchedStudent ? 1 : 0.4, cursor: matchedStudent ? "pointer" : "not-allowed" }}
                >
                  Next: One-Time Fees
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
              <div className="modal-section">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
                  <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)" }}>
                    One Time Fees
                  </p>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--navy)" }}>
                    Total: <span style={{ color: "var(--gold)" }}>{formatCurrency(oneTimeTotal)}</span>
                  </span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {ONE_TIME_FIELDS.map((item) => (
                    <FeeRow key={item.key} item={item} data={oneTime} setData={setOneTime} />
                  ))}
                </div>
              </div>
              <NoteField note={oneTimeNote} setNote={setOneTimeNote} placeholder="Write one-time fee note here..." />
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                {!isEdit && (
                  <button
                    onClick={() => setStep(1)}
                    style={{
                      padding: "10px 20px",
                      background: "transparent",
                      color: "var(--muted)",
                      border: "1.5px solid #e0dbd0",
                      borderRadius: 2,
                      fontFamily: "'Outfit',sans-serif",
                      cursor: "pointer",
                    }}
                  >
                    Back
                  </button>
                )}
                <button onClick={() => setStep(3)} className="btn-primary" style={{ marginLeft: "auto" }}>
                  Next: Semester Fees
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
              <div className="modal-section">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
                  <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)" }}>
                    Semester Fees
                  </p>
                  <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--navy)" }}>
                    Total: <span style={{ color: "var(--gold)" }}>{formatCurrency(semesterTotal)}</span>
                  </span>
                </div>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 6 }}>
                    Select Semester
                  </label>
                  <select
                    value={selectedSemesterNo}
                    onChange={(event) => setSelectedSemesterNo(event.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 13px",
                      border: "1.5px solid #e0dbd0",
                      borderRadius: 3,
                      fontSize: "0.86rem",
                      fontFamily: "'Outfit',sans-serif",
                      color: "var(--navy)",
                      outline: "none",
                      background: "#fff",
                    }}
                  >
                    <option value="">Select semester</option>
                    {semesters.map((item) => (
                      <option key={item.semesterNo} value={item.semesterNo}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {SEMESTER_FIELDS.map((item) => (
                    <FeeRow key={item.key} item={item} data={semesterData} setData={setSemesterData} />
                  ))}
                </div>
              </div>
              <NoteField note={semesterNote} setNote={setSemesterNote} placeholder="Write semester fee note here..." />
              {formError && (
                <div style={{ marginBottom: 16, padding: "10px 12px", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 3, background: "rgba(239,68,68,0.08)", color: "#b91c1c", fontSize: "0.76rem", lineHeight: 1.5 }}>
                  {formError}
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <button
                  onClick={() => setStep(2)}
                  style={{
                    padding: "10px 20px",
                    background: "transparent",
                    color: "var(--muted)",
                    border: "1.5px solid #e0dbd0",
                    borderRadius: 2,
                    fontFamily: "'Outfit',sans-serif",
                    cursor: "pointer",
                  }}
                >
                  Back
                </button>
                <button onClick={saveFees} className="btn-primary" disabled={saving}>
                  {saving ? "Saving..." : isEdit ? "Update Payment Data" : "Save Payment Data"}
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function ViewAllTuitionFeesModal({ student, semesters, onClose, onEdit, onDelete }) {
  const semesterEntries = useMemo(() => getSemesterEntries(student, semesters), [student, semesters]);
  const [selectedSemesterNo, setSelectedSemesterNo] = useState(
    semesterEntries[0] ? String(semesterEntries[0].semesterNo) : ""
  );

  useEffect(() => {
    if (!semesterEntries.length) {
      setSelectedSemesterNo("");
      return;
    }
    setSelectedSemesterNo((prev) =>
      semesterEntries.some((item) => String(item.semesterNo) === String(prev))
        ? prev
        : String(semesterEntries[0].semesterNo)
    );
  }, [semesterEntries]);

  if (!student) return null;

  const activeSemester =
    semesterEntries.find((item) => String(item.semesterNo) === String(selectedSemesterNo)) || null;
  const semData = activeSemester ? student.semesters[activeSemester.title] || {} : {};
  const oneTimeTotal = ONE_TIME_FIELDS.reduce(
    (total, item) => total + (Number(student.oneTime[item.key]) || 0),
    0
  );
  const semesterTotal = SEMESTER_FIELDS.reduce(
    (total, item) => total + (Number(semData[item.key]) || 0),
    0
  );
  const oneTimeNote = student.notes?.find((item) => item.feeCategory === "One Time")?.note || "";
  const semesterNote = activeSemester
    ? student.notes?.find(
        (item) => item.feeCategory === "Semester" && String(item.semester) === String(activeSemester.semesterNo)
      )?.note || ""
    : "";

  const hasOneTimeData = Boolean(student.rawOneTime?.length || oneTimeNote);
  const hasSemesterData = Boolean(activeSemester);
  const canDelete = hasSemesterData || hasOneTimeData;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,22,40,0.6)",
        zIndex: 600,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92 }}
        onClick={(event) => event.stopPropagation()}
        style={{ background: "#fff", borderRadius: 8, width: "100%", maxWidth: 760, maxHeight: "88vh", overflowY: "auto" }}
      >
        <div style={{ background: "var(--navy)", padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <p style={{ fontSize: "0.66rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 4 }}>
              Tuition Fee Details
            </p>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.45rem", fontWeight: 700, color: "#fff", fontStyle: "italic" }}>
              {student.name}
            </h3>
            <div className="student-head" style={{ display: "flex", gap: 8, marginTop: 6, flexWrap: "wrap" }}>
              <span style={{ padding: "2px 8px", background: `${DEPT_COLORS[student.dept] || "#888"}30`, color: "#e8c96d", borderRadius: 100, fontSize: "0.68rem", fontWeight: 700 }}>
                {student.dept}
              </span>
              <span style={{ fontSize: "0.71rem", color: "rgba(255,255,255,0.55)" }}>{student.studentId}</span>
              <span style={{ fontSize: "0.71rem", color: "rgba(255,255,255,0.55)" }}>
                Running Semester: {student.runningSem}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.1)",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "#fff",
              width: 34,
              height: 34,
              borderRadius: "50%",
              cursor: "pointer",
              fontSize: "1rem",
            }}
          >
            x
          </button>
        </div>

        <div style={{ padding: "20px 24px" }}>
          <div className="modal-section">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
              <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)" }}>
                One Time Fees
              </p>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--navy)" }}>
                Total: <span style={{ color: "var(--gold)" }}>{formatCurrency(oneTimeTotal)}</span>
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {ONE_TIME_FIELDS.map((item) => (
                <div
                  key={item.key}
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 13px", background: "#f8f6f1", borderRadius: 5 }}
                >
                  <span style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{item.label}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontWeight: 700, fontSize: "0.84rem", color: "var(--navy)" }}>
                      {formatCurrency(student.oneTime[item.key])}
                    </span>
                    <span
                      style={{
                        padding: "2px 9px",
                        borderRadius: 100,
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        background: student.oneTime[item.paidKey] ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.1)",
                        color: student.oneTime[item.paidKey] ? "#059669" : "#dc2626",
                      }}
                    >
                      {student.oneTime[item.paidKey] ? "Paid" : "Unpaid"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {oneTimeNote && (
              <div style={{ marginTop: 12, padding: "12px 14px", background: "rgba(10,22,40,0.04)", border: "1px solid rgba(10,22,40,0.08)", borderRadius: 4 }}>
                <p style={{ fontSize: "0.62rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700, marginBottom: 4 }}>
                  One Time Note
                </p>
                <p style={{ fontSize: "0.82rem", color: "var(--navy)", lineHeight: 1.6 }}>{oneTimeNote}</p>
              </div>
            )}
          </div>

          <div className="modal-section">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "2px solid var(--gold)" }}>
              <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--navy)" }}>
                Semester Fees
              </p>
              <span style={{ fontSize: "0.75rem", color: "var(--muted)" }}>{semesterEntries.length} semester record(s)</span>
            </div>

            {semesterEntries.length > 0 ? (
              <>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 14 }}>
                  {semesterEntries.map((item) => (
                    <button
                      key={item.semesterNo}
                      className={`sem-chip ${String(item.semesterNo) === String(selectedSemesterNo) ? "active" : ""}`}
                      onClick={() => setSelectedSemesterNo(String(item.semesterNo))}
                    >
                      {item.title}
                    </button>
                  ))}
                </div>

                {activeSemester && (
                  <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, paddingBottom: 10, borderBottom: "1px solid #ebe8e0" }}>
                      <p style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--navy)" }}>{activeSemester.title}</p>
                      <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "var(--navy)" }}>
                        Total: <span style={{ color: "var(--gold)" }}>{formatCurrency(semesterTotal)}</span>
                      </span>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                      {SEMESTER_FIELDS.map((item) => (
                        <div
                          key={item.key}
                          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 12px", background: "#f8f6f1", borderRadius: 4 }}
                        >
                          <span style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{item.label}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span style={{ fontWeight: 700, fontSize: "0.84rem", color: "var(--navy)" }}>
                              {formatCurrency(semData[item.key])}
                            </span>
                            <span
                              style={{
                                padding: "2px 9px",
                                borderRadius: 100,
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                background: semData[item.paidKey] ? "rgba(16,185,129,0.12)" : "rgba(239,68,68,0.1)",
                                color: semData[item.paidKey] ? "#059669" : "#dc2626",
                              }}
                            >
                              {semData[item.paidKey] ? "Paid" : "Unpaid"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    {semesterNote && (
                      <div style={{ marginTop: 12, padding: "12px 14px", background: "rgba(10,22,40,0.04)", border: "1px solid rgba(10,22,40,0.08)", borderRadius: 4 }}>
                        <p style={{ fontSize: "0.62rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", fontWeight: 700, marginBottom: 4 }}>
                          Semester Note
                        </p>
                        <p style={{ fontSize: "0.82rem", color: "var(--navy)", lineHeight: 1.6 }}>{semesterNote}</p>
                      </div>
                    )}
                  </>
                )}
              </>
            ) : (
              <div style={{ padding: "18px 0", color: "var(--muted)", fontSize: "0.83rem", fontStyle: "italic" }}>
                No semester fee data added for this student yet.
              </div>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
            <button
              onClick={() =>
                onEdit({
                  ...student,
                  semesterNo: activeSemester?.semesterNo || student.runningSemNo || "",
                  semester: activeSemester?.title || student.runningSem || "",
                })
              }
              style={{
                padding: "10px 18px",
                fontSize: "0.78rem",
                fontWeight: 600,
                background: "rgba(201,168,76,0.1)",
                color: "var(--gold)",
                border: "1px solid rgba(201,168,76,0.3)",
                borderRadius: 3,
                cursor: "pointer",
                fontFamily: "'Outfit',sans-serif",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Update
            </button>
            <button
              onClick={() => onDelete(student, activeSemester?.semesterNo || null)}
              disabled={!canDelete}
              style={{
                padding: "10px 18px",
                fontSize: "0.78rem",
                fontWeight: 600,
                background: "rgba(239,68,68,0.08)",
                color: "#dc2626",
                border: "1px solid rgba(239,68,68,0.2)",
                borderRadius: 3,
                cursor: canDelete ? "pointer" : "not-allowed",
                opacity: canDelete ? 1 : 0.45,
                fontFamily: "'Outfit',sans-serif",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Delete
            </button>
            <button
              onClick={onClose}
              style={{
                padding: "10px 18px",
                background: "var(--navy)",
                color: "#fff",
                border: "none",
                borderRadius: 3,
                fontFamily: "'Outfit',sans-serif",
                fontWeight: 600,
                fontSize: "0.8rem",
                cursor: "pointer",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function ManageTuitionFees() {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewStudent, setViewStudent] = useState(null);
  const [editRecord, setEditRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [oneTimeFees, setOneTimeFees] = useState([]);
  const [semesterFees, setSemesterFees] = useState([]);
  const [feeNotes, setFeeNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [studentItems, departmentItems, semesterItems, oneTimeItems, semesterItemsApi, noteItems] =
        await Promise.all([
          adminApi.getStudents(),
          homeApi.getDepartments(),
          homeApi.getSemesters(),
          adminApi.getOneTimeFees(),
          adminApi.getSemesterFees(),
          adminApi.getFeeNotes(),
        ]);

      setStudents(studentItems.map(mapStudent));
      setDepartments(mapDepartmentOptions(departmentItems));
      setSemesters(mapSemesterOptions(semesterItems));
      setOneTimeFees(oneTimeItems.map(mapOneTimeFee));
      setSemesterFees(semesterItemsApi.map(mapSemesterFee));
      setFeeNotes(noteItems);
    } finally {
      setLoading(false);
    }
  }

  const recordsByStudentId = useMemo(() => {
    const output = {};
    students.forEach((student) => {
      output[student.id] = buildStudentFeeRecord(
        student,
        oneTimeFees.filter((item) => item.studentId === student.id),
        semesterFees.filter((item) => item.studentId === student.id),
        feeNotes.filter((item) => item.student_id === student.id)
      );
    });
    return output;
  }, [students, oneTimeFees, semesterFees, feeNotes]);

  const visibleRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    return Object.values(recordsByStudentId)
      .filter((item) => (selectedDept ? item.dept === selectedDept : false))
      .filter((item) => {
        if (!query) return true;
        return [item.name, item.studentId, item.dept, item.runningSem]
          .some((value) => (value || "").toLowerCase().includes(query));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [recordsByStudentId, selectedDept, search]);

  async function deleteRecord(record, semesterNo) {
    const hasSemesterTarget = semesterNo !== null && semesterNo !== undefined && semesterNo !== "";

    try {
      const requests = hasSemesterTarget
        ? [
            ...(record.rawSemester || [])
              .filter((item) => String(item.semesterNo) === String(semesterNo))
              .map((item) => adminApi.deleteSemesterFee(item.id)),
            ...(record.notes || [])
              .filter((item) => item.feeCategory === "Semester" && String(item.semester) === String(semesterNo))
              .map((item) => adminApi.deleteFeeNote(item.id)),
          ]
        : [
            ...(record.rawOneTime || []).map((item) => adminApi.deleteOneTimeFee(item.id)),
            ...(record.notes || [])
              .filter((item) => item.feeCategory === "One Time")
              .map((item) => adminApi.deleteFeeNote(item.id)),
          ];

      await Promise.all(requests);
      await loadData();
      setViewStudent(null);
      setDeleteTarget(null);
      setSuccessMessage("Successfully deleted");
      setTimeout(() => setSuccessMessage(""), 1800);
    } catch (error) {
      alert(error.message || "Delete failed.");
    }
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }}
          />
        )}
      </AnimatePresence>

      <div className="main-content" style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 28px", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4 }}>
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
              <span style={{ display: "block", width: 16, height: 2, background: "var(--gold)" }} />
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
            </button>
            <span style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>
              Manage Tuition Fees
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--navy)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.95rem", color: "var(--gold)" }}>
              👨🏻‍💻
            </div>
            <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--navy)" }}>{adminUsername}</span>
          </div>
        </div>

        <main className="main-pad" style={{ flex: 1, padding: "24px 26px" }}>
          <div style={{ marginBottom: 22 }}>
            <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 6 }}>
              Fees
            </p>
            <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>
              Manage Tuition Fees
            </h2>
          </div>

          <div className="fees-top" style={{ display: "flex", gap: 18, justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
            <div style={{ position: "relative", flex: 1, maxWidth: 420 }}>
              <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}>
                Search
              </span>
              <input
                placeholder="Search by name, student ID, semester..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                style={{ width: "100%", padding: "9px 12px 9px 60px", border: "1.5px solid #e0dbd0", borderRadius: 2, fontSize: "0.84rem", fontFamily: "'Outfit',sans-serif", color: "var(--navy)", outline: "none", background: "#fff" }}
              />
            </div>
            <button onClick={() => setShowAddModal(true)} className="btn-primary" style={{ whiteSpace: "nowrap" }}>
              + Add Payment Data
            </button>
          </div>

          <p style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 10 }}>
            Browse by Department
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 9, marginBottom: 18 }}>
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

          {!selectedDept ? (
            <div style={{ background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 6, padding: "48px", textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.4 }}>Fees</div>
              <p style={{ fontSize: "0.88rem", color: "var(--muted)", fontWeight: 300 }}>
                Select a department to manage tuition fee records.
              </p>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
                <span style={{ padding: "3px 10px", background: `${DEPT_COLORS[selectedDept] || "#888"}15`, color: DEPT_COLORS[selectedDept] || "#888", borderRadius: 100, fontSize: "0.76rem", fontWeight: 700 }}>
                  {selectedDept}
                </span>
                <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>{visibleRecords.length} student(s)</span>
              </div>

              <div style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, overflow: "hidden" }}>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                    <thead>
                      <tr style={{ background: "var(--navy)" }}>
                        {["#", "Name", "Student ID", "Department", "Running Semester", "Actions"].map((heading) => (
                          <th key={heading} style={{ padding: "11px 13px", textAlign: "left", fontSize: "0.66rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(255,255,255,0.7)", whiteSpace: "nowrap" }}>
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={6} style={{ padding: "36px", textAlign: "center", color: "var(--muted)" }}>
                            Loading payment records...
                          </td>
                        </tr>
                      ) : visibleRecords.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ padding: "36px", textAlign: "center", color: "var(--muted)" }}>
                            No students found in this department.
                          </td>
                        </tr>
                      ) : (
                        visibleRecords.map((item, index) => (
                          <motion.tr
                            key={item.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: index * 0.03 }}
                            style={{ borderTop: "1px solid #f0ede8" }}
                            onMouseOver={(event) => (event.currentTarget.style.background = "#fdfcfa")}
                            onMouseOut={(event) => (event.currentTarget.style.background = "transparent")}
                          >
                            <td style={{ padding: "11px 13px", color: "var(--muted)", fontSize: "0.76rem" }}>{index + 1}</td>
                            <td style={{ padding: "11px 13px", fontWeight: 600, color: "var(--navy)", whiteSpace: "nowrap" }}>{item.name}</td>
                            <td style={{ padding: "11px 13px", color: "var(--gold)", fontWeight: 700, fontFamily: "monospace", fontSize: "0.8rem", whiteSpace: "nowrap" }}>{item.studentId}</td>
                            <td style={{ padding: "11px 13px", whiteSpace: "nowrap" }}>
                              <span style={{ padding: "2px 7px", borderRadius: 100, fontSize: "0.69rem", fontWeight: 700, background: `${DEPT_COLORS[item.dept] || "#888"}15`, color: DEPT_COLORS[item.dept] || "#888" }}>
                                {item.dept}
                              </span>
                            </td>
                            <td style={{ padding: "11px 13px", color: "var(--muted)", fontSize: "0.79rem", whiteSpace: "nowrap" }}>{item.runningSem}</td>
                            <td style={{ padding: "11px 13px", whiteSpace: "nowrap" }}>
                              <button
                                onClick={() => setViewStudent(item)}
                                style={{ padding: "5px 10px", fontSize: "0.7rem", fontWeight: 600, background: "rgba(59,130,246,0.08)", color: "#2563eb", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 2, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}
                              >
                                View All Tuition Fees
                              </button>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </main>
      </div>

      <AnimatePresence>
        {showAddModal && (
          <PaymentModal
            students={students}
            semesters={semesters}
            recordsByStudentId={recordsByStudentId}
            onClose={() => setShowAddModal(false)}
            onSaved={loadData}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editRecord && (
          <PaymentModal
            students={students}
            semesters={semesters}
            recordsByStudentId={recordsByStudentId}
            initialRecord={editRecord}
            onClose={() => setEditRecord(null)}
            onSaved={loadData}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewStudent && (
          <ViewAllTuitionFeesModal
            student={viewStudent}
            semesters={semesters}
            onClose={() => setViewStudent(null)}
            onEdit={(record) => {
              setViewStudent(null);
              setEditRecord(record);
            }}
            onDelete={(record, semesterNo) => setDeleteTarget({ record, semesterNo })}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {deleteTarget && (
          <DeleteConfirmModal
            onCancel={() => setDeleteTarget(null)}
            onConfirm={() => deleteRecord(deleteTarget.record, deleteTarget.semesterNo)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{successMessage && <SuccessToast message={successMessage} />}</AnimatePresence>
    </div>
  );
}
