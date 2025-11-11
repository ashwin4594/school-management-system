import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import API from "../api/axios";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [pendingTeachers, setPendingTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { logout, user } = useContext(AuthContext);
  const navigate = useNavigate();

  // 🔁 Load dashboard stats and pending approvals
  useEffect(() => {
    fetchStats();
    fetchPendingTeachers();
  }, []);

  // ✅ Fetch system stats
  const fetchStats = async () => {
    try {
      setLoading(true);
      const [usersRes, classesRes] = await Promise.all([
        API.get("/users").catch(() => ({ data: [] })),
        API.get("/classes").catch(() => ({ data: [] })),
      ]);
      setUsers(usersRes.data || []);
      setClasses(classesRes.data || []);
    } catch (err) {
      console.error("❌ Error fetching stats:", err);
      setError(err.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // ✅ Fetch teachers pending approval
  const fetchPendingTeachers = async () => {
    try {
      const { data } = await API.get("/auth/pending-teachers");
      setPendingTeachers(data);
    } catch (err) {
      console.error("❌ Failed to fetch pending teachers:", err);
    }
  };

  // ✅ Approve a pending teacher
  const handleApproveTeacher = async (teacherId) => {
    if (!window.confirm("Approve this teacher?")) return;
    try {
      await API.put(`/auth/approve-teacher/${teacherId}`);
      setPendingTeachers((prev) => prev.filter((t) => t._id !== teacherId));
      alert("✅ Teacher approved successfully!");
    } catch (err) {
      console.error("❌ Approval error:", err);
      alert(err.response?.data?.message || "Failed to approve teacher");
    }
  };

  // ✅ Logout handler
  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // ✅ Basic counts
  const totalStudents = users.filter((u) => u.role === "student").length;
  const totalTeachers = users.filter((u) => u.role === "teacher").length;

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-blue-700 text-white p-6">
        <h2 className="text-2xl font-bold mb-6">Admin Panel</h2>
        <ul className="space-y-4">
          <li>
            <button
              onClick={() => navigate("/admin")}
              className="block w-full text-left hover:text-gray-300"
            >
              Dashboard
            </button>
          </li>
          <li>
            <button
              onClick={() => navigate("/profile")}
              className="block w-full text-left hover:text-gray-300"
            >
              Profile
            </button>
          </li>
          <li>
            <button
              onClick={handleLogout}
              className="block w-full text-left hover:text-gray-300"
            >
              Logout
            </button>
          </li>
        </ul>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-10">
        {/* Header */}
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-bold">
            Welcome, {user?.name || "Admin"} 👋
          </h1>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 mb-4 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}

        {/* Dashboard Summary */}
        {loading ? (
          <p className="text-center text-gray-600">Loading data...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded shadow text-center">
                <p className="text-gray-500">Total Users</p>
                <h2 className="text-3xl font-bold">{users.length}</h2>
              </div>
              <div className="bg-white p-6 rounded shadow text-center">
                <p className="text-gray-500">Students</p>
                <h2 className="text-3xl font-bold">{totalStudents}</h2>
              </div>
              <div className="bg-white p-6 rounded shadow text-center">
                <p className="text-gray-500">Teachers</p>
                <h2 className="text-3xl font-bold">{totalTeachers}</h2>
              </div>
              <div className="bg-white p-6 rounded shadow text-center">
                <p className="text-gray-500">Classes</p>
                <h2 className="text-3xl font-bold">{classes.length}</h2>
              </div>
            </div>

            {/* Pending Teacher Approvals */}
            <section className="bg-white rounded shadow p-6 mb-8">
              <h2 className="text-xl font-semibold mb-4 text-blue-700">
                Pending Teacher Approvals
              </h2>

              {pendingTeachers.length === 0 ? (
                <p className="text-gray-500 italic">No pending approvals 🎉</p>
              ) : (
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-200 text-left">
                      <th className="py-2 px-4 border">Name</th>
                      <th className="py-2 px-4 border">Email</th>
                      <th className="py-2 px-4 border">Registered On</th>
                      <th className="py-2 px-4 border text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingTeachers.map((t) => (
                      <tr key={t._id} className="hover:bg-gray-50">
                        <td className="py-2 px-4 border">{t.name}</td>
                        <td className="py-2 px-4 border">{t.email}</td>
                        <td className="py-2 px-4 border">
                          {new Date(t.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2 px-4 border text-center">
                          <button
                            onClick={() => handleApproveTeacher(t._id)}
                            className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700 transition-all"
                          >
                            Approve
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>

            {/* All Registered Users */}
            <section className="bg-white rounded shadow p-6">
              <h2 className="text-xl font-semibold mb-4 text-blue-700">
                Registered Users
              </h2>
              {users.length === 0 ? (
                <p className="text-gray-500 italic">No users found.</p>
              ) : (
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-200 text-left">
                      <th className="py-2 px-4 border">Name</th>
                      <th className="py-2 px-4 border">Email</th>
                      <th className="py-2 px-4 border">Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => (
                      <tr key={u._id} className="hover:bg-gray-50">
                        <td className="py-2 px-4 border">{u.name}</td>
                        <td className="py-2 px-4 border">{u.email}</td>
                        <td className="py-2 px-4 border capitalize">
                          {u.role}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
