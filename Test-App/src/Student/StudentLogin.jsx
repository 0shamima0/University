import { useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";

import { studentApi } from "../lib/api";
import { saveStudentSession } from "../lib/session";

export default function StudentLogin() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ studentId: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.studentId || !formData.password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    try {
      const data = await studentApi.login({
        identifier: formData.studentId,
        password: formData.password,
      });
      saveStudentSession(data);
      navigate("/student", { replace: true });
      window.location.reload();
    } catch (err) {
      setError(err.message || "Invalid Student ID or Password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", fontFamily: "'Outfit', sans-serif", background: "#f8f6f1" }}>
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
        }

        .login-input {
          width: 100%;
          padding: 14px 18px;
          background: rgba(255,255,255,0.7);
          border: 1.5px solid #e0dbd0;
          font-family: 'Outfit', sans-serif;
          font-size: 0.92rem;
          color: var(--navy);
          outline: none;
          transition: border-color 0.25s, box-shadow 0.25s, background 0.25s;
          border-radius: 2px;
        }
        .login-input::placeholder { color: #b0aaa0; }
        .login-input:focus {
          border-color: var(--gold);
          background: #fff;
          box-shadow: 0 0 0 3px rgba(201,168,76,0.12);
        }

        .btn-submit {
          width: 100%;
          padding: 15px;
          background: var(--navy);
          color: #fff;
          font-family: 'Outfit', sans-serif;
          font-weight: 600;
          font-size: 0.82rem;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          border: 2px solid var(--navy);
          cursor: pointer;
          border-radius: 2px;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }
        .btn-submit:hover:not(:disabled) {
          background: var(--gold);
          border-color: var(--gold);
          color: var(--navy);
        }
        .btn-submit:disabled { opacity: 0.7; cursor: not-allowed; }

        .eye-btn {
          position: absolute;
          right: 14px; top: 50%;
          transform: translateY(-50%);
          background: none; border: none;
          cursor: pointer; color: var(--text-muted);
          font-size: 1rem; padding: 4px;
          transition: color 0.2s;
        }
        .eye-btn:hover { color: var(--gold); }

        .left-panel-pattern {
          background:
            linear-gradient(135deg, #0a1628 0%, #122040 60%, #0d1f3c 100%);
          position: relative;
          overflow: hidden;
        }
        .left-panel-pattern::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            repeating-linear-gradient(
              0deg,
              transparent,
              transparent 60px,
              rgba(201,168,76,0.06) 60px,
              rgba(201,168,76,0.06) 61px
            ),
            repeating-linear-gradient(
              90deg,
              transparent,
              transparent 60px,
              rgba(201,168,76,0.06) 60px,
              rgba(201,168,76,0.06) 61px
            );
        }
        .left-panel-pattern::after {
          content: '';
          position: absolute;
          width: 400px; height: 400px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(201,168,76,0.12) 0%, transparent 70%);
          bottom: -80px; right: -80px;
        }

        @media (max-width: 768px) {
          .left-panel { display: none !important; }
          .right-panel { width: 100% !important; }
        }
      `}</style>

      {/* ── Left decorative panel ── */}
      <div className="left-panel left-panel-pattern" style={{ width: "45%", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "60px 48px", position: "relative" }}>

        {/* Floating rings */}
        <div style={{ position: "absolute", top: 60, left: 60, width: 160, height: 160, border: "1px solid rgba(201,168,76,0.18)", borderRadius: "50%" }} />
        <div style={{ position: "absolute", top: 80, left: 80, width: 120, height: 120, border: "1px solid rgba(201,168,76,0.12)", borderRadius: "50%" }} />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          style={{ position: "relative", zIndex: 1, textAlign: "center", maxWidth: 340 }}
        >
          <img src="/images/logo.png" alt="CIET" style={{ height: 80, objectFit: "contain", marginBottom: 32, opacity: 0.9 }} />

          <div style={{ width: 48, height: 2, background: "var(--gold)", margin: "0 auto 28px" }} />

          <h1 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "2.4rem", fontWeight: 700, color: "#fff", lineHeight: 1.2, marginBottom: 16, fontStyle: "italic" }}>
            Student Portal
          </h1>
          <p style={{ fontSize: "0.9rem", fontWeight: 300, color: "rgba(255,255,255,0.6)", lineHeight: 1.8, marginBottom: 48 }}>
            Access your results, notices, attendance, and academic records — all in one place.
          </p>

          {/* Feature list */}
          {[
            { icon: "📋", text: "View Exam Results" },
            { icon: "👨‍🎓", text: "Profile" },
            { icon: "📅", text: "Class Routine" },
            { icon: "💳", text: "Pay Tuition Fees" },
          ].map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 + i * 0.1 }}
              style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14, textAlign: "left" }}
            >
              <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(201,168,76,0.15)", border: "1px solid rgba(201,168,76,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1rem", flexShrink: 0 }}>
                {item.icon}
              </div>
              <span style={{ fontSize: "0.85rem", fontWeight: 300, color: "rgba(255,255,255,0.7)" }}>{item.text}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* Bottom tag */}
        <div style={{ position: "absolute", bottom: 32, left: 0, right: 0, textAlign: "center" }}>
          <span style={{ fontSize: "0.68rem", fontWeight: 400, letterSpacing: "0.2em", textTransform: "uppercase", color: "rgba(255,255,255,0.25)" }}>
            Chittagong Institute of Engineering & Technology
          </span>
        </div>
      </div>

      {/* ── Right login form ── */}
      <div className="right-panel" style={{ width: "55%", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "60px 48px", background: "var(--cream)", position: "relative" }}>

        {/* Top right nav */}
        <div style={{ position: "absolute", top: 28, right: 36, display: "flex", gap: 20, alignItems: "center" }}>
          <Link to="/" style={{ fontSize: "0.75rem", fontWeight: 500, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", textDecoration: "none" }}>Home</Link>
          <a href="#" style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--navy)", textDecoration: "none", borderBottom: "2px solid var(--gold)", paddingBottom: 2 }}>Student</a>
          <a href="/admin-login" style={{ fontSize: "0.75rem", fontWeight: 500, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-muted)", textDecoration: "none" }}>Admin</a>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          style={{ width: "100%", maxWidth: 400 }}
        >
          {/* Header */}
          <div style={{ marginBottom: 40 }}>
            <div style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.28em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 10, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ display: "block", width: 24, height: 2, background: "var(--gold)" }}></span>
              Student Access
            </div>
            <h2 style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: "2.6rem", fontWeight: 700, color: "var(--navy)", lineHeight: 1.15, marginBottom: 8, fontStyle: "italic" }}>
              Welcome Back
            </h2>
            <p style={{ fontSize: "0.88rem", fontWeight: 300, color: "var(--text-muted)", lineHeight: 1.6 }}>
              Sign in with your Student ID and password to continue.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 8 }}>
                Student ID
              </label>
              <input
                className="login-input"
                type="text"
                name="studentId"
                placeholder="e.g. CIET2021001"
                value={formData.studentId}
                onChange={handleChange}
                autoComplete="off"
              />
            </div>

            <div style={{ marginBottom: 8 }}>
              <label style={{ display: "block", fontSize: "0.72rem", fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--navy)", marginBottom: 8 }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  className="login-input"
                  type={showPass ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  style={{ paddingRight: 44 }}
                />
                <button type="button" className="eye-btn" onClick={() => setShowPass(!showPass)}>
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28, gap: 12, flexWrap: "wrap" }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.78rem", fontWeight: 400, color: "var(--text-muted)", cursor: "pointer" }}>
                <input type="checkbox" style={{ accentColor: "var(--gold)", width: 14, height: 14 }} />
                Remember this device
              </label>
              {/* <a href="#" style={{ fontSize: "0.78rem", fontWeight: 500, color: "var(--gold)", textDecoration: "none", transition: "opacity 0.2s" }}>
                Forgot Password?
              </a> */}
            </div>

            {/* Error message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ marginBottom: 20, padding: "12px 16px", background: "rgba(220,50,50,0.08)", border: "1px solid rgba(220,50,50,0.25)", borderRadius: 2, fontSize: "0.83rem", color: "#c0392b", fontWeight: 400 }}
              >
                ⚠ {error}
              </motion.div>
            )}

            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                    style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%" }}
                  />
                  Signing In...
                </>
              ) : (
                <>Sign In →</>
              )}
            </button>
          </form>

          {/* Divider */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, margin: "28px 0" }}>
            <div style={{ flex: 1, height: 1, background: "#e0dbd0" }} />
            <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", letterSpacing: "0.1em" }}>OR</span>
            <div style={{ flex: 1, height: 1, background: "#e0dbd0" }} />
          </div>

          {/* Help */}
          <div style={{ textAlign: "center", padding: "20px", background: "#fff", border: "1px solid #ebe8e0", borderRadius: 2 }}>
            <p style={{ fontSize: "0.8rem", fontWeight: 300, color: "var(--text-muted)", marginBottom: 6 }}>
              Having trouble logging in?
            </p>
            <a href="mailto:info@ciet.edu.bd" style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--navy)", textDecoration: "none", letterSpacing: "0.05em" }}>
              Contact IT Support →
            </a>
          </div>
        </motion.div>

        {/* Bottom link */}
        <div style={{ position: "absolute", bottom: 28, fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 300 }}>
          © 2026 CIET · <a href="#" style={{ color: "var(--gold)", textDecoration: "none" }}>Privacy Policy</a>
        </div>
      </div>
    </div>
  );
}
