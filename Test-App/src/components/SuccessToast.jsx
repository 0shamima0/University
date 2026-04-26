import { motion } from "framer-motion";

const VARIANTS = {
  delete: {
    background: "#e0f2fe",
    color: "#dc2626",
    border: "1px solid transparent",
    shadow: "0 14px 40px rgba(14,165,233,0.18)",
  },
  download: {
    background: "rgba(59,130,246,0.08)",
    color: "#2563eb",
    border: "1px solid rgba(59,130,246,0.25)",
    shadow: "0 14px 40px rgba(59,130,246,0.14)",
  },
};

export default function SuccessToast({ message = "Successfully deleted", variant = "delete" }) {
  const style = VARIANTS[variant] || VARIANTS.delete;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      style={{
        position: "fixed",
        top: 18,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 900,
        background: style.background,
        color: style.color,
        border: style.border,
        borderRadius: 4,
        padding: "11px 18px",
        boxShadow: style.shadow,
        fontFamily: "'Outfit',sans-serif",
        fontSize: "0.84rem",
        fontWeight: 700,
        letterSpacing: "0.04em",
      }}
    >
      {message}
    </motion.div>
  );
}
