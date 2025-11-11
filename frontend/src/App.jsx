// frontend/src/App.jsx
import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminDashboard from "./pages/AdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import ParentDashboard from "./pages/ParentDashboard"; // ✅ NEW import
import Profile from "./pages/Profile";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  console.log("✅ App Loaded"); // Debug check

  return (
    <>
      <Routes>
        {/* 🔹 Public Routes */}
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* 🔹 Protected Routes */}
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher-dashboard"
          element={
            <ProtectedRoute roles={["teacher"]}>
              <TeacherDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student-dashboard"
          element={
            <ProtectedRoute roles={["student"]}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        {/* ✅ Parent Dashboard Added */}
        <Route
          path="/parent-dashboard"
          element={
            <ProtectedRoute roles={["parent"]}>
              <ParentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={["admin", "teacher", "student", "parent"]}>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* 🔹 Fallback Route */}
        <Route
          path="*"
          element={
            <div className="text-center text-gray-500 mt-10">
              If you see this, your routes didn’t match. Try visiting{" "}
              <code>/</code>
            </div>
          }
        />
      </Routes>
    </>
  );
}
