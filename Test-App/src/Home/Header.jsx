import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";

const NAV_ITEMS = [
  { key: "home", label: "Home", to: "/" },
  { key: "notice", label: "Notice", to: "/notices" },
  { key: "result", label: "Result", to: "/results" },
  { key: "student", label: "Student", to: "/student-login" },
  { key: "admin", label: "Admin", to: "/admin-login" },
];

const drawerLinkStyle = {
  fontFamily: "'Outfit', sans-serif",
  fontWeight: 500,
  fontSize: "0.85rem",
  letterSpacing: "0.2em",
  textTransform: "uppercase",
  color: "#fff",
  textDecoration: "none",
};

export default function Header({ activePage = "home" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;0,700;1,400&family=Outfit:wght@300;400;500;600;700&display=swap');

        .site-header-hamburger {
          background: none;
          border: none;
          cursor: pointer;
          display: none;
          flex-direction: column;
          gap: 5px;
          padding: 4px;
        }

        .site-header-desktop-nav {
          display: flex;
          gap: 32px;
          align-items: center;
        }

        .site-header-nav-link {
          font-family: 'Outfit', sans-serif;
          font-weight: 500;
          font-size: 0.82rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--navy, #0a1628);
          text-decoration: none;
          position: relative;
          padding-bottom: 3px;
          transition: color 0.3s ease;
        }

        .site-header-nav-link::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          width: 0;
          height: 2px;
          background: var(--gold, #c9a84c);
          transition: width 0.3s ease;
        }

        .site-header-nav-link:hover,
        .site-header-nav-link.active {
          color: var(--gold, #c9a84c);
        }

        .site-header-nav-link:hover::after,
        .site-header-nav-link.active::after {
          width: 100%;
        }

        .site-header-apply {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: var(--gold, #c9a84c);
          color: var(--navy, #0a1628);
          font-family: 'Outfit', sans-serif;
          font-weight: 700;
          font-size: 0.75rem;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          padding: 10px 22px;
          border: 2px solid var(--gold, #c9a84c);
          cursor: pointer;
          text-decoration: none;
          transition: all 0.3s ease;
          border-radius: 2px;
        }

        .site-header-apply:hover {
          background: transparent;
          color: var(--gold, #c9a84c);
        }

        .site-header-drawer-link.active {
          color: var(--gold, #c9a84c);
        }

        @media (max-width: 1023px) {
          .site-header-hamburger {
            display: flex !important;
          }

          .site-header-desktop-nav,
          .site-header-apply {
            display: none !important;
          }
        }
      `}</style>

      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: scrolled ? "rgba(255,255,255,0.97)" : "rgba(255,255,255,0.95)",
          backdropFilter: "blur(12px)",
          borderBottom: "1px solid rgba(201,168,76,0.2)",
          boxShadow: scrolled ? "0 1px 20px rgba(10,22,40,0.10)" : "none",
          transition: "background 0.3s ease, box-shadow 0.3s ease",
          padding: "13px 0",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            padding: "0 28px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 20,
          }}
        >
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              textDecoration: "none",
            }}
          >
            <img
              src="/images/logo.png"
              alt="CIET"
              style={{ height: 52, width: "auto", objectFit: "contain" }}
            />
            <div>
              <div
                style={{
                  fontFamily: "'Outfit', sans-serif",
                  fontWeight: 700,
                  fontSize: "1.05rem",
                  letterSpacing: "0.1em",
                  color: "var(--navy, #0a1628)",
                }}
              >
                CIET
              </div>
              <div
                style={{
                  fontFamily: "'Outfit', sans-serif",
                  fontWeight: 300,
                  fontSize: "0.6rem",
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: "var(--gold, #c9a84c)",
                }}
              >
                Est. 2000
              </div>
            </div>
          </Link>

          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <nav className="site-header-desktop-nav">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.key}
                  to={item.to}
                  className={`site-header-nav-link${activePage === item.key ? " active" : ""}`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <Link to="/apply" className="site-header-apply">
              Apply Now
            </Link>

            <button
              type="button"
              className="site-header-hamburger"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <span
                style={{
                  display: "block",
                  width: 24,
                  height: 2,
                  background: "var(--navy, #0a1628)",
                }}
              />
              <span
                style={{
                  display: "block",
                  width: 16,
                  height: 2,
                  background: "var(--gold, #c9a84c)",
                }}
              />
              <span
                style={{
                  display: "block",
                  width: 24,
                  height: 2,
                  background: "var(--navy, #0a1628)",
                }}
              />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(10,22,40,0.6)",
                zIndex: 200,
                backdropFilter: "blur(4px)",
              }}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.32 }}
              style={{
                position: "fixed",
                top: 0,
                right: 0,
                height: "100%",
                width: 280,
                background: "var(--navy, #0a1628)",
                zIndex: 300,
                padding: 36,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--gold, #c9a84c)",
                  fontSize: "1.4rem",
                  cursor: "pointer",
                  display: "block",
                  marginLeft: "auto",
                  marginBottom: 40,
                }}
              >
                ×
              </button>

              <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
                {NAV_ITEMS.map((item, index) => (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.07 }}
                  >
                    <Link
                      to={item.to}
                      onClick={() => setMenuOpen(false)}
                      className={`site-header-drawer-link${activePage === item.key ? " active" : ""}`}
                      style={drawerLinkStyle}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                ))}

                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: NAV_ITEMS.length * 0.07 }}
                  style={{ marginTop: 8 }}
                >
                  <Link
                    to="/apply"
                    onClick={() => setMenuOpen(false)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: "100%",
                      padding: "12px 18px",
                      background: "var(--gold, #c9a84c)",
                      color: "var(--navy, #0a1628)",
                      textDecoration: "none",
                      fontFamily: "'Outfit', sans-serif",
                      fontWeight: 700,
                      fontSize: "0.78rem",
                      letterSpacing: "0.15em",
                      textTransform: "uppercase",
                      borderRadius: 2,
                    }}
                  >
                    Apply Now
                  </Link>
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}