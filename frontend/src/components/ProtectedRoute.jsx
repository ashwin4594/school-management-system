import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

export default function ProtectedRoute({ children, roles = [] }) {
  const { user } = useContext(AuthContext);
  const accessToken = localStorage.getItem("accessToken");

  // 🧠 Prevent unauthorized access
  if (!user || !accessToken) {
    return <Navigate to="/" replace />;
  }

  // 🚫 Restrict access based on role
  if (roles.length && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  // ✅ If user & token exist, render the protected component
  return children;
}
