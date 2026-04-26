import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";

import { adminApi } from "../lib/api";
import { saveAdminSession } from "../lib/session";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.username || !formData.password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    try {
      const data = await adminApi.login({
        identifier: formData.username,
        password: formData.password,
      });
      saveAdminSession(data);
      navigate("/admin", { replace: true });
      window.location.reload();
    } catch (err) {
      setError(err.message || "Invalid credentials. Access denied.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", fontFamily: "'Outfit', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400;1,700&family=Outfit:wght@300;400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }
        :root {
          --navy: #0a1628;
          --navy-mid: #122040;
          --gold: #c9a84c;
          --gold-light: #e8c96d;
          --cream: #f8f6f1;
          --text-muted: #7a7a8a;
          --admin-dark: #080f1e;
          --admin-panel: #0e1a30;
        }

        .admin-input {
          width: 100%;
          padding: 14px 18px;
          background: rgba(255,255,255,0.05);
          border: 1.5px solid rgba(201,168,76,0.2);
          font-family: 'Outfit', sans-serif;
          font-size: 0.92rem;
          color: #fff;
          outline: none;
          transition: border-color 0.25s, box-shadow 0.25s, background 0.25s;
          border-radius: 2px;
        }
        .admin-input::placeholder { color: rgba(255,255,255,0.25); }
        .admin-input:focus {
          border-color: var(--gold);
          background: rgba(255,255,255,0.09);
          box-shadow: 0 0 0 3px rgba(201,168,76,0.1);
        }

        .btn-admin-submit {
          width: 100%;
          padding: 15px;
          background: var(--gold);
          color: var(--navy);
          font-family: 'Outfit', sans-serif;
          font-weight: 700;
          font-size: 0.82rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          border: 2px solid var(--gold);
          cursor: pointer;
          border-radius: 2px;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }
        .btn-admin-submit:hover:not(:disabled) {
          background: transparent;
          color: var(--gold);
        }
        .btn-admin-submit:disabled { opacity: 0.6; cursor: not-allowed; }

        .eye-btn-dark {
          position: absolute;
          right: 14px; top: 50%;
          transform: translateY(-50%);
          background: none; border: none;
          cursor: pointer;
          color: rgba(255,255,255,0.4);
          font-size: 1rem; padding: 4px;
          transition: color 0.2s;
        }
        .eye-btn-dark:hover { color: var(--gold); }

        .admin-bg {
          background: var(--admin-dark);
          position: relative;
          overflow: hidden;
        }
        .admin-bg::before {
          content: '';
          position: absolute;
          top: -30%;
          right: -10%;
          width: 70%;
          height: 160%;
          background: rgba(201,168,76,0.04);
          transform: rotate(-12deg);
          pointer-events: none;
        }

        .hex-pattern {
          position: absolute;
          inset: 0;
          background-image: radial-gradient(circle, rgba(201,168,76,0.08) 1px, transparent 1px);
          background-size: 32px 32px;
          opacity: 0.5;
        }

        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
        }

        .security-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 14px;
          background: rgba(201,168,76,0.1);
          border: 1px solid rgba(201,168,76,0.3);
          border-radius: 100px;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var(--gold);
        }

        .info-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 0;
          border-bottom: 1px solid rgba(201,168,76,0.1);
          font-size: 0.82rem;
          font-weight: 300;
          color: rgba(255,255,255,0.55);
        }
        .info-row:last-child { border-bottom: none; }
        .info-icon {
          width: 32px; height: 32px;
          background: rgba(201,168,76,0.1);
          display: flex; align-items: center; justify-content: center;
          font-size: 0.9rem;
          flex-shrink: 0;
          border-radius: 4px;
        }

        /* ── Layout ── */
        .admin-layout {
          display: flex;
          width: 100%;
          min-height: 100vh;
        }

        .admin-left {
          width: 55%;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 60px 48px;
          position: relative;
        }

        .admin-right {
          width: 45%;
          background: linear-gradient(160deg, #0d1b35 0%, #0a1628 50%, #071220 100%);
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          padding: 60px 48px;
          position: relative;
          overflow: hidden;
        }

        /* ── Top nav ── */
        .admin-topnav {
          position: absolute;
          top: 28px;
          left: 36px;
          right: 36px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        /* ── Mobile top bar (only mobile) ── */
        .mobile-topbar {
          display: none;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          background: var(--admin-dark);
          border-bottom: 1px solid rgba(201,168,76,0.12);
          position: sticky;
          top: 0;
          z-index: 50;
        }

        /* ── Responsive ── */

        /* Tablet: 768px – 1024px */
        @media (max-width: 1024px) and (min-width: 769px) {
          .admin-left {
            width: 58%;
            padding: 50px 36px;
          }
          .admin-right {
            width: 42%;
            padding: 50px 32px;
          }
          .admin-right-title {
            font-size: 1.6rem !important;
          }
          .admin-right-desc {
            font-size: 0.8rem !important;
          }
          .info-row {
            font-size: 0.78rem;
            padding: 11px 0;
          }
        }

        /* Mobile: ≤768px */
        @media (max-width: 768px) {
          .admin-layout {
            flex-direction: column;
          }
          .admin-left {
            width: 100%;
            padding: 32px 24px 40px;
            min-height: 100vh;
          }
          .admin-right {
            display: none !important;
          }
          .admin-topnav {
            display: none !important;
          }
          .mobile-topbar {
            display: flex !important;
          }
          .admin-form-inner {
            max-width: 100% !important;
          }
          .admin-heading {
            font-size: 2.2rem !important;
          }
          .admin-logo-row {
            margin-bottom: 32px !important;
          }
          .admin-heading-wrap {
            margin-bottom: 28px !important;
          }
        }

        /* Small mobile: ≤480px */
        @media (max-width: 480px) {
          .admin-left {
            padding: 24px 18px 36px;
          }
          .admin-heading {
            font-size: 1.9rem !important;
          }
          .admin-input {
            font-size: 0.87rem;
            padding: 12px 15px;
          }
          .btn-admin-submit {
            font-size: 0.76rem;
            padding: 13px;
          }
          .remember-row {
            flex-direction: column !important;
            align-items: flex-start !important;
            gap: 10px !important;
          }
        }
      `}</style>

      <div className="admin-layout">

        {/* ── Mobile top bar ── */}
        <div className="mobile-topbar admin-bg">
          <div className="hex-pattern" style={{ opacity: 0.3 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 10, position: "relative", zIndex: 1 }}>
            <img src="/images/logo.png" alt="CIET" style={{ height: 30, objectFit: "contain", opacity: 0.85 }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: "0.85rem", letterSpacing: "0.1em", color: "#fff" }}>CIET</div>
              <div style={{ fontSize: "0.56rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold)" }}>Admin Portal</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 16, position: "relative", zIndex: 1 }}>
            <Link to="/" style={{ fontSize: "0.68rem", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>← Home</Link>
            <a href="/student-login" style={{ fontSize: "0.68rem", fontWeight: 500, letterSpacing: "0.08em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>Student</a>
          </div>
        </div>

        {/* ── Left panel (form) ── */}
        <div className="admin-bg admin-left">
          <div className="hex-pattern" />
          <div className="orb" style={{ width: 300, height: 300, background: "rgba(201,168,76,0.07)", top: "10%", left: "-10%" }} />
          <div className="orb" style={{ width: 200, height: 200, background: "rgba(10,80,160,0.1)", bottom: "15%", right: "5%" }} />

          {/* Desktop top nav */}
          <div className="admin-topnav">
            <Link to="/" style={{ fontSize: "0.72rem", fontWeight: 500, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>← Back to Home</Link>
            <a href="/student-login" style={{ fontSize: "0.72rem", fontWeight: 500, letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(255,255,255,0.4)", textDecoration: "none" }}>Student Login</a>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="admin-form-inner"
            style={{ width: "100%", maxWidth: 420, position: "relative", zIndex: 1 }}
          >
            {/* Logo + badge */}
            <div className="admin-logo-row" style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 44 }}>
              <img src="/images/logo.png" alt="CIET" style={{ height: 48, objectFit: "contain", opacity: 0.85 }} />
              <div>
                <div style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700, fontSize: "1rem", letterSpacing: "0.1em", color: "#fff" }}>CIET</div>
                <div className="security-badge" style={{ marginTop: 4 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--gold)", display: "inline-block" }}></span>
                  Admin Access
                </div>
              </div>
            </div>

            {/* Heading */}
            <div className="admin-heading-wrap" style={{ marginBottom: 40 }}>
              <div style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.28em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 10, display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ display: "block", width: 24, height: 2, background: "var(--gold)" }}></span>
                Restricted Area
              </div>
              <h2 className="admin-heading" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "2.8rem", fontWeight: 700, color: "#fff", lineHeight: 1.1, marginBottom: 10, fontStyle: "italic" }}>
                Admin<br />Control Panel
              </h2>
              <p style={{ fontSize: "0.85rem", fontWeight: 300, color: "rgba(255,255,255,0.45)", lineHeight: 1.7 }}>
                Authorised personnel only. All login attempts are monitored and logged.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.15em", textTransform: "uppercase", color: "rgba(255,255,255,0.5)", marginBottom: 8 }}>
                  Username
                </label>
                <input
                  className="admin-input"
                  type="text"
                  name="username"
                  placeholder="Admin username"
                  value={formData.username}
                  onChange={handleChange}
                  autoComplete="off"
                />
              </div>

              <div style={{ marginBottom: 8 }}>
                <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.15em", textTransform: "uppercase", color: "rgba(255,255,255,0.5)", marginBottom: 8 }}>
                  Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    className="admin-input"
                    type={showPass ? "text" : "password"}
                    name="password"
                    placeholder="Enter secure password"
                    value={formData.password}
                    onChange={handleChange}
                    style={{ paddingRight: 44 }}
                  />
                  <button type="button" className="eye-btn-dark" onClick={() => setShowPass(!showPass)}>
                    {showPass ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              <div className="remember-row" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.78rem", fontWeight: 300, color: "rgba(255,255,255,0.45)", cursor: "pointer" }}>
                  <input type="checkbox" style={{ accentColor: "var(--gold)", width: 14, height: 14 }} />
                  Remember this device
                </label>
                {/* <a href="#" style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--gold)", textDecoration: "none" }}>
                  Forgot Password?
                </a> */}
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ marginBottom: 20, padding: "12px 16px", background: "rgba(220,50,50,0.12)", border: "1px solid rgba(220,50,50,0.3)", borderRadius: 2, fontSize: "0.83rem", color: "#ff6b6b", fontWeight: 400 }}
                >
                  🔒 {error}
                </motion.div>
              )}

              <button type="submit" className="btn-admin-submit" disabled={loading}>
                {loading ? (
                  <>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                      style={{ width: 16, height: 16, border: "2px solid rgba(10,22,40,0.3)", borderTopColor: "var(--navy)", borderRadius: "50%" }}
                    />
                    Authenticating...
                  </>
                ) : (
                  <>🔐 Secure Sign In</>
                )}
              </button>
            </form>

            {/* Mobile: student login link */}
            <div style={{ marginTop: 24, textAlign: "center", display: "none" }} className="mobile-student-link">
              <p style={{ fontSize: "0.78rem", color: "rgba(255,255,255,0.3)", fontWeight: 300 }}>
                Not an admin?{" "}
                <a href="/student-login" style={{ color: "var(--gold)", textDecoration: "none", fontWeight: 500 }}>Student Login →</a>
              </p>
            </div>

            <div style={{ marginTop: 32, textAlign: "center" }}>
              <p style={{ fontSize: "0.7rem", fontWeight: 300, color: "rgba(255,255,255,0.2)", letterSpacing: "0.05em" }}>
                © 2026 CIET — Unauthorised access is strictly prohibited
              </p>
            </div>
          </motion.div>
        </div>

        {/* ── Right info panel ── */}
        <div className="admin-right">
          <div style={{ position: "absolute", top: -60, right: -60, width: 280, height: 280, borderRadius: "50%", border: "1px solid rgba(201,168,76,0.12)" }} />
          <div style={{ position: "absolute", top: -30, right: -30, width: 200, height: 200, borderRadius: "50%", border: "1px solid rgba(201,168,76,0.08)" }} />
          <div style={{ position: "absolute", bottom: -80, left: -80, width: 320, height: 320, borderRadius: "50%", border: "1px solid rgba(201,168,76,0.08)" }} />

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            style={{ position: "relative", zIndex: 1, maxWidth: 320, width: "100%" }}
          >
            <div style={{ width: 72, height: 72, background: "rgba(201,168,76,0.1)", border: "2px solid rgba(201,168,76,0.25)", borderRadius: "16px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", marginBottom: 32 }}>
              🛡️
            </div>

            <div style={{ width: 40, height: 2, background: "var(--gold)", marginBottom: 24, opacity: 0.6 }} />

            <h3 className="admin-right-title" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "1.9rem", fontWeight: 700, color: "#fff", lineHeight: 1.25, marginBottom: 16, fontStyle: "italic" }}>
              Administrative Access
            </h3>
            <p className="admin-right-desc" style={{ fontSize: "0.85rem", fontWeight: 300, color: "rgba(255,255,255,0.45)", lineHeight: 1.8, marginBottom: 36 }}>
              This portal is reserved for CIET administrators, faculty heads, and authorised staff members only.
            </p>

            <div style={{ borderTop: "1px solid rgba(201,168,76,0.1)", paddingTop: 8 }}>
              {[
                { icon: "👥", label: "Manage Student Records" },
                { icon: "📢", label: "Publish Notices & Results" },
                { icon: "🗂️", label: "Department Administration" },
                { icon: "📊", label: "Reports & Analytics" },
                { icon: "⚙️", label: "System Configuration" },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  className="info-row"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.09 }}
                >
                  <div className="info-icon">{item.icon}</div>
                  <span>{item.label}</span>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              style={{ marginTop: 28, padding: "14px 16px", background: "rgba(201,168,76,0.06)", border: "1px solid rgba(201,168,76,0.18)", borderRadius: 4, display: "flex", gap: 10, alignItems: "flex-start" }}
            >
              <span style={{ fontSize: "0.9rem", marginTop: 1 }}>⚠️</span>
              <p style={{ fontSize: "0.75rem", fontWeight: 300, color: "rgba(255,255,255,0.4)", lineHeight: 1.7 }}>
                All sessions are encrypted and activity logs are maintained for security compliance.
              </p>
            </motion.div>
          </motion.div>
        </div>

      </div>

      {/* Extra mobile styles injected separately */}
      <style>{`
        @media (max-width: 768px) {
          .mobile-student-link { display: block !important; }
        }
      `}</style>
    </div>
  );
}
