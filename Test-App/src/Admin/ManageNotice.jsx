import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AdminNav, { ADMIN_SHELL_CSS } from "./AdminNav";
import { adminApi, homeApi } from "../lib/api";
import { mapDepartmentOptions, mapNotice } from "../lib/mappers";
import { readFileAsDataUrl } from "../lib/files";
import { getAdminSessionCache } from "../lib/session";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import SuccessToast from "../components/SuccessToast";

const CSS = `
  ${ADMIN_SHELL_CSS}
  .btn-primary{padding:11px 28px;background:var(--navy);color:#fff;border:2px solid var(--navy);border-radius:2px;font-family:'Outfit',sans-serif;font-weight:600;font-size:0.79rem;letter-spacing:0.14em;text-transform:uppercase;cursor:pointer;transition:all 0.25s;}
  .btn-primary:hover{background:var(--gold);border-color:var(--gold);color:var(--navy);}
  .btn-secondary{padding:11px 22px;background:transparent;color:var(--muted);border:2px solid #e0dbd0;border-radius:2px;font-family:'Outfit',sans-serif;font-weight:500;font-size:0.79rem;text-transform:uppercase;cursor:pointer;}
  .section-title{font-size:0.73rem;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:var(--navy);margin-bottom:20px;padding-bottom:10px;border-bottom:2px solid var(--gold);display:inline-block;}
  .content-type-toggle{display:flex;background:#f4f2ed;border-radius:3px;padding:3px;gap:3px;}
  .toggle-btn{flex:1;padding:7px 12px;border:none;border-radius:2px;font-family:'Outfit',sans-serif;font-size:0.73rem;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;cursor:pointer;transition:all 0.2s;color:var(--muted);background:transparent;white-space:nowrap;}
  .toggle-btn.active{background:#fff;color:var(--navy);box-shadow:0 1px 4px rgba(0,0,0,0.1);}
  .modal-overlay{position:fixed;inset:0;background:rgba(10,22,40,0.6);z-index:500;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(3px);}
  .modal-box{background:#fff;border-radius:6px;width:100%;max-width:620px;max-height:80vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,0.3);}
  .form-error{margin-top:14px;padding:10px 12px;border:1px solid rgba(239,68,68,0.2);border-radius:3px;background:rgba(239,68,68,0.08);color:#b91c1c;font-size:0.76rem;line-height:1.5;}
  .notice-page-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;flex-wrap:wrap;gap:10px;}
  .notice-page-header .btn-primary{flex-shrink:0;}
  .notice-form{background:#fff;border-radius:4px;padding:22px 24px;}
  .notice-form-date{max-width:220px;}
  .notice-form-actions{display:flex;gap:10px;margin-top:18px;flex-wrap:wrap;}
  .notice-card{background:#fff;border:1px solid #ebe8e0;border-radius:4px;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:9px;}
  .notice-card-info{display:flex;align-items:center;gap:11px;flex:1;min-width:0;}
  .notice-card-actions{display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;}
  .notice-card-actions button{white-space:nowrap;}
  .notice-modal-header{padding:18px 22px;border-bottom:1px solid #ebe8e0;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;}
  .notice-modal-body{padding:20px 22px;}
  .notice-file-preview{width:100%;height:360px;border:none;display:block;}
  .notice-file-image{width:100%;border-radius:3px;border:1px solid #ebe8e0;object-fit:contain;max-height:360px;}
  @media(max-width:900px){
    .content-type-toggle{width:100%;flex-wrap:wrap;}
    .toggle-btn{min-width:calc(50% - 2px);}
  }
  @media(max-width:640px){
    .grid-2col{grid-template-columns:1fr !important;}
    .main-pad{padding:18px 14px !important;}
    .notice-page-header .btn-primary{width:100%;}
    .notice-form{padding:18px 14px !important;}
    .notice-form-date{max-width:none !important;}
    .notice-form-actions > button{width:100%;}
    .notice-card{padding:14px;}
    .notice-card-info{width:100%;}
    .notice-card-actions{width:100%;}
    .notice-card-actions button{flex:1;justify-content:center;}
    .modal-overlay{align-items:flex-start;padding:12px;}
    .modal-box{max-height:calc(100vh - 24px);}
    .notice-modal-header{padding:16px 14px;}
    .notice-modal-body{padding:16px 14px;}
    .notice-file-preview{height:240px;}
    .notice-file-image{max-height:240px;}
    .toggle-btn{min-width:100%;}
  }
`;

const EMPTY_FORM = {
  title: "",
  type: "",
  audience: "",
  date: "",
  description: "",
  contentType: "text",
  file: "",
  fileName: "",
  fileType: "",
};

function Sidebar({ sidebarOpen, setSidebarOpen }) {
  return <AdminNav active="manage-notices" sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />;
}

function ViewModal({ notice, onClose }) {
  if (!notice) return null;
  const TYPE_COLORS = { Exam: "#ef4444", Event: "#3b82f6", General: "#6b7280", Academic: "#c9a84c" };
  const color = TYPE_COLORS[notice.type] || "#888";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        className="modal-box"
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="notice-modal-header">
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
              <span style={{ padding: "2px 9px", background: `${color}18`, color, borderRadius: 100, fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>{notice.type}</span>
              <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>{notice.date}</span>
              <span style={{ fontSize: "0.72rem", color: "var(--muted)" }}>{notice.audience}</span>
            </div>
            <h3 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.35rem", fontWeight: 700, color: "var(--navy)", lineHeight: 1.3 }}>{notice.title}</h3>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.1rem", color: "var(--muted)", padding: "2px 6px", flexShrink: 0, lineHeight: 1 }}>x</button>
        </div>

        <div className="notice-modal-body">
          {notice.description && (
            <div style={{ marginBottom: notice.file ? 18 : 0 }}>
              <p style={{ fontSize: "0.64rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 8 }}>Description</p>
              <p style={{ fontSize: "0.88rem", color: "var(--navy)", lineHeight: 1.75, whiteSpace: "pre-wrap", background: "#f9f8f5", border: "1px solid #ebe8e0", borderRadius: 3, padding: "14px 16px" }}>{notice.description}</p>
            </div>
          )}

          {notice.file && (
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

          {!notice.description && !notice.file && (
            <p style={{ color: "var(--muted)", fontSize: "0.85rem", textAlign: "center", padding: "20px 0" }}>No content available for this notice.</p>
          )}

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
            {notice.file && (
              <a
                href={notice.file}
                download={notice.fileName || "notice-attachment"}
                style={{ padding: "9px 18px", background: "rgba(59,130,246,0.08)", color: "#2563eb", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "0.76rem", cursor: "pointer", letterSpacing: "0.08em", textTransform: "uppercase", textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              >
                Download
              </a>
            )}
            <button type="button" onClick={onClose} style={{ padding: "9px 18px", background: "var(--navy)", color: "#fff", border: "none", borderRadius: 3, fontFamily: "'Outfit',sans-serif", fontWeight: 600, fontSize: "0.76rem", cursor: "pointer", letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function FileUploadBox({ form, setForm, setFormError }) {
  const handleSelectedFile = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setForm((prev) => ({
        ...prev,
        file: dataUrl,
        fileName: file.name,
        fileType: file.type || "application/octet-stream",
      }));
      setFormError("");
    } catch (error) {
      setFormError(error.message || "File reading failed.");
    }
  };

  return (
    <div
      style={{ border: "2px dashed #e0dbd0", borderRadius: 3, padding: "18px", background: "#faf9f6", textAlign: "center", transition: "border-color 0.2s" }}
      onDragOver={(event) => {
        event.preventDefault();
        event.currentTarget.style.borderColor = "var(--gold)";
      }}
      onDragLeave={(event) => {
        event.currentTarget.style.borderColor = "#e0dbd0";
      }}
      onDrop={async (event) => {
        event.preventDefault();
        event.currentTarget.style.borderColor = "#e0dbd0";
        await handleSelectedFile(event.dataTransfer.files[0]);
      }}
    >
      <div style={{ fontSize: "1.6rem", marginBottom: 6 }}>File</div>
      <p style={{ fontSize: "0.78rem", color: "var(--muted)", marginBottom: 10 }}>Drag and drop or click to upload</p>
      <input
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        id="notice-file-upload"
        style={{ display: "none" }}
        onChange={async (event) => {
          await handleSelectedFile(event.target.files[0]);
        }}
      />
      <label htmlFor="notice-file-upload" style={{ display: "inline-block", padding: "7px 18px", background: "var(--navy)", color: "#fff", borderRadius: 2, fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", letterSpacing: "0.1em", textTransform: "uppercase" }}>
        Browse File
      </label>
      <p style={{ fontSize: "0.65rem", color: "var(--muted)", marginTop: 8 }}>PDF, JPG, PNG</p>
      {form.fileName && (
        <div style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.3)", borderRadius: 100, padding: "4px 12px" }}>
          <span style={{ fontSize: "0.72rem", color: "var(--gold)", fontWeight: 600 }}>{form.fileName}</span>
          <button type="button" onClick={() => {
            setForm((prev) => ({ ...prev, file: "", fileName: "", fileType: "" }));
            setFormError("");
          }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontSize: "0.8rem", lineHeight: 1, padding: 0 }}>
            x
          </button>
        </div>
      )}
    </div>
  );
}

export default function ManageNotice() {
  const adminUsername = getAdminSessionCache()?.admin?.user_name || "Admin";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notices, setNotices] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [viewNotice, setViewNotice] = useState(null);
  const [deleteNoticeId, setDeleteNoticeId] = useState(null);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const TYPE_COLORS = { Exam: "#ef4444", Event: "#3b82f6", General: "#6b7280", Academic: "#c9a84c" };

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [noticeItems, departmentItems] = await Promise.all([
        adminApi.getNotices(),
        homeApi.getDepartments(),
      ]);
      setNotices(noticeItems.map(mapNotice));
      setDepartments(mapDepartmentOptions(departmentItems));
    } finally {
      setLoading(false);
    }
  }

  const audienceOptions = useMemo(
    () => ["All Students", "All Department", "All", ...departments.map((item) => item.code)],
    [departments]
  );

  const inp = {
    width: "100%",
    padding: "10px 13px",
    border: "1.5px solid #e0dbd0",
    borderRadius: 2,
    fontSize: "0.86rem",
    fontFamily: "'Outfit',sans-serif",
    color: "var(--navy)",
    outline: "none",
    background: "#fff",
  };

  const switchContentType = (type) => {
    setForm((prev) => ({
      ...prev,
      contentType: type,
      description: type === "file" ? "" : prev.description,
      file: type === "text" ? "" : prev.file,
      fileName: type === "text" ? "" : prev.fileName,
      fileType: type === "text" ? "" : prev.fileType,
    }));
    setFormError("");
  };

  const openNew = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError("");
    setShowForm(true);
  };

  const openEdit = (notice) => {
    setForm({
      title: notice.title,
      type: notice.type,
      audience: notice.audience,
      date: notice.date,
      description: notice.description || "",
      contentType: notice.contentType || "text",
      file: notice.file || "",
      fileName: notice.fileName || "",
      fileType: notice.fileType || "",
    });
    setEditingId(notice.id);
    setFormError("");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError("");
    setShowForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedDescription = form.description.trim();

    if (!form.title || !form.type || !form.audience || !form.date) {
      setFormError("Please complete the required notice fields.");
      return;
    }
    if (form.contentType === "text" && !trimmedDescription) {
      setFormError("Text Only mode requires description.");
      return;
    }
    if (form.contentType === "file" && !form.file) {
      setFormError("File Only mode requires an attachment.");
      return;
    }
    if (form.contentType === "both" && (!trimmedDescription || !form.file)) {
      setFormError("Text + File mode requires both description and attachment.");
      return;
    }

    try {
      setSaving(true);
      setFormError("");
      const payload = {
        notice_title: form.title,
        notice_type: form.type,
        audience: form.audience,
        description: form.contentType === "file" ? "" : trimmedDescription,
        post_date: form.date,
        attachment_url: form.contentType === "text" ? "" : form.file,
        attachment_name: form.contentType === "text" ? "" : form.fileName,
        attachment_type: form.contentType === "text" ? "" : form.fileType,
      };

      if (editingId) {
        await adminApi.updateNotice(editingId, payload);
      } else {
        await adminApi.createNotice(payload);
      }

      await loadData();
      cancelForm();
      setSuccessMessage("Notice Publish Successfully.");
      setTimeout(() => setSuccessMessage(""), 1800);
    } catch (error) {
      setFormError(error.message || "Notice save failed.");
    } finally {
      setSaving(false);
    }
  };

  const deleteNotice = async (id) => {
    try {
      await adminApi.deleteNotice(id);
      setNotices((prev) => prev.filter((item) => item.id !== id));
      setDeleteNoticeId(null);
      setSuccessMessage("Successfully deleted");
      setTimeout(() => setSuccessMessage(""), 1800);
    } catch (error) {
      alert(error.message || "Delete failed.");
    }
  };

  const getContentBadge = (notice) => {
    if (notice.contentType === "both") {
      return (
        <>
          {notice.description && <span style={{ fontStyle: "italic", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>"{notice.description.substring(0, 35)}{notice.description.length > 35 ? "..." : ""}"</span>}
          {notice.fileName && <span style={{ color: "#3b82f6" }}>{notice.fileName}</span>}
        </>
      );
    }
    if (notice.contentType === "file" && notice.fileName) return <span style={{ color: "#3b82f6" }}>{notice.fileName}</span>;
    if (notice.description) return <span style={{ fontStyle: "italic", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>"{notice.description.substring(0, 55)}{notice.description.length > 55 ? "..." : ""}"</span>;
    return null;
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "'Outfit',sans-serif", background: "#f4f2ed" }}>
      <style>{CSS}</style>
      <Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            style={{ position: "fixed", inset: 0, background: "rgba(10,22,40,0.5)", zIndex: 199, backdropFilter: "blur(2px)" }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {deleteNoticeId && (
          <DeleteConfirmModal
            onCancel={() => setDeleteNoticeId(null)}
            onConfirm={() => deleteNotice(deleteNoticeId)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>{successMessage && <SuccessToast message={successMessage} variant={successMessage.includes("Successfully.") ? "download" : "delete"} />}</AnimatePresence>

      <AnimatePresence>
        {viewNotice && <ViewModal notice={viewNotice} onClose={() => setViewNotice(null)} />}
      </AnimatePresence>

      <div className="main-content" style={{ marginLeft: "var(--sidebar-w)", flex: 1, display: "flex", flexDirection: "column", minHeight: "100vh", minWidth: 0 }}>
        <div style={{ background: "#fff", borderBottom: "1px solid #ebe8e0", padding: "0 28px", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button className="topbar-menu-btn" onClick={() => setSidebarOpen(true)} style={{ display: "none", background: "none", border: "none", cursor: "pointer", flexDirection: "column", gap: 4 }}>
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
              <span style={{ display: "block", width: 16, height: 2, background: "var(--gold)" }} />
              <span style={{ display: "block", width: 22, height: 2, background: "var(--navy)" }} />
            </button>
            <p style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--muted)" }}>Manage Notices</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--navy)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.95rem", color: "var(--gold)" }}>👨🏻‍💻</div>
            <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--navy)" }}>{adminUsername}</span>
          </div>
        </div>

        <main className="main-pad" style={{ flex: 1, padding: "26px 26px", overflowY: "auto" }}>
          <div className="notice-page-header">
            <div>
              <p style={{ fontSize: "0.7rem", fontWeight: 600, letterSpacing: "0.22em", textTransform: "uppercase", color: "var(--gold)", marginBottom: 7 }}>Notices</p>
              <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: "1.9rem", fontWeight: 700, color: "var(--navy)", fontStyle: "italic" }}>Manage Notices</h2>
            </div>
            <button onClick={showForm ? cancelForm : openNew} className="btn-primary" style={{ padding: "10px 20px", fontSize: "0.76rem" }}>
              {showForm ? "Close Form" : "✚ Post Notice"}
            </button>
          </div>

          <AnimatePresence>
            {showForm && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ overflow: "hidden", marginBottom: 18 }}>
                <form onSubmit={handleSubmit} className="notice-form" style={{ border: `1px solid ${editingId ? "#c9a84c" : "var(--gold)"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, flexWrap: "wrap", gap: 8 }}>
                    <p className="section-title" style={{ marginBottom: 0, paddingBottom: 0, border: "none" }}>{editingId ? "Edit Notice" : "New Notice"}</p>
                    {editingId && <span style={{ fontSize: "0.68rem", background: "rgba(201,168,76,0.12)", color: "var(--gold)", border: "1px solid rgba(201,168,76,0.3)", padding: "3px 9px", borderRadius: 100, fontWeight: 600 }}>Editing Mode</span>}
                  </div>
                  <div style={{ height: 2, background: "var(--gold)", marginBottom: 18, borderRadius: 1 }} />

                  <div className="grid-2col" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                    <div style={{ gridColumn: "1/-1" }}>
                      <label style={{ display: "block", fontSize: "0.66rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Notice Title</label>
                      <input required placeholder="Enter notice title..." value={form.title} onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} style={inp} onFocus={(event) => (event.target.style.borderColor = "var(--gold)")} onBlur={(event) => (event.target.style.borderColor = "#e0dbd0")} />
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.66rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Notice Type</label>
                      <select required value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))} style={inp}>
                        <option value="">Select type</option>
                        {["Exam", "Event", "General", "Academic"].map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", fontSize: "0.66rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Audience</label>
                      <select required value={form.audience} onChange={(event) => setForm((prev) => ({ ...prev, audience: event.target.value }))} style={inp}>
                        <option value="">Select audience</option>
                        {audienceOptions.map((item) => <option key={item}>{item}</option>)}
                      </select>
                    </div>

                    <div style={{ gridColumn: "1/-1" }}>
                      <label style={{ display: "block", fontSize: "0.66rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)", marginBottom: 5 }}>Date</label>
                      <input type="date" required value={form.date} onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))} className="notice-form-date" style={inp} />
                    </div>

                    <div style={{ gridColumn: "1/-1" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                        <label style={{ fontSize: "0.66rem", fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--muted)" }}>Notice Content</label>
                        <div className="content-type-toggle">
                          <button type="button" className={`toggle-btn ${form.contentType === "text" ? "active" : ""}`} onClick={() => switchContentType("text")}>Text Only</button>
                          <button type="button" className={`toggle-btn ${form.contentType === "file" ? "active" : ""}`} onClick={() => switchContentType("file")}>File Only</button>
                          <button type="button" className={`toggle-btn ${form.contentType === "both" ? "active" : ""}`} onClick={() => switchContentType("both")}>Text + File</button>
                        </div>
                      </div>

                      {form.contentType === "both" && (
                        <div style={{ marginBottom: 12, padding: "9px 13px", background: "rgba(201,168,76,0.08)", border: "1px solid rgba(201,168,76,0.25)", borderRadius: 3, fontSize: "0.73rem", color: "#92700a" }}>
                          Text and file both will be attached in this notice.
                        </div>
                      )}

                      {(form.contentType === "text" || form.contentType === "both") && (
                        <div style={{ marginBottom: form.contentType === "both" ? 14 : 0 }}>
                          <textarea
                            placeholder="Write the notice description here..."
                            value={form.description}
                            onChange={(event) => {
                              setForm((prev) => ({ ...prev, description: event.target.value }));
                              if (formError) setFormError("");
                            }}
                            rows={5}
                            style={{ ...inp, resize: "vertical", lineHeight: 1.7 }}
                            onFocus={(event) => (event.target.style.borderColor = "var(--gold)")}
                            onBlur={(event) => (event.target.style.borderColor = "#e0dbd0")}
                          />
                        </div>
                      )}

                      {(form.contentType === "file" || form.contentType === "both") && (
                        <FileUploadBox form={form} setForm={setForm} setFormError={setFormError} />
                      )}
                    </div>
                  </div>

                  {formError && <div className="form-error">{formError}</div>}

                  <div className="notice-form-actions">
                    <button type="submit" className="btn-primary" style={{ padding: "10px 22px" }} disabled={saving}>
                      {saving ? "Saving..." : editingId ? "Save Changes" : "Publish"}
                    </button>
                    <button type="button" className="btn-secondary" onClick={cancelForm}>Cancel</button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {loading ? (
            <div style={{ textAlign: "center", padding: "48px", background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 4 }}>
              <p style={{ fontSize: "0.88rem", color: "var(--muted)" }}>Loading notices...</p>
            </div>
          ) : notices.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px", background: "#fff", border: "1px dashed #e0dbd0", borderRadius: 4 }}>
              <div style={{ fontSize: "2.5rem", marginBottom: 12, opacity: 0.4 }}>Notice</div>
              <p style={{ fontSize: "0.88rem", color: "var(--muted)", fontWeight: 300 }}>No notices yet. Click Post Notice to add one.</p>
            </div>
          ) : null}

          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {notices.map((item, index) => (
              <motion.div key={item.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.04 }} className="notice-card">
                <div className="notice-card-info">
                  <div style={{ width: 5, height: 40, borderRadius: 3, background: TYPE_COLORS[item.type] || "#888", flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontWeight: 600, fontSize: "0.86rem", color: "var(--navy)", marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</p>
                    <div style={{ display: "flex", gap: 7, fontSize: "0.7rem", color: "var(--muted)", flexWrap: "wrap", alignItems: "center" }}>
                      <span style={{ padding: "2px 7px", background: `${TYPE_COLORS[item.type] || "#888"}18`, color: TYPE_COLORS[item.type] || "#888", borderRadius: 100, fontWeight: 600 }}>{item.type}</span>
                      <span>{item.date}</span>
                      <span>{item.audience}</span>
                      {item.contentType === "both" && <span style={{ padding: "1px 6px", background: "rgba(201,168,76,0.12)", color: "#92700a", borderRadius: 100, fontWeight: 600, fontSize: "0.65rem" }}>Text+File</span>}
                      {getContentBadge(item)}
                    </div>
                  </div>
                </div>

                <div className="notice-card-actions">
                  <button onClick={() => setViewNotice(item)} style={{ padding: "5px 11px", fontSize: "0.7rem", fontWeight: 600, background: "rgba(59,130,246,0.08)", color: "#2563eb", border: "1px solid rgba(59,130,246,0.25)", borderRadius: 2, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>View</button>
                  <button onClick={() => openEdit(item)} style={{ padding: "5px 11px", fontSize: "0.7rem", fontWeight: 600, background: "rgba(201,168,76,0.08)", color: "#92700a", border: "1px solid rgba(201,168,76,0.3)", borderRadius: 2, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>Edit</button>
                  <button onClick={() => setDeleteNoticeId(item.id)} style={{ padding: "5px 11px", fontSize: "0.7rem", fontWeight: 600, background: "rgba(239,68,68,0.08)", color: "#dc2626", border: "1px solid rgba(239,68,68,0.2)", borderRadius: 2, cursor: "pointer", fontFamily: "'Outfit',sans-serif" }}>Delete</button>
                </div>
              </motion.div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
