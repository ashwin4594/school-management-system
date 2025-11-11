// frontend/src/pages/TeacherDashboard.jsx
import { useEffect, useState, useContext, useRef } from "react";
import { AuthContext } from "../context/AuthContext";
import API from "../api/axios";
import { useNavigate } from "react-router-dom";

/**
 * TeacherDashboard.jsx
 *
 * Full-featured teacher dashboard:
 * - Classes: fetch/create
 * - Students: fetch per class
 * - Attendance: mark/submit
 * - Notes: upload & list
 * - Approvals: pending students (approve)
 * - Approved students: list, view details, search
 * - Student detail modal: view/update marks/progress/delete
 */

export default function TeacherDashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  // -------------------------
  // STATE MANAGEMENT
  // -------------------------
  const [classes, setClasses] = useState([]);
  const [newClass, setNewClass] = useState({ name: "", section: "" });
  const [selectedClass, setSelectedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [notes, setNotes] = useState([]);
  const [noteFile, setNoteFile] = useState(null);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteDescription, setNoteDescription] = useState("");
  const [pendingStudents, setPendingStudents] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [approvedStudents, setApprovedStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const mountedRef = useRef(true);

  // -------------------------
  // MOUNT CHECK
  // -------------------------
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // -------------------------
  // AUTH HEADER
  // -------------------------
  const getAuthHeader = () => {
    const token =
      localStorage.getItem("accessToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("refreshToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // -------------------------
  // FETCH CLASSES
  // -------------------------
  const fetchClasses = async () => {
    try {
      setLoading(true);
      const { data } = await API.get("/teacher/classes", {
        headers: getAuthHeader(),
      });
      setClasses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("fetchClasses error:", err);
      setClasses([]);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  // -------------------------
  // CREATE CLASS
  // -------------------------
  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!newClass.name.trim()) return alert("Class name is required");
    try {
      setActionLoading(true);
      const { data } = await API.post("/teacher/classes", newClass, {
        headers: getAuthHeader(),
      });
      if (data && data._id) setClasses((prev) => [...prev, data]);
      else fetchClasses();
      setNewClass({ name: "", section: "" });
      alert("Class created successfully");
    } catch (err) {
      console.error("handleCreateClass error:", err);
      alert(err.response?.data?.message || "Failed to create class");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  // -------------------------
  // FETCH STUDENTS
  // -------------------------
  const fetchStudents = async (classId) => {
    try {
      setLoading(true);
      const { data } = await API.get(
        `/teacher/classes/${classId}/students`,
        { headers: getAuthHeader() }
      );
      setStudents(Array.isArray(data) ? data : []);
      setSelectedClass(classId);
      setAttendance({});
    } catch (err) {
      console.error("fetchStudents error:", err);
      setStudents([]);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  // -------------------------
  // ATTENDANCE
  // -------------------------
  const handleAttendanceChange = (studentId, status) => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const submitAttendance = async () => {
    if (!selectedClass) return alert("Select a class first");
    const records = Object.entries(attendance).map(([studentId, status]) => ({
      student: studentId,
      status,
    }));
    if (records.length === 0) return alert("No attendance selected");
    try {
      setActionLoading(true);
      await API.post(
        `/teacher/classes/${selectedClass}/attendance`,
        { date: new Date(), records },
        { headers: getAuthHeader() }
      );
      alert("Attendance submitted");
      setAttendance({});
    } catch (err) {
      console.error("submitAttendance error:", err);
      alert(err.response?.data?.message || "Failed to submit attendance");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  // -------------------------
  // NOTES
  // -------------------------
  const fetchNotes = async () => {
    try {
      const { data } = await API.get("/teacher/notes", {
        headers: getAuthHeader(),
      });
      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("fetchNotes error:", err);
      setNotes([]);
    }
  };

  const handleUploadNote = async (e) => {
    e.preventDefault();
    if (!selectedClass) return alert("Select a class first");
    if (!noteTitle.trim()) return alert("Please enter a title");
    try {
      setActionLoading(true);
      const formData = new FormData();
      formData.append("title", noteTitle);
      formData.append("description", noteDescription || "");
      if (noteFile) formData.append("file", noteFile);
      await API.post(`/teacher/classes/${selectedClass}/notes`, formData, {
        headers: {
          ...getAuthHeader(),
          "Content-Type": "multipart/form-data",
        },
      });
      fetchNotes();
      setNoteTitle("");
      setNoteDescription("");
      setNoteFile(null);
      alert("Note uploaded");
    } catch (err) {
      console.error("handleUploadNote error:", err);
      alert(err.response?.data?.message || "Failed to upload note");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  // -------------------------
  // PENDING / APPROVED STUDENTS + PARENTS
  // -------------------------
  const fetchPendingStudents = async () => {
    try {
      setPendingLoading(true);
      const { data } = await API.get("/auth/pending-students", {
        headers: getAuthHeader(),
      });
      setPendingStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("fetchPendingStudents error:", err);
      setPendingStudents([]);
    } finally {
      if (mountedRef.current) setPendingLoading(false);
    }
  };

  const handleApproveStudent = async (studentId) => {
    if (!window.confirm("Approve this student or parent?")) return;
    try {
      setActionLoading(true);
      await API.put(`/auth/approve-student/${studentId}`, {}, {
        headers: getAuthHeader(),
      });
      setPendingStudents((prev) => prev.filter((s) => s._id !== studentId));
      fetchApprovedStudents();
      alert("User approved successfully");
    } catch (err) {
      console.error("handleApproveStudent error:", err);
      alert(err.response?.data?.message || "Failed to approve user");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  const fetchApprovedStudents = async () => {
    try {
      const { data } = await API.get("/auth/approved-students", {
        headers: getAuthHeader(),
      });
      setApprovedStudents(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("fetchApprovedStudents error:", err);
      setApprovedStudents([]);
    }
  };

  // -------------------------
  // STUDENT DETAILS / UPDATE
  // -------------------------
  const handleViewStudentDetails = async (studentId) => {
    try {
      setActionLoading(true);
      const { data } = await API.get(`/teacher/student/${studentId}`, {
        headers: getAuthHeader(),
      });
      setSelectedStudent(data);
    } catch (err) {
      console.error("handleViewStudentDetails error:", err);
      alert(err.response?.data?.message || "Failed to fetch student details");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  const handleUpdateMarks = async (studentId, newMarks) => {
    try {
      setActionLoading(true);
      await API.put(`/teacher/student/${studentId}/marks`, { marks: newMarks }, { headers: getAuthHeader() });
      alert("Marks updated");
      if (selectedStudent && selectedStudent._id === studentId) {
        handleViewStudentDetails(studentId);
      }
      fetchApprovedStudents();
    } catch (err) {
      console.error("handleUpdateMarks error:", err);
      alert(err.response?.data?.message || "Failed to update marks");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  const handleUpdateProgress = async (studentId, progress) => {
    try {
      setActionLoading(true);
      await API.put(`/teacher/student/${studentId}/progress`, { progress }, { headers: getAuthHeader() });
      alert("Progress updated");
      if (selectedStudent && selectedStudent._id === studentId) {
        handleViewStudentDetails(studentId);
      }
      fetchApprovedStudents();
    } catch (err) {
      console.error("handleUpdateProgress error:", err);
      alert(err.response?.data?.message || "Failed to update progress");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  const handleDeleteStudent = async (studentId) => {
    if (!window.confirm("Delete this student? This cannot be undone.")) return;
    try {
      setActionLoading(true);
      await API.delete(`/teacher/student/${studentId}`, { headers: getAuthHeader() });
      alert("Student deleted");
      setApprovedStudents((prev) => prev.filter((s) => s._id !== studentId));
      if (selectedStudent && (selectedStudent._id === studentId || selectedStudent.id === studentId)) {
        setSelectedStudent(null);
      }
    } catch (err) {
      console.error("handleDeleteStudent error:", err);
      alert(err.response?.data?.message || "Failed to delete student");
    } finally {
      if (mountedRef.current) setActionLoading(false);
    }
  };

  // -------------------------
  // SEARCH HELPER
  // -------------------------
  const searchStudents = async (q) => {
    setSearchQuery(q);
    if (!q || q.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    try {
      const { data } = await API.get(`/teacher/search-students?query=${encodeURIComponent(q)}`, { headers: getAuthHeader() });
      setSearchResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("searchStudents error:", err);
      setSearchResults([]);
    }
  };

  // -------------------------
  // LIFECYCLE
  // -------------------------
  useEffect(() => {
    fetchClasses();
    fetchNotes();
    fetchPendingStudents();
    fetchApprovedStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // -------------------------
  // UI
  // -------------------------
  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-blue-700 text-white p-6">
        <h2 className="text-2xl font-bold mb-6">Teacher Panel</h2>
        <div className="mb-4">Hello, <strong>{user?.name}</strong></div>
        <ul className="space-y-4">
          <li>
            <button onClick={() => navigate("/profile")} className="block w-full text-left hover:text-gray-300">My Profile</button>
          </li>
          <li>
            <button onClick={() => { logout(); navigate("/"); }} className="block w-full text-left hover:text-gray-300">Logout</button>
          </li>
        </ul>
      </aside>

      {/* Main */}
      <main className="flex-1 p-8">
        <h1 className="text-3xl font-bold mb-6">Welcome, {user?.name || "Teacher"}</h1>

        {/* Approvals */}
        <section className="bg-white p-6 rounded shadow mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Pending Student / Parent Approvals</h2>
            <div className="space-x-2">
              <button onClick={fetchPendingStudents} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">Refresh</button>
              <button onClick={() => fetchApprovedStudents()} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">Load Approved</button>
            </div>
          </div>

          {pendingLoading ? (
            <p className="text-gray-500">Loading pending users...</p>
          ) : pendingStudents.length === 0 ? (
            <p className="text-gray-500 italic">No pending users 🎉</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-gray-200 text-left">
                    <th className="py-2 px-4 border">Name</th>
                    <th className="py-2 px-4 border">Email</th>
                    <th className="py-2 px-4 border">Role</th>
                    <th className="py-2 px-4 border">Registered</th>
                    <th className="py-2 px-4 border text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingStudents.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50">
                      <td className="py-2 px-4 border">{s.name}</td>
                      <td className="py-2 px-4 border">{s.email}</td>
                      <td className="py-2 px-4 border">{s.role}</td>
                      <td className="py-2 px-4 border">{new Date(s.createdAt).toLocaleDateString()}</td>
                      <td className="py-2 px-4 border text-center">
                        <button disabled={actionLoading} onClick={() => handleApproveStudent(s._id)} className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700">Approve</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Approved Students + Search */}
        <section className="bg-white p-6 rounded shadow mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-blue-700">Approved Students & Parents</h2>
            <div className="flex gap-2">
              <input value={searchQuery} onChange={(e) => searchStudents(e.target.value)} placeholder="Search by name or email" className="border p-2 rounded" />
              <button onClick={() => { setSearchQuery(""); setSearchResults([]); fetchApprovedStudents(); }} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">Reset</button>
            </div>
          </div>

          {searchQuery && searchResults.length > 0 && (
            <div className="mb-4">
              <p className="text-sm text-gray-600">Showing search results:</p>
              <div className="max-h-40 overflow-auto">
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-200">
                      <th className="py-2 px-4 border">Name</th>
                      <th className="py-2 px-4 border">Email</th>
                      <th className="py-2 px-4 border">Role</th>
                      <th className="py-2 px-4 border">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.map((s) => (
                      <tr key={s._id} className="hover:bg-gray-50">
                        <td className="py-2 px-4 border">{s.name}</td>
                        <td className="py-2 px-4 border">{s.email}</td>
                        <td className="py-2 px-4 border">{s.role}</td>
                        <td className="py-2 px-4 border">
                          <button onClick={() => handleViewStudentDetails(s._id)} className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">View</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(!searchQuery || searchResults.length === 0) && (
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse">
                <thead>
                  <tr className="bg-gray-200 text-left">
                    <th className="py-2 px-4 border">Name</th>
                    <th className="py-2 px-4 border">Email</th>
                    <th className="py-2 px-4 border">Role</th>
                    <th className="py-2 px-4 border">Registered</th>
                    <th className="py-2 px-4 border text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {approvedStudents.map((s) => (
                    <tr key={s._id} className="hover:bg-gray-50">
                      <td className="py-2 px-4 border">{s.name}</td>
                      <td className="py-2 px-4 border">{s.email}</td>
                      <td className="py-2 px-4 border">{s.role}</td>
                      <td className="py-2 px-4 border">{new Date(s.createdAt).toLocaleDateString()}</td>
                      <td className="py-2 px-4 border text-center">
                        <div className="flex gap-2 justify-center">
                          <button onClick={() => handleViewStudentDetails(s._id)} className="bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">View</button>
                          <button onClick={() => handleDeleteStudent(s._id)} className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Student Details Modal */}
        {selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <div className="bg-white max-w-3xl w-full rounded-lg shadow-lg p-6 relative">
              <button onClick={() => setSelectedStudent(null)} className="absolute right-4 top-4 text-gray-600 hover:text-black">✖</button>
              <h3 className="text-2xl font-bold mb-2">{selectedStudent.name}</h3>
              <p className="mb-2"><strong>Email:</strong> {selectedStudent.email}</p>
              <p className="mb-4"><strong>Role:</strong> {selectedStudent.role}</p>
              <p className="mb-4"><strong>Registered:</strong> {new Date(selectedStudent.registeredAt || selectedStudent.createdAt || Date.now()).toLocaleDateString()}</p>

              <div className="mb-4">
                <h4 className="font-semibold">Progress</h4>
                <div className="w-full bg-gray-200 h-3 rounded">
                  <div style={{ width: `${selectedStudent.progress || 0}%` }} className="h-3 rounded bg-green-500"></div>
                </div>
                <div className="flex gap-2 mt-2">
                  <input type="number" min="0" max="100" defaultValue={selectedStudent.progress || 0} id="progress-input" className="border p-1 rounded w-24" />
                  <button onClick={() => {
                    const val = Number(document.getElementById("progress-input").value || 0);
                    handleUpdateProgress(selectedStudent._id || selectedStudent.id, val);
                  }} className="px-3 py-1 bg-indigo-600 text-white rounded">Update Progress</button>
                </div>
              </div>

              <div className="mb-4">
                <h4 className="font-semibold">Marks</h4>
                {selectedStudent.marks?.length ? (
                  <table className="min-w-full border-collapse mb-2">
                    <thead>
                      <tr className="bg-gray-200">
                        <th className="py-2 px-4 border">Subject</th>
                        <th className="py-2 px-4 border">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedStudent.marks.map((m, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-4 border">{m.subject}</td>
                          <td className="py-2 px-4 border">{m.score}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="text-gray-500 italic">No marks available</p>
                )}

                {/* Quick edit marks: JSON */}
                <div className="mt-2">
                  <textarea id="marks-json" defaultValue={JSON.stringify(selectedStudent.marks || [], null, 2)} className="w-full border rounded p-2 h-28" />
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => {
                      try {
                        const newMarks = JSON.parse(document.getElementById("marks-json").value || "[]");
                        handleUpdateMarks(selectedStudent._id || selectedStudent.id, newMarks);
                      } catch (e) {
                        alert("Invalid JSON for marks");
                      }
                    }} className="px-3 py-1 bg-indigo-600 text-white rounded">Save Marks</button>
                    <button onClick={() => {
                      document.getElementById("marks-json").value = JSON.stringify(selectedStudent.marks || [], null, 2);
                    }} className="px-3 py-1 bg-gray-100 rounded">Reset</button>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold">Attendance Summary</h4>
                {selectedStudent.attendance ? (
                  <div className="mt-2">
                    <p>Present: {selectedStudent.attendance.present ?? selectedStudent.attendance.presentCount ?? 0}</p>
                    <p>Absent: {selectedStudent.attendance.absent ?? selectedStudent.attendance.absentCount ?? 0}</p>
                  </div>
                ) : (
                  <p className="text-gray-500 italic">No attendance data</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Create Class */}
        <section className="bg-white p-6 rounded shadow mb-8">
          <h3 className="text-lg font-semibold mb-3">Create New Class</h3>
          <form onSubmit={handleCreateClass} className="flex gap-3 items-center flex-wrap">
            <input value={newClass.name} onChange={(e) => setNewClass((p) => ({ ...p, name: e.target.value }))} placeholder="Class name" className="border p-2 rounded" required />
            <input value={newClass.section} onChange={(e) => setNewClass((p) => ({ ...p, section: e.target.value }))} placeholder="Section (optional)" className="border p-2 rounded" />
            <button type="submit" disabled={actionLoading} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Create</button>
          </form>
        </section>

        {/* My Classes */}
        <section className="bg-white p-6 rounded shadow mb-8">
          <h3 className="text-lg font-semibold mb-3">My Classes</h3>
          {loading ? <p>Loading classes...</p> : (
            classes.length === 0 ? <p className="text-gray-500 italic">No classes yet</p> : (
              <ul className="space-y-2">
                {classes.map((c) => (
                  <li key={c._id}>
                    <button onClick={() => fetchStudents(c._id)} className={`w-full text-left p-3 rounded ${selectedClass === (c._id || c.id) ? "bg-blue-600 text-white" : "bg-gray-100 hover:bg-gray-200"}`}>
                      {c.name} {c.section ? `(${c.section})` : ""}
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
        </section>

        {/* Attendance for selected class */}
        {selectedClass && (
          <section className="bg-white p-6 rounded shadow mb-8">
            <h3 className="text-lg font-semibold mb-3">Mark Attendance</h3>
            {students.length === 0 ? (
              <p className="text-gray-500 italic">No students in this class</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-200 text-left">
                      <th className="py-2 px-4 border">Student</th>
                      <th className="py-2 px-4 border">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => {
                      const stId = s._id || (s.user && s.user._id) || s.id;
                      const displayName = s.user?.name ?? s.name ?? "Unnamed";
                      return (
                        <tr key={stId} className="hover:bg-gray-50">
                          <td className="py-2 px-4 border">{displayName}</td>
                          <td className="py-2 px-4 border">
                            <select value={attendance[stId] ?? ""} onChange={(e) => handleAttendanceChange(stId, e.target.value)} className="border p-1 rounded">
                              <option value="">--Select--</option>
                              <option value="present">Present</option>
                              <option value="absent">Absent</option>
                              <option value="leave">Leave</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="mt-4">
                  <button onClick={submitAttendance} disabled={actionLoading} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">Submit Attendance</button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Upload Notes */}
        {selectedClass && (
          <section className="bg-white p-6 rounded shadow mb-8">
            <h3 className="text-lg font-semibold mb-3">Upload Notes</h3>
            <form onSubmit={handleUploadNote} className="flex flex-col gap-3">
              <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Title" className="border p-2 rounded" required />
              <input value={noteDescription} onChange={(e) => setNoteDescription(e.target.value)} placeholder="Description (optional)" className="border p-2 rounded" />
              <input type="file" onChange={(e) => setNoteFile(e.target.files?.[0] ?? null)} />
              <div>
                <button disabled={actionLoading} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Upload</button>
              </div>
            </form>
          </section>
        )}

        {/* Notes list */}
        <section className="bg-white p-6 rounded shadow mb-8">
          <h3 className="text-lg font-semibold mb-3">My Notes</h3>
          {notes.length === 0 ? (
            <p className="text-gray-500 italic">No notes uploaded</p>
          ) : (
            <ul className="space-y-3">
              {notes.map((n) => (
                <li key={n._id} className="border p-3 rounded">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold">{n.title}</p>
                      <p className="text-sm text-gray-600">{n.description}</p>
                      {n.file && (
                        <a href={`http://localhost:5000${n.file}`} target="_blank" rel="noreferrer" className="text-blue-600 underline text-sm">View File</a>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">{new Date(n.createdAt || n.created || Date.now()).toLocaleDateString()}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
