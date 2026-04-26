import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi } from "../lib/api";
import { buildAdminDashboardStats } from "../lib/mappers";
import { getAdminSessionCache } from "../lib/session";

const DEPT_COLORS = {
  CSE:"#3b82f6", EEE:"#f59e0b", ME:"#8b5cf6",
  Civil:"#10b981", Chemical:"#ef4444", Textile:"#06b6d4"
};

const DEPT_EMOJIS = {
  ME: "⚙️",
  EEE: "💡",
  Civil: "🏗️",
  CSE: "💻",
  Chemical: "🔬",
  Textile: "🥻",
};

const QUICK_LINKS = [
  { key:"new-applicants",  label:"New Applicant",      icon:"🆕",  desc:"Manage and track new application records.",          color:"#f97316", href:"/new-applicants" },
  { key:"add-student",     label:"Add New Student",     icon:"＋",  desc:"Enrol a new student into the system.",              color:"#3b82f6", href:"/add-new-student" },
  { key:"manage-students", label:"Manage Students",     icon:"👥",  desc:"View, edit and manage all student records.",        color:"#10b981", href:"/manage-students" },
  { key:"manage-notices",  label:"Manage Notices",      icon:"📢",  desc:"Publish and manage official notices.",              color:"#c9a84c", href:"/manage-notices" },
  { key:"manage-routine",  label:"Manage Routine",      icon:"📅",  desc:"Upload class routines for each department.",        color:"#8b5cf6", href:"/manage-routine" },
  { key:"manage-results",  label:"Manage Results",      icon:"📊",  desc:"Upload mid-term and semester final results.",       color:"#ef4444", href:"/manage-results" },
  { key:"manage-fees",     label:"Manage Tuition Fees", icon:"💳",  desc:"Manage and track tuition fee payment records.",     color:"#06b6d4", href:"/manage-fees" },
];

const CSS = `
  ${ADMIN_SHELL_CSS}

  .quick-card{background:#fff;border:1px solid #ebe8e0;border-radius:8px;padding:22px 20px;cursor:pointer;transition:all 0.28s;position:relative;overflow:hidden;text-decoration:none;display:block;}
  .quick-card:hover{transform:translateY(-4px);box-shadow:0 16px 40px rgba(10,22,40,0.11);border-color:var(--gold);}
  .quick-card::after{content:'';position:absolute;bottom:0;left:0;right:0;height:3px;transform:scaleX(0);transform-origin:left;transition:transform 0.28s;}
  .quick-card:hover::after{transform:scaleX(1);}

  .stat-card{background:#fff;border:1px solid #ebe8e0;border-radius:6px;padding:20px 22px;position:relative;overflow:hidden;}
  .admin-topbar{background:#fff;border-bottom:1px solid #ebe8e0;padding:0 28px;height:58px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:100;gap:14px;}
  .admin-topbar-right{display:flex;align-items:center;gap:10px;}
  .admin-dashboard-main{flex:1;padding:26px 28px;overflow-y:auto;}
  .dashboard-heading{margin-bottom:28px;}
  .stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:30px;}
  .departments-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;margin-top:10px;}
  .quick-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:28px;}

  @media(max-width:1024px){
    .departments-grid{grid-template-columns:repeat(3,1fr);}
    .quick-grid{grid-template-columns:repeat(2,1fr);}
  }
  @media(max-width:768px){
    .admin-topbar{padding:0 14px;height:auto;min-height:58px;flex-wrap:wrap;}
    .admin-topbar-right{width:100%;justify-content:space-between;padding:0 0 10px;}
    .dashboard-heading{margin-bottom:22px;}
    .stats-grid{grid-template-columns:1fr;}
    .departments-grid{grid-template-columns:repeat(2,1fr);}
  }
  @media(max-width:640px){
    .main-pad{padding:16px !important;}
    .admin-dashboard-main{padding:16px 14px !important;}
    .quick-grid{grid-template-columns:1fr !important;}
    .admin-topbar-right span:first-child{font-size:0.68rem !important;}
  }
  @media(max-width:420px){
    .admin-topbar-right{align-items:flex-start;gap:8px;flex-direction:column;}
    .departments-grid{grid-template-columns:1fr;}
  }
`;

// ── Sidebar ────────────────────────────────────────────────────
function Sidebar({ active, sidebarOpen, setSidebarOpen }) {
  return <AdminNav active={active} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function Topbar({ setSidebarOpen }) {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";

  return (
    <div className="admin-topbar">
      <div style={{ display:"flex", alignItems:"center", gap:14 }}>
        <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)}
          style={{ display:"none", background:"none", border:"none", cursor:"pointer", flexDirection:"column", gap:4, padding:4 }}>
          <span style={{ display:"block", width:22, height:2, background:"var(--navy)" }}></span>
          <span style={{ display:"block", width:16, height:2, background:"var(--gold)" }}></span>
          <span style={{ display:"block", width:22, height:2, background:"var(--navy)" }}></span>
        </button>
        <span style={{ fontSize:"0.75rem", fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", color:"var(--muted)" }}>Admin Dashboard</span>
      </div>
      <div className="admin-topbar-right">
        <span style={{ fontSize:"0.73rem", fontWeight:300, color:"var(--muted)", display:"flex", alignItems:"center", gap:5 }}>
          <span>📅</span>{new Date().toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" })}
        </span>
        <div style={{ width:1, height:20, background:"#e0dbd0" }} />
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div style={{ width:28, height:28, borderRadius:"50%", background:"var(--navy)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:"0.95rem", color:"var(--gold)" }}>👨🏻‍💻</div>
          <span style={{ fontSize:"0.8rem", fontWeight:500, color:"var(--navy)" }}>{adminUsername}</span>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard Home ─────────────────────────────────────────────
function DashboardHome() {
  const [stats, setStats] = useState([]);

  useEffect(() => {
    adminApi
      .dashboard()
      .then((data) => setStats(buildAdminDashboardStats(data)))
      .catch(() => setStats([]));
  }, []);

  return (
    <div>
      {/* Welcome heading */}
      <div className="dashboard-heading">
        <p style={{ fontSize:"0.7rem", fontWeight:600, letterSpacing:"0.22em", textTransform:"uppercase", color:"var(--gold)", marginBottom:7 }}>Welcome Back</p>
        <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"2rem", fontWeight:700, color:"var(--navy)", fontStyle:"italic", lineHeight:1.2 }}>
          Admin Control Panel 🛡️
        </h2>
        <p style={{ fontSize:"0.85rem", color:"var(--muted)", fontWeight:300, marginTop:5 }}>
          CIET Student Management System — Manage all academic operations from here.
        </p>
      </div>

      {/* Stats */}
      {stats.length > 0 ? (
        <div className="stats-grid">
          {stats.map((s, i) => (
            <motion.div key={i} className="stat-card"
              initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.07 }}
              whileHover={{ y:-2, boxShadow:"0 8px 24px rgba(10,22,40,0.09)" }}>
              <div style={{ position:"absolute", top:0, left:0, width:3, height:"100%", background:s.color, borderRadius:"6px 0 0 6px" }} />
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div>
                  <p style={{ fontSize:"0.64rem", fontWeight:600, letterSpacing:"0.12em", textTransform:"uppercase", color:"var(--muted)", marginBottom:6 }}>{s.label}</p>
                  <p style={{ fontSize:"1.6rem", fontWeight:700, color:"var(--navy)", lineHeight:1, marginBottom:4 }}>{s.value}</p>
                  <p style={{ fontSize:"0.72rem", color:"var(--muted)", fontWeight:300 }}>{s.change}</p>
                </div>
                <span style={{ fontSize:"1.5rem", opacity:0.65 }}>{s.icon}</span>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div style={{ background:"#fff", border:"1px dashed #e0dbd0", borderRadius:6, padding:"28px 24px", marginBottom:30, textAlign:"center" }}>
          <p style={{ fontSize:"0.84rem", color:"var(--muted)", fontWeight:300 }}>
            Dashboard statistics will appear here after backend data is connected.
          </p>
        </div>
      )}

      {/* Departments overview */}
      <div style={{ background:"#fff", border:"1px solid #ebe8e0", borderRadius:6, padding:"20px 24px", marginBottom:24 }}>
        <p style={{ fontSize:"0.68rem", fontWeight:700, letterSpacing:"0.14em", textTransform:"uppercase", color:"var(--navy)", marginBottom:16, paddingBottom:10, borderBottom:"2px solid var(--gold)", display:"inline-block" }}>Departments</p>
        <div className="departments-grid">
          {Object.entries(DEPT_COLORS).map(([dept, color], i) => (
            <motion.div key={dept}
              initial={{ opacity:0, scale:0.92 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.1+i*0.06 }}
              style={{ background:`${color}10`, border:`2px solid ${color}30`, borderRadius:8, padding:"14px 10px", textAlign:"center", cursor:"default" }}
              whileHover={{ scale:1.04, borderColor:color }}>
              <div style={{ fontSize:"1.4rem", marginBottom:6 }}>{DEPT_EMOJIS[dept] || "🏛️"}</div>
              <p style={{ fontWeight:700, fontSize:"0.85rem", color, marginBottom:2 }}>{dept}</p>
              <p style={{ fontSize:"0.64rem", color:"var(--muted)", fontWeight:300 }}>Department</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Quick Access */}
      <p style={{ fontSize:"0.7rem", fontWeight:600, letterSpacing:"0.18em", textTransform:"uppercase", color:"var(--navy)", marginBottom:14 }}>Quick Access</p>
      <div className="quick-grid">
        {QUICK_LINKS.map((f, i) => (
          <motion.a key={f.key} href={f.href} className="quick-card"
            initial={{ opacity:0, y:16 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1+i*0.07 }}
            style={{ textDecoration:"none" }}>
            <div style={{ position:"absolute", top:0, left:0, right:0, height:3, background:`linear-gradient(90deg,${f.color},${f.color}88)`, borderRadius:"8px 8px 0 0" }} />
            <div style={{ width:44, height:44, borderRadius:10, background:`${f.color}15`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.4rem", marginBottom:12 }}>
              {f.icon}
            </div>
            <h3 style={{ fontWeight:700, fontSize:"0.92rem", color:"var(--navy)", marginBottom:6 }}>{f.label}</h3>
            <p style={{ fontSize:"0.78rem", color:"var(--muted)", fontWeight:300, lineHeight:1.6 }}>{f.desc}</p>
            <div style={{ marginTop:12, display:"flex", alignItems:"center", gap:5, color:f.color, fontSize:"0.74rem", fontWeight:700, letterSpacing:"0.06em" }}>
              Open <span style={{ fontSize:"0.9rem" }}>→</span>
            </div>
          </motion.a>
        ))}
      </div>
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────────────
export default function AdminDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div style={{ display:"flex", minHeight:"100vh", fontFamily:"'Outfit',sans-serif", background:"#f4f2ed" }}>
      <style>{CSS}</style>

      <Sidebar active="dashboard" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            onClick={() => setSidebarOpen(false)}
            style={{ position:"fixed", inset:0, background:"rgba(10,22,40,0.5)", zIndex:199, backdropFilter:"blur(2px)" }} />
        )}
      </AnimatePresence>

      <div className="main-content" style={{ marginLeft:"var(--sidebar-w)", flex:1, display:"flex", flexDirection:"column", minHeight:"100vh", minWidth:0 }}>
        <Topbar setSidebarOpen={setSidebarOpen} />
        <main className="main-pad admin-dashboard-main">
          <AnimatePresence mode="wait">
            <motion.div
              initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
              exit={{ opacity:0, y:-8 }} transition={{ duration:0.2 }}>
              <DashboardHome />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
