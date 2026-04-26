import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "./Header";
import Footer from "./Footer";
import { homeApi } from "../lib/api";
import { mapDepartmentOptions } from "../lib/mappers";

// ── Constants ──────────────────────────────────────────────────
const DEPARTMENTS = [];

const RELIGIONS   = ["Islam", "Hinduism", "Christianity", "Buddhism", "Other"];
const GRADES      = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F"];
const NATIONALITY = ["Bangladeshi", "Other"];

// ── Shared CSS ─────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400;1,700&family=Outfit:wght@300;400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --navy:       #0a1628;
    --navy-mid:   #122040;
    --gold:       #c9a84c;
    --gold-light: #e8c96d;
    --cream:      #f8f6f1;
    --white:      #ffffff;
    --muted:      #7a7a8a;
    --error:      #dc2626;
    --success:    #059669;
  }

  html { scroll-behavior: smooth; }

  body { font-family: 'Outfit', sans-serif; background: var(--cream); color: var(--navy); }

  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-thumb { background: rgba(201,168,76,0.35); border-radius: 3px; }

  /* â”€â”€ Nav link â”€â”€ */
  .nav-link {
    font-family: 'Outfit', sans-serif;
    font-weight: 500;
    font-size: 0.82rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--navy);
    text-decoration: none;
    position: relative;
    padding-bottom: 3px;
    transition: color 0.3s;
  }
  .nav-link::after {
    content: '';
    position: absolute;
    bottom: 0; left: 0;
    width: 0; height: 2px;
    background: var(--gold);
    transition: width 0.3s ease;
  }
  .nav-link:hover { color: var(--gold); }
  .nav-link:hover::after { width: 100%; }
  .nav-link.active { color: var(--gold); }
  .nav-link.active::after { width: 100%; }

  /* â”€â”€ Buttons â”€â”€ */
  .btn-gold {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: var(--gold);
    color: var(--navy);
    font-family: 'Outfit', sans-serif;
    font-weight: 700;
    font-size: 0.8rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    padding: 13px 32px;
    border: 2px solid var(--gold);
    cursor: pointer;
    text-decoration: none;
    transition: all 0.3s ease;
    border-radius: 2px;
  }
  .btn-gold:hover { background: transparent; color: var(--gold); }
  .btn-gold:disabled { opacity: 0.6; cursor: not-allowed; }

  .btn-outline-dark {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: transparent;
    color: var(--muted);
    font-family: 'Outfit', sans-serif;
    font-weight: 500;
    font-size: 0.8rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 13px 28px;
    border: 2px solid #e0dbd0;
    cursor: pointer;
    transition: all 0.3s ease;
    border-radius: 2px;
  }
  .btn-outline-dark:hover { border-color: var(--navy); color: var(--navy); }

  /* â”€â”€ Form inputs â”€â”€ */
  .field-wrap { display: flex; flex-direction: column; gap: 5px; }

  .field-label {
    font-size: 0.68rem;
    font-weight: 700;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    color: var(--muted);
    transition: color 0.2s;
  }
  .field-label.has-error { color: var(--error); }
  .field-label .req { color: var(--gold); margin-left: 2px; }

  .field-input {
    width: 100%;
    padding: 11px 14px;
    border: 1.5px solid #ddd8d0;
    border-radius: 2px;
    font-size: 0.88rem;
    font-family: 'Outfit', sans-serif;
    color: var(--navy);
    background: var(--white);
    outline: none;
    transition: border-color 0.25s, box-shadow 0.25s;
  }
  .field-input:focus {
    border-color: var(--gold);
    box-shadow: 0 0 0 3px rgba(201,168,76,0.1);
  }
  .field-input.error {
    border-color: var(--error);
    box-shadow: 0 0 0 3px rgba(220,38,38,0.08);
  }
  .field-input::placeholder { color: #bab5ae; }

  .field-error {
    font-size: 0.67rem;
    color: var(--error);
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  /* â”€â”€ Section card â”€â”€ */
  .form-section {
    background: var(--white);
    border: 1px solid #ebe8e0;
    border-radius: 6px;
    padding: 28px 32px;
    margin-bottom: 20px;
  }
  .section-header {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 24px;
    padding-bottom: 14px;
    border-bottom: 1px solid #f0ede8;
  }
  .section-icon {
    width: 38px; height: 38px;
    border-radius: 8px;
    background: rgba(201,168,76,0.1);
    border: 1.5px solid rgba(201,168,76,0.3);
    display: flex; align-items: center; justify-content: center;
    font-size: 1.1rem;
    flex-shrink: 0;
  }
  .section-title {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--navy);
    font-style: italic;
  }
  .section-num {
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--gold);
    display: block;
    margin-bottom: 2px;
  }

  /* â”€â”€ Grid â”€â”€ */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 18px; }
  .span-2 { grid-column: 1 / -1; }

  /* â”€â”€ Step indicator â”€â”€ */
  .step-bar {
    display: flex;
    align-items: center;
    gap: 0;
    margin-bottom: 32px;
  }
  .step-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    flex: 1;
    position: relative;
  }
  .step-item:not(:last-child)::after {
    content: '';
    position: absolute;
    top: 18px;
    left: calc(50% + 18px);
    width: calc(100% - 36px);
    height: 2px;
    background: #e0dbd0;
    z-index: 0;
  }
  .step-item.done:not(:last-child)::after  { background: var(--gold); }
  .step-item.active:not(:last-child)::after { background: linear-gradient(90deg, var(--gold), #e0dbd0); }
  .step-circle {
    width: 36px; height: 36px;
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 0.82rem;
    font-weight: 700;
    border: 2px solid #e0dbd0;
    background: var(--white);
    color: var(--muted);
    position: relative;
    z-index: 1;
    transition: all 0.3s;
  }
  .step-circle.done   { background: var(--gold);  border-color: var(--gold);  color: var(--navy); }
  .step-circle.active { background: var(--navy);  border-color: var(--navy);  color: #fff; }
  .step-label {
    font-size: 0.63rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--muted);
    text-align: center;
    white-space: nowrap;
  }
  .step-label.active { color: var(--navy); }
  .step-label.done   { color: var(--gold); }

  /* â”€â”€ Progress bar â”€â”€ */
  .progress-bar-wrap {
    height: 4px;
    background: #e8e4dc;
    border-radius: 2px;
    margin-bottom: 28px;
    overflow: hidden;
  }
  .progress-bar-fill {
    height: 100%;
    background: linear-gradient(90deg, var(--gold), var(--gold-light));
    border-radius: 2px;
    transition: width 0.5s ease;
  }

  /* â”€â”€ Success card â”€â”€ */
  .success-card {
    background: var(--white);
    border: 1px solid #ebe8e0;
    border-radius: 8px;
    padding: 48px 40px;
    text-align: center;
    max-width: 560px;
    margin: 0 auto;
  }

  /* â”€â”€ Mobile â”€â”€ */
  @media (max-width: 768px) {
    .header-nav { display: none !important; }
    .grid-2 { grid-template-columns: 1fr !important; }
    .grid-3 { grid-template-columns: 1fr !important; }
    .form-section { padding: 20px 18px !important; }
    .step-label { display: none; }
    .hero-title { font-size: 2rem !important; }
    .btn-row { flex-direction: column !important; }
    .btn-gold, .btn-outline-dark { width: 100% !important; justify-content: center; }
    .success-card { padding: 32px 20px !important; }
  }
  @media (max-width: 480px) {
    .hero-title { font-size: 1.7rem !important; }
    .step-circle { width: 28px; height: 28px; font-size: 0.72rem; }
    .step-item:not(:last-child)::after { top: 14px; left: calc(50% + 14px); width: calc(100% - 28px); }
  }
`;

// ── Reusable Field Component ───────────────────────────────────
function Field({ label, name, type = "text", placeholder = "", required = true,
                 opts, form, errors, onChange }) {
  const hasErr = !!errors[name];
  const val    = form[name];

  const baseClass = `field-input${hasErr ? " error" : ""}`;

  const handleChange = e => onChange(name, e.target.value);

  return (
    <div className="field-wrap">
      <label className={`field-label${hasErr ? " has-error" : ""}`}>
        {label}{required && <span className="req">*</span>}
      </label>

      {opts ? (
        <select className={baseClass} value={val} onChange={handleChange}>
          <option value="">Select {label}</option>
          {opts.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : type === "textarea" ? (
        <textarea className={baseClass} rows={3} placeholder={placeholder}
          value={val} onChange={handleChange}
          style={{ resize: "vertical", minHeight: 80 }}/>
      ) : (
        <input type={type} className={baseClass} placeholder={placeholder}
          value={val} onChange={handleChange}/>
      )}

      {hasErr && (
        <span className="field-error">⚠ {errors[name]}</span>
      )}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────
export default function ApplyNow() {
  // ── Form state ──
  const EMPTY = {
    // Personal
    name: "", fatherName: "", motherName: "",
    nationality: "", religion: "",
    email: "", mobile: "", fatherMobile: "", motherMobile: "",
    // Address
    presentAddress: "", permanentAddress: "",
    // Previous Education
    sscRoll: "", sscReg: "", sscResult: "",
    hscRoll: "", hscReg: "", hscResult: "",
    // Academic Preference
    subject: "",
  };

  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [step,    setStep]    = useState(1);   // 1, 2, 3
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    homeApi
      .getDepartments()
      .then((items) => setDepartments(mapDepartmentOptions(items)))
      .catch(() => setDepartments([]));
  }, []);

  const onChange = (key, val) => {
    setForm(prev => ({ ...prev, [key]: val }));
    setErrors(prev => ({ ...prev, [key]: "" }));
  };

  // ── Validation per step ──
  const validateStep = (s) => {
    const e = {};

    if (s === 1) {
      if (!form.name.trim())        e.name        = "Full name is required";
      if (!form.fatherName.trim())  e.fatherName  = "Father's name is required";
      if (!form.motherName.trim())  e.motherName  = "Mother's name is required";
      if (!form.nationality)        e.nationality = "Please select nationality";
      if (!form.religion)           e.religion    = "Please select religion";
      if (!form.email.includes("@")) e.email      = "Enter a valid email address";
      const applicantMobile = form.mobile.replace(/\D/g,"");
      const fatherMobile = form.fatherMobile.replace(/\D/g,"");
      const motherMobile = form.motherMobile.replace(/\D/g,"");
      if (applicantMobile.length < 10)
                                    e.mobile      = "Enter a valid mobile number";
      if (fatherMobile.length < 10)
                                    e.fatherMobile = "Enter a valid mobile number";
      if (motherMobile.length < 10)
                                    e.motherMobile = "Enter a valid mobile number";

      if (applicantMobile && fatherMobile && applicantMobile === fatherMobile) {
        e.mobile = "Applicant and father's mobile numbers cannot be the same";
        e.fatherMobile = "Father's and applicant mobile numbers cannot be the same";
      }
      if (applicantMobile && motherMobile && applicantMobile === motherMobile) {
        e.mobile = "Applicant and mother's mobile numbers cannot be the same";
        e.motherMobile = "Mother's and applicant mobile numbers cannot be the same";
      }
      if (fatherMobile && motherMobile && fatherMobile === motherMobile) {
        e.fatherMobile = "Father's and mother's mobile numbers cannot be the same";
        e.motherMobile = "Mother's and father's mobile numbers cannot be the same";
      }
    }

    if (s === 2) {
      if (!form.presentAddress.trim())   e.presentAddress   = "Present address is required";
      if (!form.permanentAddress.trim()) e.permanentAddress = "Permanent address is required";
    }

    if (s === 3) {
      if (!form.sscRoll.trim())   e.sscRoll   = "SSC Roll is required";
      if (!form.sscReg.trim())    e.sscReg    = "SSC Registration is required";
      if (!form.sscResult)        e.sscResult = "Please select SSC result";
      if (!form.hscRoll.trim())   e.hscRoll   = "HSC Roll is required";
      if (!form.hscReg.trim())    e.hscReg    = "HSC Registration is required";
      if (!form.hscResult)        e.hscResult = "Please select HSC result";
      if (!form.subject)          e.subject   = "Please select preferred department";
    }

    return e;
  };

  const goNext = () => {
    const e = validateStep(step);
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setStep(s => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goPrev = () => {
    setErrors({});
    setStep(s => s - 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const e3 = validateStep(3);
    if (Object.keys(e3).length) { setErrors(e3); return; }
    setLoading(true);
    try {
      const data = await homeApi.applyNow({
        full_name: form.name,
        father_name: form.fatherName,
        mother_name: form.motherName,
        nationality: form.nationality,
        religion: form.religion,
        email: form.email,
        mobile_no: form.mobile,
        father_mobile_no: form.fatherMobile,
        mother_mobile_no: form.motherMobile,
        present_address: form.presentAddress,
        permanent_address: form.permanentAddress,
        ssc_roll: form.sscRoll,
        ssc_reg: form.sscReg,
        ssc_result: form.sscResult,
        hsc_roll: form.hscRoll,
        hsc_reg: form.hscReg,
        hsc_result: form.hscResult,
        preferred_department: form.subject,
        applied_date: new Date().toISOString().slice(0, 10),
      });
      setSubmitMessage(
        data?.application_no
          ? `Your application number is ${data.application_no}.`
          : "Your application has been submitted successfully."
      );
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const firstError =
        err?.errors &&
        Object.values(err.errors).flat().find(Boolean);
      setErrors((prev) => ({
        ...prev,
        form: firstError || err.message || "Application submission failed.",
      }));
    } finally {
      setLoading(false);
    }
  };

  const fp = { form, errors, onChange };

  const STEPS = [
    { num: 1, label: "Personal Info",     icon: "👤" },
    { num: 2, label: "Address Details",   icon: "📍" },
    { num: 3, label: "Academic Details",  icon: "🎓" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'Outfit',sans-serif" }}>
      <style>{CSS}</style>
      {/* ── Header ──*/}
      
      <Header activePage="apply" />

      {/* ── Hero Banner ── */}
      <div style={{
        background: "linear-gradient(135deg, var(--navy) 0%, #122040 60%, #0d1f3c 100%)",
        padding: "44px 28px 36px", textAlign: "center", position: "relative", overflow: "hidden",
      }}>
        {/* subtle dot pattern */}
        <div style={{
          position: "absolute", inset: 0, opacity: 0.04,
          backgroundImage: "radial-gradient(circle, rgba(201,168,76,1) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}/>
        <div style={{ position: "relative", zIndex: 1, maxWidth: 700, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
                        gap: 10, marginBottom: 14 }}>
            <span style={{ display: "block", width: 28, height: 1, background: "var(--gold)" }}></span>
            <span style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.28em",
                           textTransform: "uppercase", color: "var(--gold)" }}>Admission 2026</span>
            <span style={{ display: "block", width: 28, height: 1, background: "var(--gold)" }}></span>
          </div>
          <h1 className="hero-title" style={{
            fontFamily: "'Cormorant Garamond', serif", fontSize: "2.6rem", fontWeight: 700,
            color: "#fff", fontStyle: "italic", lineHeight: 1.15, marginBottom: 10,
          }}>
            Admission Application Form
          </h1>
          <p style={{ fontSize: "0.9rem", fontWeight: 300, color: "rgba(255,255,255,0.62)",
                      lineHeight: 1.75 }}>
            Fill in the form below carefully. All fields marked <span style={{ color: "var(--gold)" }}>*</span> are required.
          </p>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div style={{ maxWidth: 820, margin: "0 auto", padding: "36px 24px 0" }}>

        {/* ── Success Screen ── */}
        <AnimatePresence>
          {submitted && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="success-card">
                <div style={{
                  width: 72, height: 72, borderRadius: "50%",
                  background: "rgba(5,150,105,0.1)", border: "3px solid rgba(5,150,105,0.3)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "2rem", margin: "0 auto 20px",
                }}>✅</div>
                <div style={{ width: 48, height: 3, background: "var(--gold)",
                               margin: "0 auto 20px", borderRadius: 2 }}/>
                <h2 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1.8rem",
                              fontWeight: 700, color: "var(--navy)", fontStyle: "italic", marginBottom: 12 }}>
                  Application Submitted!
                </h2>
                <p style={{ fontSize: "0.88rem", fontWeight: 300, color: "var(--muted)",
                              lineHeight: 1.8, marginBottom: 6 }}>
                  Thank you, <strong style={{ color: "var(--navy)" }}>{form.name || "Applicant"}</strong>.
                  Your application has been received successfully.
                </p>
                <p style={{ fontSize: "0.84rem", fontWeight: 300, color: "var(--muted)", lineHeight: 1.8, marginBottom: 28 }}>
                  We will review your application and contact you at{" "}
                  <strong style={{ color: "var(--navy)" }}>{form.email}</strong>.
                  Please keep your mobile number <strong style={{ color: "var(--navy)" }}>{form.mobile}</strong> active.
                </p>
                {submitMessage && (
                  <p style={{ fontSize: "0.82rem", fontWeight: 500, color: "var(--success)", marginBottom: 20 }}>
                    {submitMessage}
                  </p>
                )}
                <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                  <a href="/" className="btn-gold" style={{ textDecoration: "none" }}>Back to Home</a>
                  <button className="btn-outline-dark" onClick={() => { setForm(EMPTY); setStep(1); setSubmitted(false); }}>
                    New Application
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!submitted && (
          <>
            {errors.form && (
              <div style={{ marginBottom: 18, padding: "12px 14px", background: "rgba(220,38,38,0.08)", border: "1px solid rgba(220,38,38,0.2)", borderRadius: 4, color: "var(--error)", fontSize: "0.8rem" }}>
                {errors.form}
              </div>
            )}
            {/* ── Step Indicator ── */}
            <div className="step-bar">
              {STEPS.map((s) => {
                const isDone   = step > s.num;
                const isActive = step === s.num;
                return (
                  <div key={s.num} className={`step-item${isDone?" done":isActive?" active":""}`}>
                    <div className={`step-circle${isDone?" done":isActive?" active":""}`}>
                      {isDone ? "✓" : s.num}
                    </div>
                    <span className={`step-label${isDone?" done":isActive?" active":""}`}>{s.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Progress bar */}
            <div className="progress-bar-wrap">
              <div className="progress-bar-fill" style={{ width: `${step === 1 ? 5 : step === 2 ? 50 : 100}%` }}/>
            </div>

            <form onSubmit={handleSubmit}>

              {/* ════════════════════════════════
                  STEP 1 — Personal Information
              ════════════════════════════════ */}
              <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div key="step1"
                    initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>

                    {/* Personal Details */}
                    <div className="form-section">
                      <div className="section-header">
                        <div className="section-icon">👤</div>
                        <div>
                          <span className="section-num">Section 01</span>
                          <h3 className="section-title">Personal Details</h3>
                        </div>
                      </div>
                      <div className="grid-2">
                        <Field {...fp} label="Full Name"      name="name"       placeholder="Applicant's full name"/>
                        <Field {...fp} label="Father's Name"  name="fatherName" placeholder="Father's full name"/>
                        <Field {...fp} label="Mother's Name"  name="motherName" placeholder="Mother's full name"/>
                        <Field {...fp} label="Nationality"    name="nationality" opts={NATIONALITY}/>
                        <Field {...fp} label="Religion"       name="religion"   opts={RELIGIONS}/>
                      </div>
                    </div>

                    {/* Contact Information */}
                    <div className="form-section">
                      <div className="section-header">
                        <div className="section-icon">📱</div>
                        <div>
                          <span className="section-num">Section 02</span>
                          <h3 className="section-title">Contact Information</h3>
                        </div>
                      </div>
                      <div className="grid-2">
                        <Field {...fp} label="Email Address"        name="email"        type="email" placeholder="your@email.com"/>
                        <Field {...fp} label="Applicant Mobile No." name="mobile"       placeholder="+880 1XXXXXXXXX"/>
                        <Field {...fp} label="Father's Mobile No."  name="fatherMobile" placeholder="+880 1XXXXXXXXX"/>
                        <Field {...fp} label="Mother's Mobile No."  name="motherMobile" placeholder="+880 1XXXXXXXXX"/>
                      </div>
                    </div>

                    <div className="btn-row" style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginBottom: 32 }}>
                      <button type="button" className="btn-gold" onClick={goNext}>
                        Next: Address Details →
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ════════════════════════════════
                    STEP 2 — Address Details
                ════════════════════════════════ */}
                {step === 2 && (
                  <motion.div key="step2"
                    initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>

                    <div className="form-section">
                      <div className="section-header">
                        <div className="section-icon">📍</div>
                        <div>
                          <span className="section-num">Section 03</span>
                          <h3 className="section-title">Address Details</h3>
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                        <Field {...fp} label="Present Address"   name="presentAddress"   type="textarea"
                               placeholder="Village/Road, Thana, District, Division"/>
                        <Field {...fp} label="Permanent Address" name="permanentAddress" type="textarea"
                               placeholder="Village/Road, Thana, District, Division"/>
                        {/* Same address checkbox */}
                        <label style={{ display: "flex", alignItems: "center", gap: 9,
                                        fontSize: "0.82rem", color: "var(--muted)", cursor: "pointer" }}>
                          <input type="checkbox"
                            style={{ accentColor: "var(--gold)", width: 15, height: 15, cursor: "pointer" }}
                            onChange={e => {
                              if (e.target.checked) onChange("permanentAddress", form.presentAddress);
                            }}/>
                          Permanent address same as present address
                        </label>
                      </div>
                    </div>

                    <div className="btn-row" style={{ display: "flex", justifyContent: "space-between",
                                                      gap: 12, marginBottom: 32 }}>
                      <button type="button" className="btn-outline-dark" onClick={goPrev}>← Back</button>
                      <button type="button" className="btn-gold" onClick={goNext}>
                        Next: Academic Details →
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* ════════════════════════════════
                    STEP 3 — Academic Details
                ════════════════════════════════ */}
                {step === 3 && (
                  <motion.div key="step3"
                    initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>

                    {/* SSC Details */}
                    <div className="form-section">
                      <div className="section-header">
                        <div className="section-icon">📋</div>
                        <div>
                          <span className="section-num">Section 04</span>
                          <h3 className="section-title">SSC Examination Details</h3>
                        </div>
                      </div>
                      <div className="grid-3">
                        <Field {...fp} label="SSC Roll No."      name="sscRoll"   placeholder="e.g. 12345678"/>
                        <Field {...fp} label="SSC Registration"  name="sscReg"    placeholder="e.g. 1234567890"/>
                        <Field {...fp} label="SSC GPA / Result"  name="sscResult" opts={GRADES}/>
                      </div>
                    </div>

                    {/* HSC Details */}
                    <div className="form-section">
                      <div className="section-header">
                        <div className="section-icon">📋</div>
                        <div>
                          <span className="section-num">Section 05</span>
                          <h3 className="section-title">HSC Examination Details</h3>
                        </div>
                      </div>
                      <div className="grid-3">
                        <Field {...fp} label="HSC Roll No."      name="hscRoll"   placeholder="e.g. 87654321"/>
                        <Field {...fp} label="HSC Registration"  name="hscReg"    placeholder="e.g. 0987654321"/>
                        <Field {...fp} label="HSC GPA / Result"  name="hscResult" opts={GRADES}/>
                      </div>
                    </div>

                    {/* Department Preference */}
                    <div className="form-section">
                      <div className="section-header">
                        <div className="section-icon">🏛️</div>
                        <div>
                          <span className="section-num">Section 06</span>
                          <h3 className="section-title">Department Preference</h3>
                        </div>
                      </div>
                      <Field
                        {...fp}
                        label="Subject / Department Wishing to be Admitted"
                        name="subject"
                        opts={departments.length ? departments.map((item) => item.code) : DEPARTMENTS}
                      />
                      <p style={{ fontSize: "0.76rem", color: "var(--muted)", fontWeight: 300,
                                  lineHeight: 1.6, marginTop: 14, padding: "10px 14px",
                                  background: "rgba(201,168,76,0.06)", borderLeft: "3px solid var(--gold)",
                                  borderRadius: "0 4px 4px 0" }}>
                        Note: Admission is subject to seat availability and eligibility criteria.
                        Your preferred department will be considered based on your academic performance.
                      </p>
                    </div>

                    {/* Declaration */}
                    <div className="form-section" style={{ background: "rgba(201,168,76,0.04)", border: "1px solid rgba(201,168,76,0.25)" }}>
                      <h4 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1rem",
                                   fontWeight: 700, color: "var(--navy)", marginBottom: 12, fontStyle: "italic" }}>
                        Declaration
                      </h4>
                      <p style={{ fontSize: "0.82rem", fontWeight: 300, color: "var(--muted)",
                                  lineHeight: 1.8, marginBottom: 14 }}>
                        I hereby declare that all the information provided in this application form
                        is true and correct to the best of my knowledge. I understand that any
                        false information may result in cancellation of my application or admission.
                      </p>
                      <label style={{ display: "flex", alignItems: "flex-start", gap: 10,
                                      fontSize: "0.84rem", color: "var(--navy)", cursor: "pointer",
                                      fontWeight: 500 }}>
                        <input type="checkbox" required
                          style={{ accentColor: "var(--gold)", width: 16, height: 16,
                                   marginTop: 2, cursor: "pointer", flexShrink: 0 }}/>
                        I agree to the above declaration and accept the terms and conditions of CIET.
                      </label>
                    </div>

                    <div className="btn-row" style={{ display: "flex", justifyContent: "space-between",
                                                      gap: 12, marginBottom: 40 }}>
                      <button type="button" className="btn-outline-dark" onClick={goPrev}>← Back</button>
                      <button type="submit" className="btn-gold" disabled={loading}
                        style={{ minWidth: 180, justifyContent: "center" }}>
                        {loading ? (
                          <>
                            <motion.div
                              animate={{ rotate: 360 }}
                              transition={{ repeat: Infinity, duration: 0.7, ease: "linear" }}
                              style={{ width: 16, height: 16, border: "2.5px solid rgba(10,22,40,0.3)",
                                       borderTopColor: "var(--navy)", borderRadius: "50%" }}/>
                            Submitting...
                          </>
                        ) : "Submit Application ✓"}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </>
        )}
      </div>

      <Footer />
    </div>
  );
}
