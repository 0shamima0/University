import { Link } from "react-router-dom";

const NAV_ITEMS = [
  { key: "home", label: "Home", to: "/" },
  { key: "notice", label: "Notice", to: "/notices" },
  { key: "result", label: "Result", to: "/results" },
  { key: "student", label: "Student", to: "/student-login" },
  { key: "admin", label: "Admin", to: "/admin-login" },
];

export default function Footer() {
  return (
    <footer style={{ background: "#060e1c", padding: "36px 28px 24px" }}>
      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 20,
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          paddingBottom: 24,
          marginBottom: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img
            src="/images/logo.png"
            alt="CIET"
            style={{ height: 38, opacity: 0.95 }}
          />
          <div
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: "#fff",
              fontSize: "0.9rem",
            }}
          >
            CIET
          </div>
        </div>

        <nav style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: "0.72rem",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: "rgba(255,255,255,0.4)",
                textDecoration: "none",
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div
        style={{
          maxWidth: 1100,
          margin: "0 auto",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <p
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: "0.78rem",
            color: "rgba(255,255,255,0.28)",
            fontWeight: 300,
          }}
        >
          © 2026 Chittagong Institute of Engineering & Technology. All rights reserved.
        </p>
        <p
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: "0.72rem",
            color: "var(--gold, #c9a84c)",
            fontWeight: 300,
            opacity: 0.65,
          }}
        >
          Hathazari, Chattogram, Bangladesh
        </p>
      </div>
    </footer>
  );
}
