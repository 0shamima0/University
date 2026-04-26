import { Navigate } from "react-router-dom";

export default function ProtectedRoute({ allowedRole, session, loading, children }) {
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f8f6f1", color: "#0a1628", fontFamily: "'Outfit', sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ marginBottom: 10, fontSize: "1rem", fontWeight: 600 }}>Loading session...</div>
          <div style={{ fontSize: "0.85rem", color: "#7a7a8a" }}>Please wait</div>
        </div>
      </div>
    );
  }

  if (!session || session.role !== allowedRole) {
    return <Navigate to={allowedRole === "admin" ? "/admin-login" : "/student-login"} replace />;
  }

  return children;
}
