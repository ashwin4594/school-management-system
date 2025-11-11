import { useEffect, useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import API from "../api/axios";
import { useNavigate } from "react-router-dom";

export default function StudentDashboard() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [notes, setNotes] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch student info from backend
  const fetchStudentData = async () => {
    try {
      const { data } = await API.get(`/teacher/student/${user.id}`); // reusing same endpoint
      setProfile(data);
    } catch (err) {
      console.error("fetchStudentData error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch notes uploaded by teachers
  const fetchNotes = async () => {
    try {
      const { data } = await API.get("/teacher/notes");
      setNotes(data);
    } catch (err) {
      console.error("fetchNotes error:", err);
    }
  };

  // Fetch attendance
  const fetchAttendance = async () => {
    try {
      const { data } = await API.get(`/teacher/student/${user.id}/attendance`);
      setAttendance(data);
    } catch (err) {
      console.error("fetchAttendance error:", err);
    }
  };

  useEffect(() => {
    fetchStudentData();
    fetchNotes();
    fetchAttendance();
  }, []);

  if (loading)
    return (
      <div className="flex justify-center items-center h-screen text-xl">
        Loading your dashboard...
      </div>
    );

  return (
    <div className="flex min-h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-green-700 text-white p-6">
        <h2 className="text-2xl font-bold mb-6">Student Panel</h2>
        <ul className="space-y-4">
          <li>
            <button
              onClick={() => navigate("/profile")}
              className="block w-full text-left hover:text-gray-300"
            >
              My Profile
            </button>
          </li>
          <li>
            <button
              onClick={() => {
                logout();
                navigate("/");
              }}
              className="block w-full text-left hover:text-gray-300"
            >
              Logout
            </button>
          </li>
        </ul>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-10">
        <h1 className="text-3xl font-bold mb-6 text-green-700">
          Welcome, {profile?.name || user?.name} 👋
        </h1>

        {/* Progress Section */}
        <div className="bg-white p-6 rounded shadow mb-8">
          <h2 className="text-xl font-semibold mb-4">Learning Progress</h2>
          <div className="w-full bg-gray-200 h-3 rounded-full">
            <div
              className="bg-green-500 h-3 rounded-full"
              style={{ width: `${profile?.progress || 0}%` }}
            ></div>
          </div>
          <p className="text-sm mt-2 text-gray-600">
            {profile?.progress || 0}% course completed
          </p>
        </div>

        {/* Marks Section */}
        <div className="bg-white p-6 rounded shadow mb-8">
          <h2 className="text-xl font-semibold mb-4">Your Marks</h2>
          {profile?.marks?.length ? (
            <table className="min-w-full border-collapse">
              <thead>
                <tr className="bg-gray-200 text-left">
                  <th className="py-2 px-4 border">Subject</th>
                  <th className="py-2 px-4 border">Score</th>
                </tr>
              </thead>
              <tbody>
                {profile.marks.map((m, i) => (
                  <tr key={i} className="hover:bg-gray-50">
                    <td className="py-2 px-4 border">{m.subject}</td>
                    <td className="py-2 px-4 border">{m.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-gray-500 italic">No marks available yet.</p>
          )}
        </div>

        {/* Attendance Section */}
        <div className="bg-white p-6 rounded shadow mb-8">
          <h2 className="text-xl font-semibold mb-4">Attendance Summary</h2>
          <p className="text-gray-700">
            <strong>Days Present:</strong> {profile?.attendance?.present || 0}
          </p>
          <p className="text-gray-700">
            <strong>Days Absent:</strong> {profile?.attendance?.absent || 0}
          </p>
        </div>

        {/* Notes Section */}
        <div className="bg-white p-6 rounded shadow">
          <h2 className="text-xl font-semibold mb-4">Notes From Teachers</h2>
          {notes.length === 0 ? (
            <p className="text-gray-500 italic">No notes uploaded yet.</p>
          ) : (
            <ul className="space-y-3">
              {notes.map((note) => (
                <li key={note._id} className="border p-3 rounded">
                  <p className="font-semibold">{note.title}</p>
                  <p className="text-sm text-gray-600">{note.description}</p>
                  {note.file && (
                    <a
                      href={`http://localhost:5000${note.file}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-600 underline text-sm"
                    >
                      View File
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
}
