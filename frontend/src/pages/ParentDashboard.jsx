// frontend/src/pages/ParentDashboard.jsx
import React, { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import API from "../api/axios";
import { useNavigate } from "react-router-dom";

export default function ParentDashboard() {
  const { user, logout } = useContext(AuthContext);
  const [approvedStudents, setApprovedStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [authChecked, setAuthChecked] = useState(false);
  const navigate = useNavigate();

  // ✅ Verify authentication before rendering
  useEffect(() => {
    const token =
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("refreshToken");
    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) {
      navigate("/");
    } else {
      setAuthChecked(true);
    }
  }, [navigate]);

  const getAuthHeader = () => {
    const token =
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("refreshToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // ✅ Fetch approved students
  const fetchApprovedStudents = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/auth/approved-students", {
        headers: getAuthHeader(),
      });
      setApprovedStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("❌ ParentDashboard: fetchApprovedStudents error:", err);
      setError(
        err.response?.data?.message || "Failed to load student information."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authChecked) {
      fetchApprovedStudents();
    }
  }, [authChecked]);

  // 🚫 Prevent rendering until auth is confirmed
  if (!authChecked) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100">
        <p className="text-gray-600 text-lg font-medium">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-blue-700 text-white p-4 flex justify-between items-center shadow-md">
        <h1 className="text-2xl font-bold">Parent Dashboard</h1>
        <div className="flex items-center gap-4">
          <span>Hello, {user?.name || "Parent"} 👋</span>
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="bg-red-500 px-4 py-2 rounded hover:bg-red-600"
          >
            Logout
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-8">
        <h2 className="text-2xl font-semibold text-blue-700 mb-6">
          Approved Students (Your Children)
        </h2>

        {loading && <p className="text-gray-500">Loading students...</p>}
        {error && (
          <p className="text-red-600 bg-red-100 p-2 mb-4 rounded">{error}</p>
        )}

        {!loading && approvedStudents.length === 0 && !error && (
          <p className="text-gray-600 italic">
            No approved students yet. Please wait until the teacher approves
            your child.
          </p>
        )}

        {!loading && approvedStudents.length > 0 && (
          <div className="overflow-x-auto bg-white shadow rounded-lg">
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-gray-200 text-left">
                  <th className="py-3 px-4 border">Name</th>
                  <th className="py-3 px-4 border">Email</th>
                  <th className="py-3 px-4 border">Progress</th>
                  <th className="py-3 px-4 border">Marks</th>
                  <th className="py-3 px-4 border">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {approvedStudents.map((s) => (
                  <tr
                    key={s._id}
                    className="hover:bg-gray-50 transition-all duration-150"
                  >
                    <td className="py-2 px-4 border font-medium">{s.name}</td>
                    <td className="py-2 px-4 border">{s.email}</td>
                    <td className="py-2 px-4 border">
                      <div className="w-full bg-gray-200 h-3 rounded">
                        <div
                          className="h-3 bg-green-500 rounded"
                          style={{
                            width: `${s.progress || 0}%`,
                          }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-600">
                        {s.progress || 0}%
                      </span>
                    </td>
                    <td className="py-2 px-4 border">
                      {s.marks?.length ? (
                        <ul className="text-sm text-gray-700 list-disc pl-4">
                          {s.marks.map((m, idx) => (
                            <li key={idx}>
                              {m.subject}: {m.score}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-gray-500 italic">No marks</span>
                      )}
                    </td>
                    <td className="py-2 px-4 border">
                      {s.attendance ? (
                        <div className="text-sm">
                          ✅ Present:{" "}
                          {s.attendance.present ??
                            s.attendance.presentCount ??
                            0}
                          <br />
                          ❌ Absent:{" "}
                          {s.attendance.absent ??
                            s.attendance.absentCount ??
                            0}
                        </div>
                      ) : (
                        <span className="text-gray-500 italic">
                          No attendance
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-200 text-center py-4 text-gray-600 text-sm">
        © {new Date().getFullYear()} School Management System — Parent Portal
      </footer>
    </div>
  );
}
