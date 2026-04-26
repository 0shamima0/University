import { Navigate } from "react-router-dom";

export default function PublicOnlyRoute({ session, loading, redirectTo, children }) {
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f8f6f1", color: "#0a1628", fontFamily: "'Outfit', sans-serif" }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ marginBottom: 10, fontSize: "1rem", fontWeight: 600 }}>Checking session...</div>
          <div style={{ fontSize: "0.85rem", color: "#7a7a8a" }}>Please wait</div>
        </div>
      </div>
    );
  }

  if (session) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
