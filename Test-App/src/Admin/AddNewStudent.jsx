import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi, homeApi } from "../lib/api";
import { mapDepartmentOptions, mapSemesterOptions } from "../lib/mappers";
import { getAdminSessionCache } from "../lib/session";

// ── Constants ──────────────────────────────────────────────────
const DEPTS = [];
const SEMS  = [];


// ── CSS ────────────────────────────────────────────────────────
const CSS = `
  ${ADMIN_SHELL_CSS}
  .btn-primary{padding:11px 28px;background:var(--navy);color:#fff;border:2px solid var(--navy);border-radius:2px;font-family:'Outfit',sans-serif;font-weight:600;font-size:0.79rem;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;transition:all 0.25s;}
  .btn-primary:hover{background:var(--gold);border-color:var(--gold);color:var(--navy);}
  .btn-secondary{padding:11px 22px;background:transparent;color:var(--muted);border:2px solid #e0dbd0;border-radius:2px;font-family:'Outfit',sans-serif;font-weight:500;font-size:0.79rem;text-transform:uppercase;cursor:pointer;}
  .section-card{background:#fff;border:1px solid #ebe8e0;border-radius:4px;padding:26px 30px;margin-bottom:18px;}
  .section-title{font-size:0.73rem;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:var(--navy);margin-bottom:20px;padding-bottom:10px;border-bottom:2px solid var(--gold);display:inline-block;}
  .eye-btn-dark{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;font-size:1rem;line-height:1;padding:2px;display:flex;align-items:center;justify-content:center;}
  @media(max-width:600px){.grid-2col{grid-template-columns:1fr !important;}.main-pad{padding:18px 14px !important;}}
`;

// ── FormField — defined at module level (prevents cursor-jump) ─
function FormField({ label, name, type="text", placeholder="", maxLen, opts, form, errors, onChange, rightSlot }) {
  const baseStyle = {
    width:"100%", padding:"10px 13px", border:"1.5px solid",
    borderColor: errors[name] ? "#ef4444" : "#e0dbd0",
    borderRadius:2, fontSize:"0.86rem", fontFamily:"'Outfit',sans-serif",
    color:"var(--navy)", outline:"none", transition:"border-color 0.2s", background:"#fff",
  };
  const handleFocus = e => { if (!errors[name]) e.target.style.borderColor = "var(--gold)"; };
  const handleBlur  = e => { if (!errors[name]) e.target.style.borderColor = "#e0dbd0"; };

  return (
    <div style={{display:"flex",flexDirection:"column",gap:4}}>
      <label style={{fontSize:"0.66rem",fontWeight:600,letterSpacing:"0.12em",textTransform:"uppercase",color:errors[name]?"#ef4444":"var(--muted)"}}>
        {label}{maxLen ? ` (${maxLen} digits)` : ""}
      </label>
      {opts ? (
        <select value={form[name]} onChange={e=>onChange(name,e.target.value)}
          style={{...baseStyle,cursor:"pointer"}} onFocus={handleFocus} onBlur={handleBlur}>
          <option value="">Select {label}</option>
          {opts.map((o) => {
            const value = typeof o === "object" ? o.value : o;
            const optionLabel = typeof o === "object" ? o.label : o;
            return <option key={value} value={value}>{optionLabel}</option>;
          })}
        </select>
      ) : (
        <div style={{position:"relative"}}>
          <input type={type} placeholder={placeholder} value={form[name]}
            onChange={e=>{
              if (maxLen) {
                const digits = e.target.value.replace(/\D/g,"");
                if (digits.length > maxLen) return;
                onChange(name, digits);
              } else {
                onChange(name, e.target.value);
              }
            }}
            style={{...baseStyle,paddingRight:rightSlot?44:13}} onFocus={handleFocus} onBlur={handleBlur}/>
          {rightSlot}
        </div>
      )}
      {errors[name] && <span style={{fontSize:"0.66rem",color:"#ef4444"}}>{errors[name]}</span>}
    </div>
  );
}

// ── Sidebar ────────────────────────────────────────────────────
function Sidebar({ sidebarOpen, setSidebarOpen }) {
  return <AdminNav active="add-student" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

export default function AddNewStudent() {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const EMPTY = {
    fullName:"",fatherName:"",fatherMobile:"",motherName:"",motherMobile:"",sscRoll:"",sscReg:"",
    hscRoll:"",hscReg:"",email:"",mobile:"",dob:"",
    permanentAddress:"",presentAddress:"",
    dept:"",session:"",year:"",semester:"",studentId:"",password:"",
  };
  const [form,   setForm]   = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saved,  setSaved]  = useState(false);
  const [departments, setDepartments] = useState([]);
  const [semesters, setSemesters] = useState([]);

  useEffect(() => {
    homeApi.getDepartments().then((items) => setDepartments(mapDepartmentOptions(items))).catch(() => setDepartments([]));
    homeApi.getSemesters().then((items) => setSemesters(mapSemesterOptions(items))).catch(() => setSemesters([]));
  }, []);

  const onChange = (key, val) => {
    setForm(prev => ({ ...prev, [key]: val }));
    setErrors(prev => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const e = {};
    if (!form.fullName)               e.fullName   = "Required";
    if (!form.fatherName)             e.fatherName = "Required";
    if (!form.fatherMobile)           e.fatherMobile = "Required";
    else if (form.fatherMobile.replace(/\D/g,"").length < 10) e.fatherMobile = "Invalid number";
    if (!form.motherName)             e.motherName = "Required";
    if (!form.motherMobile)           e.motherMobile = "Required";
    else if (form.motherMobile.replace(/\D/g,"").length < 10) e.motherMobile = "Invalid number";
    if (form.sscRoll.length !== 6)    e.sscRoll    = "Must be exactly 6 digits";
    if (form.sscReg.length  !== 10)   e.sscReg     = "Must be exactly 10 digits";
    if (form.hscRoll.length !== 6)    e.hscRoll    = "Must be exactly 6 digits";
    if (form.hscReg.length  !== 10)   e.hscReg     = "Must be exactly 10 digits";
    if (form.sscReg && form.hscReg && form.sscReg !== form.hscReg) e.hscReg = "SSC and HSC registration must match";
    if (!form.email)                  e.email      = "Required";
    if (form.mobile.length !== 11)    e.mobile     = "Must be exactly 11 digits";
    if (form.fatherMobile && form.mobile && form.fatherMobile === form.mobile) e.fatherMobile = "Cannot match student mobile";
    if (form.motherMobile && form.mobile && form.motherMobile === form.mobile) e.motherMobile = "Cannot match student mobile";
    if (form.fatherMobile && form.motherMobile && form.fatherMobile === form.motherMobile) e.motherMobile = "Cannot match father mobile";
    if (!form.dob)                    e.dob        = "Required";
    if (!form.permanentAddress)       e.permanentAddress = "Required";
    if (!form.presentAddress)         e.presentAddress   = "Required";
    if (!form.dept)                   e.dept       = "Required";
    if (!form.session)                e.session    = "Required";
    if (!form.year)                   e.year       = "Required";
    if (!form.semester)               e.semester   = "Required";
    if (!/^CIET\d{7}$/.test(form.studentId)) e.studentId = "Format must be CIET2023001";
    if (form.password.length   <  6)  e.password   = "Min 6 characters";
    return e;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    try {
      await adminApi.createStudent({
        full_name: form.fullName,
        mobile_no: form.mobile,
        father_name: form.fatherName,
        father_mobile_no: form.fatherMobile,
        mother_name: form.motherName,
        mother_mobile_no: form.motherMobile,
        email: form.email,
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
        semester: Number(form.semester) || form.semester,
        student_id: form.studentId,
        password: form.password,
        admission_date: new Date().toISOString().slice(0, 10),
      });
      setSaved(true);
      setForm(EMPTY);
      setErrors({});
      setTimeout(() => setSaved(false), 3500);
    } catch (err) {
      const nextErrors = {};
      if (err?.errors) {
        Object.entries(err.errors).forEach(([key, value]) => {
          const message = Array.isArray(value) ? value[0] : value;
          const fieldMap = {
            full_name: "fullName",
            mobile_no: "mobile",
            father_name: "fatherName",
            father_mobile_no: "fatherMobile",
            mother_name: "motherName",
            mother_mobile_no: "motherMobile",
            date_of_birth: "dob",
            ssc_roll: "sscRoll",
            ssc_reg: "sscReg",
            hsc_roll: "hscRoll",
            hsc_reg: "hscReg",
            present_address: "presentAddress",
            permanent_address: "permanentAddress",
            department: "dept",
            semester: "semester",
            student_id: "studentId",
            password_hash: "password",
          };
          nextErrors[fieldMap[key] || key] = message;
        });
      }
      if (!Object.keys(nextErrors).length) {
        nextErrors.form = err.message || "Student creation failed.";
      }
      setErrors(nextErrors);
    }
  };

  const fp = { form, errors, onChange };

  return (
    <div style={{display:"flex",minHeight:"100vh",fontFamily:"'Outfit',sans-serif",background:"#f4f2ed"}}>
      <style>{CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
            onClick={()=>setSidebarOpen(false)}
            style={{position:"fixed",inset:0,background:"rgba(10,22,40,0.5)",zIndex:199,backdropFilter:"blur(2px)"}}/>
        )}
      </AnimatePresence>

      <div className="main-content" style={{marginLeft:"var(--sidebar-w)",flex:1,display:"flex",flexDirection:"column",minHeight:"100vh",minWidth:0}}>
        {/* Topbar */}
        <div style={{background:"#fff",borderBottom:"1px solid #ebe8e0",padding:"0 28px",height:58,display:"flex",alignItems:"center",justifyContent:"space-between",position:"sticky",top:0,zIndex:100}}>
          <div style={{display:"flex",alignItems:"center",gap:14}}>
            <button className="topbar-menu-btn" onClick={()=>setSidebarOpen(true)}
              style={{display:"none",background:"none",border:"none",cursor:"pointer",flexDirection:"column",gap:4}}>
              <span style={{display:"block",width:22,height:2,background:"var(--navy)"}}></span>
              <span style={{display:"block",width:16,height:2,background:"var(--gold)"}}></span>
              <span style={{display:"block",width:22,height:2,background:"var(--navy)"}}></span>
            </button>
            <p style={{fontSize:"0.75rem",fontWeight:600,letterSpacing:"0.1em",textTransform:"uppercase",color:"var(--muted)"}}>Add New Student</p>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:28,height:28,borderRadius:"50%",background:"var(--navy)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.95rem",color:"var(--gold)"}}>👨🏻‍💻</div>
              <span style={{fontSize:"0.8rem",fontWeight:500,color:"var(--navy)"}}>{adminUsername}</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <main className="main-pad" style={{flex:1,padding:"26px 26px",overflowY:"auto"}}>
          <div style={{marginBottom:24}}>
            <p style={{fontSize:"0.7rem",fontWeight:600,letterSpacing:"0.22em",textTransform:"uppercase",color:"var(--gold)",marginBottom:7}}>Students</p>
            <h2 style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"1.9rem",fontWeight:700,color:"var(--navy)",fontStyle:"italic"}}>Add New Student</h2>
          </div>

          <AnimatePresence>
            {saved && (
              <motion.div initial={{opacity:0,y:-10}} animate={{opacity:1,y:0}} exit={{opacity:0}}
                style={{marginBottom:18,padding:"13px 18px",background:"rgba(16,185,129,0.08)",border:"1px solid rgba(16,185,129,0.3)",borderRadius:4,fontSize:"0.84rem",color:"#059669",fontWeight:500}}>
                ✓ Student added successfully!
              </motion.div>
            )}
          </AnimatePresence>

          {errors.form && (
            <div style={{ marginBottom:18,padding:"13px 18px",background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.2)",borderRadius:4,fontSize:"0.84rem",color:"#dc2626",fontWeight:500 }}>
              {errors.form}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Personal Information */}
            <div className="section-card">
              <p className="section-title">Personal Information</p>
              <div className="grid-2col" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginTop:6}}>
                <FormField {...fp} label="Full Name"          name="fullName"          placeholder="Student full name"/>
                <FormField {...fp} label="Mobile Number"      name="mobile"            placeholder="+880 1XXXXXXXXX"/>
                <FormField {...fp} label="Father's Name"      name="fatherName"        placeholder="Father's full name"/>
                <FormField {...fp} label="Father's Mobile Number" name="fatherMobile"  placeholder="+880 1XXXXXXXXX"/>
                <FormField {...fp} label="Mother's Name"      name="motherName"        placeholder="Mother's full name"/>
                <FormField {...fp} label="Mother's Mobile Number" name="motherMobile"  placeholder="+880 1XXXXXXXXX"/>
                <FormField {...fp} label="Email"              name="email"             type="email" placeholder="student@example.com"/>
                
                <FormField {...fp} label="Date of Birth"      name="dob"               type="date"/>
                <FormField {...fp} label="SSC Roll"           name="sscRoll"           placeholder="6-digit roll"           maxLen={6}/>
                <FormField {...fp} label="SSC Registration"   name="sscReg"            placeholder="10-digit registration"  maxLen={10}/>
                <FormField {...fp} label="HSC Roll"           name="hscRoll"           placeholder="6-digit roll"           maxLen={6}/>
                <FormField {...fp} label="HSC Registration"   name="hscReg"            placeholder="10-digit registration"  maxLen={10}/>
                <div style={{gridColumn:"1/-1"}}>
                  <FormField {...fp} label="Permanent Address" name="permanentAddress" placeholder="Full permanent address"/>
                </div>
                <div style={{gridColumn:"1/-1"}}>
                  <FormField {...fp} label="Present Address"   name="presentAddress"   placeholder="Full present address"/>
                </div>
              </div>
            </div>

            {/* Academic Information */}
            <div className="section-card">
              <p className="section-title">Academic Information</p>
              <div className="grid-2col" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginTop:6}}>
                <FormField {...fp} label="Department"               name="dept"      opts={departments.length ? departments.map((item) => item.code) : DEPTS}/>
                <FormField {...fp} label="Session (e.g. (2023 - 2024))" name="session"   placeholder="(2023 - 2024)"/>
                <FormField {...fp} label="Year"                     name="year"      opts={["1st","2nd","3rd","4th"]}/>
                <FormField {...fp} label="Semester"                 name="semester"  opts={semesters.length ? semesters.map((item) => ({ value: `${item.semesterNo}`, label: item.title })) : SEMS}/>
                <FormField {...fp} label="Student ID"               name="studentId" placeholder="CIET2023001"/>
                <FormField {...fp} label="Password" name="password" type={showPass ? "text" : "password"} placeholder="Login password (min 6 chars)"
                  rightSlot={
                    <button type="button" className="eye-btn-dark" onClick={() => setShowPass(!showPass)}>
                      {showPass ? "🙈" : "👁️"}
                    </button>
                  }/>
                
              </div>
            </div>

            <div style={{display:"flex",gap:10}}>
              <button type="submit" className="btn-primary">✓ Save Student</button>
              <button type="button" className="btn-secondary"
                onClick={() => { setForm(EMPTY); setErrors({}); }}>
                Clear Form
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
