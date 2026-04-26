import { useNavigate } from "react-router-dom";

import { adminApi } from "../lib/api";
import { clearAdminSessionCache, getAdminSessionCache } from "../lib/session";

export const ADMIN_SHELL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400;1,700&family=Outfit:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  :root{--navy:#0a1628;--gold:#c9a84c;--gold-light:#e8c96d;--cream:#f8f6f1;--muted:#7a7a8a;--sidebar-w:248px;}
  ::-webkit-scrollbar{width:4px;height:4px;}
  ::-webkit-scrollbar-thumb{background:rgba(201,168,76,0.3);border-radius:2px;}
  .nav-item{display:flex;align-items:center;gap:10px;padding:9px 14px;border-radius:3px;cursor:pointer;transition:all 0.2s;font-size:0.81rem;font-weight:500;color:rgba(255,255,255,0.55);text-decoration:none;border:none;background:none;width:100%;text-align:left;font-family:'Outfit',sans-serif;letter-spacing:0.02em;}
  .nav-item:hover{color:#fff;background:rgba(255,255,255,0.06);}
  .nav-item.active{color:var(--navy);background:var(--gold);font-weight:600;}
  .nav-icon{font-size:0.95rem;opacity:0.7;flex-shrink:0;width:20px;text-align:center;}
  .nav-item.active .nav-icon{opacity:1;}
  @media(max-width:900px){
    .sidebar{transform:translateX(-100%) !important;}
    .sidebar.open{transform:translateX(0) !important;}
    .main-content{margin-left:0 !important;}
    .topbar-menu-btn{display:flex !important;}
  }
`;

const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: "⊞", path: "/admin" },
  { key: "new-applicants", label: "New Applicants", icon: "📋", path: "/new-applicants" },
  { key: "add-student", label: "Add New Student", icon: "＋", path: "/add-new-student" },
  { key: "manage-students", label: "Manage Students", icon: "👥", path: "/manage-students" },
  { key: "manage-notices", label: "Manage Notices", icon: "📢", path: "/manage-notices" },
  { key: "manage-routine", label: "Manage Routine", icon: "📅", path: "/manage-routine" },
  { key: "manage-results", label: "Manage Results", icon: "📊", path: "/manage-results" },
  { key: "manage-fees", label: "Manage Tuition Fees", icon: "💳", path: "/manage-fees" },
];

export default function AdminNav({
  active,
  sidebarOpen,
  setSidebarOpen,
  footerPath = "/",
  footerLabel = "Back to Home",
}) {
  const navigate = useNavigate();
  const session = getAdminSessionCache();
  const adminName = session?.admin?.full_name || "Admin";
  const adminEmail = session?.admin?.email || "admin@ciet.edu.bd";

  const handleNavigate = (path) => {
    navigate(path);
    setSidebarOpen?.(false);
  };

  const handleLogout = async () => {
    try {
      await adminApi.logout();
    } catch {
      // ignore logout transport errors and clear local state anyway
    } finally {
      clearAdminSessionCache();
      navigate("/admin-login", { replace: true });
      window.location.reload();
    }
  };

  return (
    <aside
      className={`sidebar ${sidebarOpen ? "open" : ""}`}
      style={{
        width: "var(--sidebar-w)",
        background: "var(--navy)",
        position: "fixed",
        top: 0,
        left: 0,
        height: "100vh",
        zIndex: 200,
        display: "flex",
        flexDirection: "column",
        overflowY: "auto",
        transition: "transform 0.3s ease",
      }}
    >
      <div style={{ padding: "22px 20px 18px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img
            src="/images/logo.png"
            alt="CIET"
            style={{ height: 40, objectFit: "contain", opacity: 0.88 }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.95rem", letterSpacing: "0.1em", color: "#fff" }}>CIET</div>
            <div style={{ fontSize: "0.6rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold)" }}>
              Admin Panel
            </div>
          </div>
        </div>
      </div>

      <nav style={{ padding: "14px 12px", flex: 1 }}>
        <p
          style={{
            fontSize: "0.58rem",
            fontWeight: 700,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.22)",
            padding: "0 6px",
            marginBottom: 6,
          }}
        >
          Navigation
        </p>

        {NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`nav-item ${active === item.key ? "active" : ""}`}
            onClick={() => handleNavigate(item.path)}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      <div style={{ padding: "14px 18px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "rgba(201,168,76,0.2)",
              border: "2px solid rgba(201,168,76,0.4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--gold)",
              fontWeight: 700,
              fontSize: "0.85rem",
            }}
          >
            A
          </div>
          <div>
            <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "#fff" }}>{adminName}</div>
            <div style={{ fontSize: "0.62rem", color: "rgba(255,255,255,0.35)" }}>{adminEmail}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleNavigate(footerPath)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: "0.71rem",
            color: "rgba(255,255,255,0.35)",
            textDecoration: "none",
            marginBottom: 8,
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
            fontFamily: "'Outfit',sans-serif",
          }}
        >
          ← {footerLabel}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          style={{
            width: "100%",
            padding: "8px",
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.2)",
            borderRadius: 3,
            color: "#fc8080",
            fontFamily: "'Outfit',sans-serif",
            fontWeight: 600,
            fontSize: "0.7rem",
            textTransform: "uppercase",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>
    </aside>
  );
}
