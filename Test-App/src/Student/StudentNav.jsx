import { useNavigate } from "react-router-dom";

import { studentApi } from "../lib/api";
import { clearStudentSessionCache } from "../lib/session";

export const STUDENT_NAV_ITEMS = [
  { key: "overview", label: "Overview", icon: "⊞", path: "/student" },
  { key: "result", label: "Result", icon: "📊", path: "/student/result" },
  { key: "routine", label: "Routine", icon: "📅", path: "/student/routine" },
  { key: "profile", label: "Profile", icon: "👤", path: "/student/profile" },
  { key: "fees", label: "Tuition Fee", icon: "💳", path: "/student/fees" },
];

export const STUDENT_NAV_CSS = `
  .s-nav{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:4px;cursor:pointer;transition:all 0.2s;font-size:0.82rem;font-weight:500;color:rgba(255,255,255,0.55);text-decoration:none;border:none;background:none;width:100%;text-align:left;font-family:'Outfit',sans-serif;letter-spacing:0.02em;}
  .s-nav:hover{color:#fff;background:rgba(255,255,255,0.07);}
  .s-nav.active{color:var(--navy);background:var(--gold);font-weight:600;}
  .s-nav-icon{font-size:1rem;flex-shrink:0;width:20px;text-align:center;opacity:0.75;}
  .s-nav.active .s-nav-icon{opacity:1;}

  @media(max-width:900px){
    .s-sidebar{transform:translateX(-100%) !important;}
    .s-sidebar.open{transform:translateX(0) !important;}
    .s-main{margin-left:0 !important;}
    .s-topbar-btn{display:flex !important;}
  }
`;

export default function StudentNav({
  active,
  sidebarOpen,
  setSidebarOpen,
  student,
  deptColors,
  feeSemesters,
  footerPath = "/",
  footerLabel = "Back to Home",
}) {
  const navigate = useNavigate();
  const safeStudent = student || {};
  const studentName = safeStudent.name || "Student";
  const studentId = safeStudent.id || "Not loaded";
  const studentDept = safeStudent.dept || "Not set";
  const studentSemester = safeStudent.semester || "Not set";
  const deptColor = deptColors?.[safeStudent.dept] || "#3b82f6";
  const unpaidCount = feeSemesters
    ? Object.values(feeSemesters).filter((semester) => !semester?.paid).length
    : 0;

  const handleNavigate = (path) => {
    navigate(path);
    setSidebarOpen?.(false);
  };

  const handleLogout = async () => {
    try {
      await studentApi.logout();
    } catch {
      // ignore logout transport errors and clear local state anyway
    } finally {
      clearStudentSessionCache();
      navigate("/student-login", { replace: true });
      window.location.reload();
    }
  };

  return (
    <aside
      className={`s-sidebar ${sidebarOpen ? "open" : ""}`}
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
      <div style={{ padding: "20px 18px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          <img
            src="/images/logo.png"
            alt="CIET"
            style={{ height: 38, objectFit: "contain", opacity: 0.88 }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: "0.92rem", letterSpacing: "0.1em", color: "#fff" }}>CIET</div>
            <div style={{ fontSize: "0.58rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold)" }}>
              Student Portal
            </div>
          </div>
        </div>
      </div>

      <div style={{ padding: "16px 18px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11, marginBottom: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              background: `${deptColor}25`,
              border: `2px solid ${deptColor}50`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "'Cormorant Garamond',serif",
              fontSize: "1.1rem",
              fontWeight: 700,
              color: "var(--gold)",
              flexShrink: 0,
            }}
          >
            {studentName.charAt(0)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 600,
                fontSize: "0.84rem",
                color: "#fff",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {studentName}
            </div>
            <div style={{ fontSize: "0.62rem", color: "rgba(255,255,255,0.4)", marginTop: 1 }}>{studentId}</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <span
            style={{
              padding: "2px 8px",
              background: `${deptColor}25`,
              color: "var(--gold)",
              borderRadius: 100,
              fontSize: "0.64rem",
              fontWeight: 700,
            }}
          >
            {studentDept}
          </span>
          <span
            style={{
              padding: "2px 8px",
              background: "rgba(255,255,255,0.08)",
              color: "rgba(255,255,255,0.55)",
              borderRadius: 100,
              fontSize: "0.64rem",
            }}
          >
            {studentSemester}
          </span>
        </div>
      </div>

      <nav style={{ padding: "12px 10px", flex: 1 }}>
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

        {STUDENT_NAV_ITEMS.map((item) => (
          <button
            key={item.key}
            className={`s-nav ${active === item.key ? "active" : ""}`}
            onClick={() => handleNavigate(item.path)}
          >
            <span className="s-nav-icon">{item.icon}</span>
            {item.label}
            {item.key === "fees" && unpaidCount > 0 && (
              <span
                style={{
                  marginLeft: "auto",
                  padding: "1px 6px",
                  background: "rgba(239,68,68,0.3)",
                  color: "#fca5a5",
                  borderRadius: 100,
                  fontSize: "0.62rem",
                  fontWeight: 700,
                }}
              >
                {unpaidCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        <button
          onClick={() => handleNavigate(footerPath)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 7,
            fontSize: "0.72rem",
            color: "rgba(255,255,255,0.38)",
            background: "none",
            border: "none",
            textDecoration: "none",
            marginBottom: 8,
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
            fontSize: "0.68rem",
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
