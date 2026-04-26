import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi } from "../lib/api";
import { mapApplicant } from "../lib/mappers";
import { getAdminSessionCache } from "../lib/session";
import SuccessToast from "../components/SuccessToast";

// ── Sample applicant data (matches ApplyNow.jsx fields) ────────
const SAMPLE_APPLICANTS = [];

const STATUS_COLORS = {
  Pending:  { bg:"rgba(245,158,11,0.1)",  text:"#d97706",  dot:"#f59e0b" },
  Reviewed: { bg:"rgba(59,130,246,0.1)",  text:"#2563eb",  dot:"#3b82f6" },
  Accepted: { bg:"rgba(16,185,129,0.1)",  text:"#059669",  dot:"#10b981" },
  Rejected: { bg:"rgba(239,68,68,0.1)",   text:"#dc2626",  dot:"#ef4444" },
};

const STATUSES = ["Pending","Reviewed","Accepted","Rejected"];



// ── CSS ────────────────────────────────────────────────────────
const CSS = `
  ${ADMIN_SHELL_CSS}

  .btn-primary{padding:10px 22px;background:var(--navy);color:#fff;border:2px solid var(--navy);border-radius:2px;font-family:'Outfit',sans-serif;font-weight:600;font-size:0.78rem;letter-spacing:0.12em;text-transform:uppercase;cursor:pointer;transition:all 0.25s;}
  .btn-primary:hover{background:var(--gold);border-color:var(--gold);color:var(--navy);}

  .field-input{width:100%;padding:10px 13px;border:1.5px solid #e0dbd0;border-radius:2px;font-size:0.86rem;font-family:'Outfit',sans-serif;color:var(--navy);outline:none;transition:border-color 0.2s;background:#fff;}
  .field-input:focus{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,168,76,0.08);}

  .info-row{display:flex;padding:9px 0;border-bottom:1px solid #f0ede8;gap:12px;}
  .info-label{font-size:0.67rem;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--muted);min-width:148px;flex-shrink:0;padding-top:2px;}
  .info-value{font-size:0.87rem;color:var(--navy);font-weight:500;line-height:1.5;}
  .applicant-view-overlay{position:fixed;inset:0;background:rgba(10,22,40,0.65);z-index:600;display:flex;align-items:flex-start;justify-content:center;backdrop-filter:blur(6px);padding:24px 16px;overflow-y:auto;}
  .applicant-view-box{background:#f4f2ed;border-radius:10px;width:100%;max-width:700px;border:1px solid #e0dbd0;overflow:hidden;box-shadow:0 28px 70px rgba(10,22,40,0.28);display:flex;flex-direction:column;max-height:calc(100vh - 48px);}
  .applicant-view-header{background:linear-gradient(135deg,#0a1628 0%,#122040 100%);padding:22px 28px;position:relative;overflow:hidden;}
  .applicant-view-header-row{display:flex;justify-content:space-between;align-items:flex-start;position:relative;z-index:1;gap:16px;}
  .applicant-view-body{padding:22px 26px;overflow-y:auto;flex:1;min-height:0;-webkit-overflow-scrolling:touch;}

  @media(max-width:640px){
    .main-pad{padding:14px !important;}
    .modal-grid{grid-template-columns:1fr !important;}
    .applicant-view-overlay{padding:12px;}
    .applicant-view-box{max-height:calc(100vh - 24px);}
    .applicant-view-header{padding:16px 14px;}
    .applicant-view-header-row{gap:12px;flex-wrap:wrap;}
    .applicant-view-body{padding:16px 14px;overflow-y:auto;}
    .info-row{flex-direction:column;gap:4px;}
    .info-label{min-width:auto;padding-top:0;}
  }
`;

// ── Sidebar ────────────────────────────────────────────────────
function Sidebar({ sidebarOpen, setSidebarOpen }) {
  return <AdminNav active="new-applicants" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function ViewModal({ applicant, onClose }) {
  const sc = STATUS_COLORS[applicant.status] || STATUS_COLORS.Pending;
  const sections = [
    {
      title: "Personal Information", icon: "👤",
      rows: [
        ["Full Name",           applicant.name],
        ["Father's Name",       applicant.fatherName],
        ["Mother's Name",       applicant.motherName],
        ["Nationality",         applicant.nationality],
        ["Religion",            applicant.religion],
      ],
    },
    {
      title: "Contact Information", icon: "📱",
      rows: [
        ["Email Address",       applicant.email],
        ["Mobile Number",       applicant.mobile],
        ["Father's Mobile",     applicant.fatherMobile],
        ["Mother's Mobile",     applicant.motherMobile],
      ],
    },
    {
      title: "Address", icon: "📍",
      rows: [
        ["Present Address",     applicant.presentAddress],
        ["Permanent Address",   applicant.permanentAddress],
      ],
    },
    {
      title: "SSC Details", icon: "📋",
      rows: [
        ["SSC Roll",            applicant.sscRoll],
        ["SSC Registration",    applicant.sscReg],
        ["SSC Result (GPA)",    applicant.sscResult],
      ],
    },
    {
      title: "HSC Details", icon: "📋",
      rows: [
        ["HSC Roll",            applicant.hscRoll],
        ["HSC Registration",    applicant.hscReg],
        ["HSC Result (GPA)",    applicant.hscResult],
      ],
    },
    {
      title: "Department Preference", icon: "🏛️",
      rows: [
        ["Subject / Department", applicant.subject],
        ["Application Date",    applicant.appliedAt],
        ["Status",              applicant.status],
      ],
    },
  ];

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      className="applicant-view-overlay"
      onClick={onClose}>
      <motion.div initial={{ scale:0.93, y:24 }} animate={{ scale:1, y:0 }} exit={{ scale:0.93, opacity:0 }}
        onClick={e => e.stopPropagation()}
        className="applicant-view-box">

        {/* Header */}
        <div className="applicant-view-header">
          <div style={{ position:"absolute", top:-40, right:-40, width:160, height:160, borderRadius:"50%", border:"1px solid rgba(201,168,76,0.1)" }} />
          <div className="applicant-view-header-row">
            <div>
              <p style={{ fontSize:"0.61rem", letterSpacing:"0.26em", textTransform:"uppercase", color:"var(--gold)", marginBottom:4 }}>Applicant Profile</p>
              <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.55rem", fontWeight:700, color:"#fff", fontStyle:"italic", marginBottom:6 }}>{applicant.name}</h3>
              <div style={{ display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" }}>
                <span style={{ padding:"2px 9px", background:"rgba(201,168,76,0.2)", color:"var(--gold)", borderRadius:100, fontSize:"0.7rem", fontWeight:700 }}>{applicant.id}</span>
                <span style={{ padding:"2px 9px", background:sc.bg, color:sc.text, borderRadius:100, fontSize:"0.7rem", fontWeight:700, border:`1px solid ${sc.text}30` }}>{applicant.status}</span>
              </div>
            </div>
            <button onClick={onClose}
              style={{ background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)", color:"#fff", width:34, height:34, borderRadius:"50%", cursor:"pointer", fontSize:"1rem", display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
          </div>
        </div>

        {/* Body */}
        <div className="applicant-view-body">
          <div className="modal-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
            {sections.map((sec, si) => (
              <div key={si} style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:8, padding:"18px 20px", gridColumn: (si === 2 || si === 5) ? "1/-1" : "auto" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:12, paddingBottom:10, borderBottom:"2px solid var(--gold)" }}>
                  <span style={{ fontSize:"0.9rem" }}>{sec.icon}</span>
                  <p style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)" }}>{sec.title}</p>
                </div>
                {sec.rows.map(([k, v]) => (
                  <div key={k} className="info-row">
                    <span className="info-label">{k}</span>
                    <span className="info-value">{v}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <button onClick={onClose}
            style={{ width:"100%", marginTop:16, padding:"11px", background:"var(--navy)", color:"#fff", border:"none", borderRadius:3, fontFamily:"'Outfit',sans-serif", fontWeight:600, fontSize:"0.8rem", cursor:"pointer", letterSpacing:"0.08em", textTransform:"uppercase" }}>
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Edit Modal ─────────────────────────────────────────────────
function EditModal({ applicant, onClose, onSave }) {
  const [form, setForm] = useState({ ...applicant });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const Field = ({ label, k, type="text" }) => (
    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
      <label style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--muted)" }}>{label}</label>
      <input type={type} value={form[k] || ""} onChange={e => set(k, e.target.value)} className="field-input" />
    </div>
  );

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      style={{ position:"fixed", inset:0, background:"rgba(10,22,40,0.65)", zIndex:600, display:"flex", alignItems:"flex-start", justifyContent:"center", backdropFilter:"blur(6px)", padding:"24px 16px", overflowY:"auto" }}
      onClick={onClose}>
      <motion.div initial={{ scale:0.93, y:24 }} animate={{ scale:1, y:0 }} exit={{ scale:0.93, opacity:0 }}
        onClick={e => e.stopPropagation()}
        style={{ background:"#f4f2ed", borderRadius:10, width:"100%", maxWidth:700, border:"1px solid #e0dbd0", overflow:"hidden", boxShadow:"0 28px 70px rgba(10,22,40,0.28)" }}>

        {/* Header */}
        <div style={{ background:"linear-gradient(135deg,#0a1628 0%,#122040 100%)", padding:"20px 26px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <p style={{ fontSize:"0.61rem", letterSpacing:"0.24em", textTransform:"uppercase", color:"var(--gold)", marginBottom:4 }}>Edit Applicant</p>
            <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.4rem", fontWeight:700, color:"#fff", fontStyle:"italic" }}>{applicant.name}</h3>
          </div>
          <button onClick={onClose}
            style={{ background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)", color:"#fff", width:34, height:34, borderRadius:"50%", cursor:"pointer", fontSize:"1rem", display:"flex", alignItems:"center", justifyContent:"center" }}>✕</button>
        </div>

        {/* Form */}
        <div style={{ padding:"22px 26px", maxHeight:"72vh", overflowY:"auto" }}>
          {/* Status */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:8, padding:"16px 20px", marginBottom:14 }}>
            <p style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)", marginBottom:12, paddingBottom:8, borderBottom:"2px solid var(--gold)", display:"inline-block" }}>Application Status</p>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:8 }}>
              {["Pending","Reviewed","Accepted","Rejected"].map(s => {
                const sc = STATUS_COLORS[s];
                const active = form.status === s;
                return (
                  <button key={s} type="button" onClick={() => set("status", s)}
                    style={{ padding:"7px 16px", borderRadius:4, fontFamily:"'Outfit',sans-serif", fontWeight:700, fontSize:"0.76rem", cursor:"pointer", border:`2px solid ${active ? sc.text : "#e0dbd0"}`, background:active ? sc.bg : "#fff", color:active ? sc.text : "var(--muted)", transition:"all 0.2s" }}>
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Personal */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:8, padding:"16px 20px", marginBottom:14 }}>
            <p style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)", marginBottom:14, paddingBottom:8, borderBottom:"2px solid var(--gold)", display:"inline-block" }}>👤 Personal Information</p>
            <div className="modal-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginTop:8 }}>
              <Field label="Full Name"       k="name" />
              <Field label="Father's Name"   k="fatherName" />
              <Field label="Mother's Name"   k="motherName" />
              <Field label="Religion"        k="religion" />
            </div>
          </div>

          {/* Contact */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:8, padding:"16px 20px", marginBottom:14 }}>
            <p style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)", marginBottom:14, paddingBottom:8, borderBottom:"2px solid var(--gold)", display:"inline-block" }}>📱 Contact Information</p>
            <div className="modal-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginTop:8 }}>
              <Field label="Email"           k="email" type="email" />
              <Field label="Mobile"          k="mobile" />
              <Field label="Father's Mobile" k="fatherMobile" />
              <Field label="Mother's Mobile" k="motherMobile" />
            </div>
          </div>

          {/* Address */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:8, padding:"16px 20px", marginBottom:14 }}>
            <p style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)", marginBottom:14, paddingBottom:8, borderBottom:"2px solid var(--gold)", display:"inline-block" }}>📍 Address</p>
            <div style={{ display:"flex", flexDirection:"column", gap:12, marginTop:8 }}>
              <Field label="Present Address"   k="presentAddress" />
              <Field label="Permanent Address" k="permanentAddress" />
            </div>
          </div>

          {/* Education */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:8, padding:"16px 20px", marginBottom:14 }}>
            <p style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)", marginBottom:14, paddingBottom:8, borderBottom:"2px solid var(--gold)", display:"inline-block" }}>📋 Education</p>
            <div className="modal-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginTop:8 }}>
              <Field label="SSC Roll"     k="sscRoll" />
              <Field label="SSC Reg."     k="sscReg" />
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--muted)" }}>SSC GPA</label>
                <select value={form.sscResult||""} onChange={e=>set("sscResult",e.target.value)} className="field-input" style={{cursor:"pointer"}}>
                  {["A+","A","A-","B+","B","B-","C+","C","C-","D","F"].map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
              <Field label="HSC Roll"     k="hscRoll" />
              <Field label="HSC Reg."     k="hscReg" />
              <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                <label style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--muted)" }}>HSC GPA</label>
                <select value={form.hscResult||""} onChange={e=>set("hscResult",e.target.value)} className="field-input" style={{cursor:"pointer"}}>
                  {["A+","A","A-","B+","B","B-","C+","C","C-","D","F"].map(g=><option key={g}>{g}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Dept */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:8, padding:"16px 20px", marginBottom:16 }}>
            <p style={{ fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)", marginBottom:14, paddingBottom:8, borderBottom:"2px solid var(--gold)", display:"inline-block" }}>🏛️ Department Preference</p>
            <div style={{ marginTop:8 }}>
              <label style={{ display:"block", fontSize:"0.67rem", fontWeight:700, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--muted)", marginBottom:6 }}>Subject / Department</label>
              <select value={form.subject||""} onChange={e=>set("subject",e.target.value)} className="field-input" style={{cursor:"pointer"}}>
                {["Computer Science & Engineering (CSE)","Electrical & Electronic Engineering (EEE)","Mechanical Engineering (ME)","Civil Engineering","Chemical Engineering","Textile Engineering"].map(d=><option key={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
            <button onClick={() => { onSave(form); onClose(); }}
              style={{ padding:"11px 28px", background:"#059669", color:"#fff", border:"2px solid #059669", borderRadius:2, fontFamily:"'Outfit',sans-serif", fontWeight:700, fontSize:"0.78rem", letterSpacing:"0.12em", textTransform:"uppercase", cursor:"pointer", transition:"all 0.2s" }}
              onMouseOver={e=>{e.currentTarget.style.background="#047857";e.currentTarget.style.borderColor="#047857";}}
              onMouseOut={e=>{e.currentTarget.style.background="#059669";e.currentTarget.style.borderColor="#059669";}}>
              💾 Save Changes
            </button>
            <button onClick={onClose}
              style={{ padding:"11px 22px", background:"transparent", color:"var(--muted)", border:"1.5px solid #e0dbd0", borderRadius:2, fontFamily:"'Outfit',sans-serif", cursor:"pointer" }}>
              Cancel
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Delete Confirm Modal ───────────────────────────────────────
function DeleteModal({ applicant, onClose, onConfirm }) {
  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      style={{ position:"fixed", inset:0, background:"rgba(10,22,40,0.65)", zIndex:600, display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(6px)", padding:20 }}
      onClick={onClose}>
      <motion.div initial={{ scale:0.9, y:20 }} animate={{ scale:1, y:0 }} exit={{ scale:0.9 }}
        onClick={e => e.stopPropagation()}
        style={{ background:"#fff", borderRadius:10, width:"100%", maxWidth:420, padding:"32px 30px", textAlign:"center", border:"1px solid #ebe8e0", boxShadow:"0 20px 60px rgba(10,22,40,0.2)" }}>
        <div style={{ width:60, height:60, borderRadius:"50%", background:"rgba(239,68,68,0.1)", border:"2px solid rgba(239,68,68,0.25)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.6rem", margin:"0 auto 18px" }}>🗑️</div>
        <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.4rem", fontWeight:700, color:"var(--navy)", fontStyle:"italic", marginBottom:8 }}>Are you sure?</h3>
        <p style={{ fontSize:"0.86rem", color:"var(--muted)", fontWeight:300, lineHeight:1.7, marginBottom:24 }}>
          Are you sure you want to delete this?
        </p>
        <div style={{ display:"flex", gap:10, justifyContent:"center" }}>
          <button onClick={() => { onConfirm(applicant.id); onClose(); }}
            style={{ padding:"10px 26px", background:"#dc2626", color:"#fff", border:"2px solid #dc2626", borderRadius:2, fontFamily:"'Outfit',sans-serif", fontWeight:700, fontSize:"0.78rem", letterSpacing:"0.1em", textTransform:"uppercase", cursor:"pointer" }}>
            Yes, Confirm
          </button>
          <button onClick={onClose}
            style={{ padding:"10px 22px", background:"transparent", color:"var(--muted)", border:"1.5px solid #e0dbd0", borderRadius:2, fontFamily:"'Outfit',sans-serif", cursor:"pointer" }}>
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────────────
export default function NewApplicant() {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";
  const [sidebarOpen,  setSidebarOpen]  = useState(false);
  const [applicants,   setApplicants]   = useState(SAMPLE_APPLICANTS);
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [viewItem,     setViewItem]     = useState(null);
  const [editItem,     setEditItem]     = useState(null);
  const [deleteItem,   setDeleteItem]   = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    adminApi
      .getApplicants()
      .then((items) => setApplicants(items.map(mapApplicant)))
      .catch(() => setApplicants([]));
  }, []);

  // ── Search & filter ──────────────────────────────────────────
  const filtered = applicants.filter(a => {
    const q = search.toLowerCase();
    const matchSearch = !search ||
      a.name.toLowerCase().includes(q) ||
      a.mobile.includes(q) ||
      a.email.toLowerCase().includes(q);
    const matchStatus = filterStatus === "All" || a.status === filterStatus;
    return matchSearch && matchStatus;
  });

  // ── Actions ──────────────────────────────────────────────────
  const handleSave = async (updated) => {
    try {
      const payload = {
        full_name: updated.name,
        father_name: updated.fatherName,
        mother_name: updated.motherName,
        religion: updated.religion,
        email: updated.email,
        mobile_no: updated.mobile,
        father_mobile_no: updated.fatherMobile,
        mother_mobile_no: updated.motherMobile,
        present_address: updated.presentAddress,
        permanent_address: updated.permanentAddress,
        ssc_roll: updated.sscRoll,
        ssc_reg: updated.sscReg,
        ssc_result: updated.sscResult,
        hsc_roll: updated.hscRoll,
        hsc_reg: updated.hscReg,
        hsc_result: updated.hscResult,
        preferred_department: updated.subject,
        status: updated.status,
      };
      const saved = await adminApi.updateApplicant(updated.id, payload);
      const mapped = mapApplicant(saved);
      setApplicants((prev) => prev.map((item) => (item.id === mapped.id ? mapped : item)));
    } catch {
      setApplicants((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    }
  };
  const handleDelete = async (id) => {
    try {
      await adminApi.deleteApplicant(id);
    } catch {
      // keep optimistic delete even if request fails
    }
    setApplicants(prev => prev.filter(a => a.id !== id));
    setSuccessMessage("Successfully deleted");
    setTimeout(() => setSuccessMessage(""), 1800);
  };

  // ── Summary counts ───────────────────────────────────────────
  const counts = STATUSES.reduce((acc, s) => {
    acc[s] = applicants.filter(a => a.status === s).length;
    return acc;
  }, {});

  return (
    <div style={{ display:"flex", minHeight:"100vh", fontFamily:"'Outfit',sans-serif", background:"#f4f2ed" }}>
      <style>{CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            onClick={() => setSidebarOpen(false)}
            style={{ position:"fixed", inset:0, background:"rgba(10,22,40,0.5)", zIndex:199, backdropFilter:"blur(2px)" }} />
        )}
      </AnimatePresence>

      <div className="main-content" style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column", minWidth:0 }}>

        {/* Topbar */}
        <div style={{ background:"#fff", borderBottom:"1px solid #ebe8e0", padding:"0 28px", height:58, display:"flex", alignItems:"center", justifyContent:"space-between", position:"sticky", top:0, zIndex:100 }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)}
              style={{ display:"none", background:"none", border:"none", cursor:"pointer", flexDirection:"column", gap:4 }}>
              <span style={{ display:"block", width:22, height:2, background:"var(--navy)" }} />
              <span style={{ display:"block", width:16, height:2, background:"var(--gold)" }} />
              <span style={{ display:"block", width:22, height:2, background:"var(--navy)" }} />
            </button>
            <span style={{ fontSize:"0.75rem", fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--muted)" }}>New Applicants</span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--navy)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.95rem", color:"var(--gold)" }}>👨🏻‍💻</div>
            <span style={{ fontSize:"0.8rem", fontWeight:500, color:"var(--navy)" }}>{adminUsername}</span>
          </div>
        </div>

        <main className="main-pad" style={{ flex:1, padding:"26px 28px", overflowY:"auto" }}>

          {/* Page title */}
          <div style={{ marginBottom:24 }}>
            <p style={{ fontSize:"0.7rem", fontWeight:600, letterSpacing:"0.22em", textTransform:"uppercase", color:"var(--gold)", marginBottom:6 }}>Applications</p>
            <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"1.9rem", fontWeight:700, color:"var(--navy)", fontStyle:"italic" }}>New Applicants</h2>
            <p style={{ fontSize:"0.84rem", color:"var(--muted)", fontWeight:300, marginTop:4 }}>
              View and manage applications submitted through the online admission form.
            </p>
          </div>

          {/* Summary cards */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:12, marginBottom:24 }}>
            {[
              { label:"Total",    value:applicants.length, color:"#3b82f6", icon:"📋" },
              { label:"Pending",  value:counts.Pending,    color:STATUS_COLORS.Pending.dot,  icon:"⏳" },
              { label:"Reviewed", value:counts.Reviewed,   color:STATUS_COLORS.Reviewed.dot, icon:"🔍" },
              { label:"Accepted", value:counts.Accepted,   color:STATUS_COLORS.Accepted.dot, icon:"✅" },
              { label:"Rejected", value:counts.Rejected,   color:STATUS_COLORS.Rejected.dot, icon:"❌" },
            ].map((s, i) => (
              <motion.div key={s.label}
                initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}
                style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:6, padding:"14px 16px", position:"relative", overflow:"hidden" }}
                whileHover={{ y:-2, boxShadow:"0 6px 20px rgba(10,22,40,0.08)" }}>
                <div style={{ position:"absolute", top:0, left:0, width:3, height:"100%", background:s.color, borderRadius:"6px 0 0 6px" }} />
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div>
                    <p style={{ fontSize:"0.63rem", fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--muted)", marginBottom:4 }}>{s.label}</p>
                    <p style={{ fontSize:"1.5rem", fontWeight:700, color:"var(--navy)", lineHeight:1 }}>{s.value}</p>
                  </div>
                  <span style={{ fontSize:"1.2rem", opacity:0.65 }}>{s.icon}</span>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Search + Filter */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:6, padding:"18px 20px", marginBottom:18 }}>
            <div style={{ display:"flex", gap:12, flexWrap:"wrap", alignItems:"center" }}>
              {/* Search */}
              <div style={{ position:"relative", flex:1, minWidth:220 }}>
                <span style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", color:"var(--muted)", fontSize:"0.9rem" }}>🔍</span>
                <input
                  placeholder="Search by name, mobile number or email..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ width:"100%", padding:"10px 13px 10px 34px", border:"1.5px solid #e0dbd0", borderRadius:2, fontSize:"0.85rem", fontFamily:"'Outfit',sans-serif", color:"var(--navy)", outline:"none", background:"#fff", transition:"border-color 0.2s" }}
                  onFocus={e => e.target.style.borderColor = "var(--gold)"}
                  onBlur={e => e.target.style.borderColor = "#e0dbd0"}
                />
              </div>
              {/* Status filter */}
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {["All", ...STATUSES].map(s => {
                  const active = filterStatus === s;
                  const sc = s !== "All" ? STATUS_COLORS[s] : null;
                  return (
                    <button key={s} onClick={() => setFilterStatus(s)}
                      style={{ padding:"7px 14px", borderRadius:4, fontFamily:"'Outfit',sans-serif", fontWeight:600, fontSize:"0.75rem", cursor:"pointer", transition:"all 0.2s", border: active ? `2px solid ${sc ? sc.text : "var(--navy)"}` : "1.5px solid #e0dbd0", background: active ? (sc ? sc.bg : "var(--navy)") : "#fff", color: active ? (sc ? sc.text : "#fff") : "var(--muted)" }}>
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Table */}
          <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:6, overflow:"hidden" }}>
            <div style={{ overflowX:"auto" }}>
              <table style={{ width:"100%", borderCollapse:"collapse", fontSize:"0.83rem" }}>
                <thead>
                  <tr style={{ background:"var(--navy)" }}>
                    {["#", "Name", "Mobile Number", "Email", "Department", "Applied On", "Status", "Actions"].map(h => (
                      <th key={h} style={{ padding:"12px 14px", textAlign:"left", fontSize:"0.65rem", fontWeight:600, letterSpacing:"0.12em", textTransform:"uppercase", color:"rgba(255,255,255,0.7)", whiteSpace:"nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding:"48px", textAlign:"center", color:"var(--muted)", fontSize:"0.88rem", fontWeight:300 }}>
                        <div style={{ fontSize:"2rem", marginBottom:10, opacity:0.4 }}>🔍</div>
                        No applicants found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((a, i) => {
                      const sc = STATUS_COLORS[a.status] || STATUS_COLORS.Pending;
                      return (
                        <motion.tr key={a.id}
                          initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:i*0.03 }}
                          style={{ borderTop:"1px solid #f0ede8", transition:"background 0.15s" }}
                          onMouseOver={e => e.currentTarget.style.background = "#fdfcfa"}
                          onMouseOut={e => e.currentTarget.style.background = "transparent"}>
                          <td style={{ padding:"12px 14px", color:"var(--muted)", fontSize:"0.75rem" }}>{i + 1}</td>
                          <td style={{ padding:"12px 14px" }}>
                            <div style={{ fontWeight:700, fontSize:"0.87rem", color:"var(--navy)" }}>{a.name}</div>
                            <div style={{ fontSize:"0.7rem", color:"var(--muted)", marginTop:1 }}>{a.id}</div>
                          </td>
                          <td style={{ padding:"12px 14px", color:"var(--navy)", fontSize:"0.84rem", whiteSpace:"nowrap" }}>{a.mobile}</td>
                          <td style={{ padding:"12px 14px", color:"var(--muted)", fontSize:"0.81rem", whiteSpace:"nowrap" }}>{a.email}</td>
                          <td style={{ padding:"12px 14px", fontSize:"0.79rem", color:"var(--muted)", maxWidth:160, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.subject}</td>
                          <td style={{ padding:"12px 14px", color:"var(--muted)", fontSize:"0.79rem", whiteSpace:"nowrap" }}>{a.appliedAt}</td>
                          <td style={{ padding:"12px 14px", whiteSpace:"nowrap" }}>
                            <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:100, fontSize:"0.7rem", fontWeight:700, background:sc.bg, color:sc.text }}>
                              <span style={{ width:5, height:5, borderRadius:"50%", background:sc.dot, display:"inline-block" }} />
                              {a.status}
                            </span>
                          </td>
                          <td style={{ padding:"12px 14px", whiteSpace:"nowrap" }}>
                            <button onClick={() => setViewItem(a)}
                              style={{ marginRight:5, padding:"4px 10px", fontSize:"0.7rem", fontWeight:600, background:"rgba(59,130,246,0.08)", color:"#2563eb", border:"1px solid rgba(59,130,246,0.25)", borderRadius:2, cursor:"pointer", fontFamily:"'Outfit',sans-serif" }}>
                              View
                            </button>
                            <button onClick={() => setEditItem(a)}
                              style={{ marginRight:5, padding:"4px 10px", fontSize:"0.7rem", fontWeight:600, background:"rgba(201,168,76,0.1)", color:"var(--gold)", border:"1px solid rgba(201,168,76,0.3)", borderRadius:2, cursor:"pointer", fontFamily:"'Outfit',sans-serif" }}>
                              Edit
                            </button>
                            <button onClick={() => setDeleteItem(a)}
                              style={{ padding:"4px 10px", fontSize:"0.7rem", fontWeight:600, background:"rgba(239,68,68,0.08)", color:"#dc2626", border:"1px solid rgba(239,68,68,0.2)", borderRadius:2, cursor:"pointer", fontFamily:"'Outfit',sans-serif" }}>
                              Delete
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            {filtered.length > 0 && (
              <div style={{ padding:"10px 16px", borderTop:"1px solid #f0ede8", fontSize:"0.74rem", color:"var(--muted)", fontWeight:300 }}>
                Showing {filtered.length} of {applicants.length} applicant{applicants.length !== 1 ? "s" : ""}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {viewItem   && <ViewModal   applicant={viewItem}   onClose={() => setViewItem(null)} />}
      </AnimatePresence>
      <AnimatePresence>
        {editItem   && <EditModal   applicant={editItem}   onClose={() => setEditItem(null)}   onSave={handleSave} />}
      </AnimatePresence>
      <AnimatePresence>
        {deleteItem && <DeleteModal applicant={deleteItem} onClose={() => setDeleteItem(null)} onConfirm={handleDelete} />}
      </AnimatePresence>
      <AnimatePresence>{successMessage && <SuccessToast message={successMessage} />}</AnimatePresence>
    </div>
  );
}
