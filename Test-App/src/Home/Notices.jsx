// ══════════════════════════════════════════════════════
//  Notices.jsx  — Public Notices Page
// ══════════════════════════════════════════════════════
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Header from "./Header";
import Footer from "./Footer";
import { homeApi } from "../lib/api";
import { mapNotice } from "../lib/mappers";

const TYPE_COLORS={Exam:"#ef4444",Event:"#3b82f6",General:"#6b7280",Academic:"#c9a84c"};

// Truncate text to ~120 chars for preview
function truncate(text, len = 120) {
  if (!text || text.length <= len) return text;
  return text.slice(0, len).trimEnd() + "…";
}

// Determine if attachment is downloadable file
function isFileAttachment(notice) {
  return Boolean(notice.file);
}

const CSS=`
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,400&family=Outfit:wght@300;400;500;600;700&display=swap');
  *{box-sizing:border-box;margin:0;padding:0;}
  :root{--navy:#0a1628;--gold:#c9a84c;--cream:#f8f6f1;--muted:#7a7a8a;}
  body{font-family:'Outfit',sans-serif;}
  .nav-link{font-family:'Outfit',sans-serif;font-weight:500;font-size:0.82rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--navy);text-decoration:none;position:relative;padding-bottom:3px;transition:color 0.3s;}
  .nav-link::after{content:'';position:absolute;bottom:0;left:0;width:0;height:2px;background:var(--gold);transition:width 0.3s ease;}
  .nav-link:hover{color:var(--gold);}
  .nav-link:hover::after{width:100%;}
  .filter-chip{padding:7px 14px;border-radius:20px;cursor:pointer;font-size:0.77rem;font-weight:600;font-family:'Outfit',sans-serif;border:1.5px solid #e0dbd0;background:#fff;color:var(--muted);transition:all 0.2s;}
  .filter-chip.active{border-color:var(--gold);color:var(--navy);background:rgba(201,168,76,0.08);}
  .view-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 13px;background:var(--navy);color:#fff;border:none;border-radius:4px;font-size:0.72rem;font-weight:600;font-family:'Outfit',sans-serif;letter-spacing:0.06em;cursor:pointer;transition:background 0.2s,transform 0.15s;text-transform:uppercase;}
  .view-btn:hover{background:var(--gold);color:var(--navy);transform:translateY(-1px);}
  .modal-overlay{position:fixed;inset:0;background:rgba(10,22,40,0.72);backdrop-filter:blur(4px);z-index:1000;display:flex;align-items:center;justify-content:center;padding:20px;}
  .modal-card{background:#fff;border-radius:10px;max-width:560px;width:100%;box-shadow:0 24px 64px rgba(0,0,0,0.22);overflow:hidden;position:relative;max-height:90vh;display:flex;flex-direction:column;}
  .modal-header{padding:24px 26px 16px;border-bottom:1px solid #f0ede8;flex-shrink:0;}
  .modal-body{padding:20px 26px 26px;overflow-y:auto;}
  .modal-close{position:absolute;top:14px;right:16px;background:none;border:none;font-size:1.3rem;color:var(--muted);cursor:pointer;line-height:1;padding:4px 6px;border-radius:4px;transition:background 0.2s,color 0.2s;}
  .modal-close:hover{background:#f0ede8;color:var(--navy);}
  .download-btn{display:inline-flex;align-items:center;gap:7px;padding:10px 20px;background:var(--navy);color:#fff;border-radius:5px;font-size:0.82rem;font-weight:600;font-family:'Outfit',sans-serif;text-decoration:none;transition:background 0.2s;}
  .download-btn:hover{background:var(--gold);color:var(--navy);}
  .notice-file-preview{width:100%;height:360px;border:none;display:block;}
  .notice-file-image{width:100%;border-radius:3px;border:1px solid #ebe8e0;object-fit:contain;max-height:360px;}
  @media(max-width:768px){.header-nav{display:none !important;}.hero-title{font-size:2rem !important;}.notice-grid{grid-template-columns:1fr !important;}.modal-card{max-width:100%;}}
  @media(max-width:768px){.notice-file-preview{height:240px;}.notice-file-image{max-height:240px;}}
`;

function NoticeModal({ notice, onClose }) {
  if (!notice) return null;
  const color = TYPE_COLORS[notice.type] || "#888";
  const hasFile = Boolean(notice.file);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        className="modal-card"
        initial={{ opacity: 0, scale: 0.94, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 24 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{ height: 5, background: color, flexShrink: 0 }} />

        <div className="modal-header">
          <button className="modal-close" onClick={onClose}>✕</button>

          <span style={{
            display: "inline-block", marginBottom: 10,
            padding: "3px 10px", borderRadius: 100,
            background: `${color}18`, color: color,
            fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase"
          }}>{notice.type}</span>

          <h2 style={{
            fontFamily: "'Cormorant Garamond', serif", fontWeight: 700,
            fontSize: "1.35rem", color: "var(--navy)", lineHeight: 1.3,
            marginBottom: 12, paddingRight: 24
          }}>{notice.title}</h2>

          <div style={{ display: "flex", gap: 16, fontSize: "0.75rem", color: "var(--muted)", flexWrap: "wrap" }}>
            <span>📅 <strong style={{ color: "var(--navy)" }}>{notice.date}</strong></span>
            <span>👥 <strong style={{ color: "var(--navy)" }}>{notice.audience}</strong></span>
          </div>
        </div>

        <div className="modal-body">
          {notice.description && (
            <div style={{ marginBottom: hasFile ? 18 : 0 }}>
              <p style={{ fontSize: "0.64rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Description</p>
              <p style={{ fontSize: "0.88rem", color: "var(--navy)", lineHeight: 1.75, whiteSpace: "pre-wrap", background: "#f9f8f5", border: "1px solid #ebe8e0", borderRadius: 3, padding: "14px 16px" }}>{notice.description}</p>
            </div>
          )}

          {hasFile && (
            <div>
              <p style={{ fontSize: "0.64rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Attached File</p>
              {notice.fileType === "application/pdf" ? (
                <div style={{ border: "1px solid #ebe8e0", borderRadius: 3, overflow: "hidden" }}>
                  <iframe src={notice.file} title="notice-pdf" className="notice-file-preview" />
                </div>
              ) : (
                <img src={notice.file} alt={notice.fileName} className="notice-file-image" />
              )}
            </div>
          )}

          {!notice.description && !hasFile && (
            <p style={{ color: "var(--muted)", fontSize: "0.85rem", textAlign: "center", padding: "20px 0" }}>No content available for this notice.</p>
          )}

          <div style={{ marginTop: 22, paddingTop: 16, borderTop: "1px solid #f0ede8", display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
            {hasFile && (
              <a
                href={notice.file}
                target="_blank"
                rel="noopener noreferrer"
                download={notice.fileName || "notice-attachment"}
                className="download-btn"
              >
                ⬇ Download {notice.fileName || "Attachment"}
              </a>
            )}
            <button
              onClick={onClose}
              style={{
                padding: "7px 18px", background: "#f5f3ee", border: "none",
                borderRadius: 4, fontSize: "0.78rem", fontWeight: 600,
                color: "var(--muted)", cursor: "pointer", fontFamily: "'Outfit', sans-serif"
              }}
            >Close</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function Notices() {
  const [activeFilter, setActiveFilter] = useState("All");
  const [search] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [modalNotice, setModalNotice] = useState(null);
  const [notices, setNotices] = useState([]);

  useEffect(() => {
    homeApi
      .getNotices()
      .then((items) => setNotices(items.map(mapNotice)))
      .catch(() => setNotices([]));
  }, []);

  const filters = ["All", "Exam", "Event", "Academic", "General"];
  const filtered = notices.filter(n => {
    const typeMatch = activeFilter === "All" || n.type === activeFilter;
    const searchMatch = !search || n.title.toLowerCase().includes(search.toLowerCase());
    return typeMatch && searchMatch;
  });

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'Outfit',sans-serif" }}>
      <style>{CSS}</style>

      {/* ── Modal ── */}
      <AnimatePresence>
        {modalNotice && (
          <NoticeModal notice={modalNotice} onClose={() => setModalNotice(null)} />
        )}
      </AnimatePresence>

      <Header activePage="notice" />

      {/* Hero */}
      <div style={{ background: "var(--navy)", padding: "48px 28px 40px", textAlign: "center" }}>
        <div style={{ maxWidth: 700, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 14 }}>
            <span style={{ display: "block", width: 28, height: 1, background: "var(--gold)" }}></span>
            <span style={{ fontSize: "0.68rem", fontWeight: 600, letterSpacing: "0.28em", textTransform: "uppercase", color: "var(--gold)" }}>Official Notices</span>
            <span style={{ display: "block", width: 28, height: 1, background: "var(--gold)" }}></span>
          </div>
          <h1 className="hero-title" style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "2.6rem", fontWeight: 700, color: "#fff", fontStyle: "italic", lineHeight: 1.15, marginBottom: 12 }}>Notice Board</h1>
          <p style={{ fontSize: "0.9rem", fontWeight: 300, color: "rgba(255,255,255,0.6)", lineHeight: 1.7 }}>Stay updated with the latest announcements, exam schedules, and institutional notices from CIET.</p>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "32px 28px" }}>
        {/* Filter chips */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 26 }}>
          {filters.map(f => (
            <button key={f} className={`filter-chip ${activeFilter === f ? "active" : ""}`} onClick={() => setActiveFilter(f)}>{f}</button>
          ))}
          <span style={{ marginLeft: "auto", fontSize: "0.78rem", color: "var(--muted)", display: "flex", alignItems: "center" }}>
            {filtered.length} notice{filtered.length !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Notice list */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px", color: "var(--muted)" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.4 }}>📢</div>
              <p style={{ fontSize: "0.88rem" }}>No notices found.</p>
            </div>
          ) : filtered.map((n, i) => {
            const isOpen = expanded === n.id;
            const hasFile = isFileAttachment(n);
            const color = TYPE_COLORS[n.type] || "#888";

            return (
              <motion.div key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                style={{ background: "#fff", border: "1px solid #ebe8e0", borderRadius: 6, overflow: "hidden" }}>

                {/* ── Row header (click to expand) ── */}
                <div
                  style={{ padding: "18px 20px", display: "flex", alignItems: "flex-start", gap: 14, cursor: "pointer" }}
                  onClick={() => setExpanded(isOpen ? null : n.id)}
                >
                  <div style={{ width: 5, minHeight: 40, borderRadius: 3, background: color, flexShrink: 0, alignSelf: "stretch" }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                      <p style={{ fontWeight: 700, fontSize: "0.9rem", color: "var(--navy)", lineHeight: 1.4 }}>{n.title}</p>
                      <span style={{ fontSize: "1rem", flexShrink: 0, transition: "transform 0.2s", transform: isOpen ? "rotate(180deg)" : "none" }}>▾</span>
                    </div>
                    <div style={{ display: "flex", gap: 9, fontSize: "0.71rem", color: "var(--muted)", marginTop: 6, flexWrap: "wrap" }}>
                      <span style={{ padding: "2px 7px", background: `${color}15`, color, borderRadius: 100, fontWeight: 700 }}>{n.type}</span>
                      <span>📅 {n.date}</span>
                      <span>👥 {n.audience}</span>
                    </div>
                  </div>
                </div>

                {/* ── Expanded preview + View button ── */}
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    style={{ borderTop: "1px solid #f0ede8" }}
                  >
                    <div style={{ padding: "14px 20px 16px 38px", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
                      {/* Preview snippet */}
                      <p style={{ fontSize: "0.84rem", fontWeight: 300, color: "var(--muted)", lineHeight: 1.7, flex: 1, minWidth: 0 }}>
                        {hasFile
                          ? <span>📎 Attachment: <strong style={{ color: "var(--navy)" }}>{n.attachment.name || n.attachment.type.toUpperCase()}</strong></span>
                          : truncate(n.details)
                        }
                      </p>

                      {/* View button */}
                      <button
                        className="view-btn"
                        onClick={e => { e.stopPropagation(); setModalNotice(n); }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                        </svg>
                        View
                      </button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>

      <Footer />
    </div>
  );
}
