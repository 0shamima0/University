import { motion } from "framer-motion";

export default function DeleteConfirmModal({ onCancel, onConfirm }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onCancel}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,22,40,0.65)",
        zIndex: 700,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backdropFilter: "blur(6px)",
        padding: 20,
      }}
    >
      <motion.div
        initial={{ scale: 0.92, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.92, opacity: 0 }}
        onClick={(event) => event.stopPropagation()}
        style={{
          background: "#fff",
          borderRadius: 8,
          width: "100%",
          maxWidth: 420,
          padding: "30px 28px",
          textAlign: "center",
          border: "1px solid #ebe8e0",
          boxShadow: "0 20px 60px rgba(10,22,40,0.22)",
        }}
      >
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "rgba(239,68,68,0.1)",
            border: "2px solid rgba(239,68,68,0.24)",
            color: "#dc2626",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "1.45rem",
            fontWeight: 800,
            margin: "0 auto 16px",
          }}
        >
          !
        </div>
        <h3
          style={{
            fontFamily: "'Cormorant Garamond',serif",
            fontSize: "1.45rem",
            fontWeight: 700,
            color: "var(--navy)",
            fontStyle: "italic",
            marginBottom: 8,
          }}
        >
          Are you sure?
        </h3>
        <p style={{ fontSize: "0.9rem", color: "var(--muted)", lineHeight: 1.7, marginBottom: 24 }}>
          Are you sure you want to delete this?
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button
            onClick={onConfirm}
            style={{
              padding: "10px 24px",
              background: "#dc2626",
              color: "#fff",
              border: "2px solid #dc2626",
              borderRadius: 2,
              fontFamily: "'Outfit',sans-serif",
              fontWeight: 700,
              fontSize: "0.78rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            Yes, Confirm
          </button>
          <button
            onClick={onCancel}
            style={{
              padding: "10px 22px",
              background: "transparent",
              color: "var(--muted)",
              border: "1.5px solid #e0dbd0",
              borderRadius: 2,
              fontFamily: "'Outfit',sans-serif",
              cursor: "pointer",
            }}
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
