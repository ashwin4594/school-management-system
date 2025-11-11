import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../api/axios";

export default function Signup() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "student", // default
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Handle input change
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const { data } = await API.post("/auth/register", formData);
      console.log("✅ Signup Response:", data);

      setMessage(data.message);

      // 🧠 If teacher/student needs approval, show message then redirect
      if (
        data.message.includes("Awaiting admin approval") ||
        data.message.includes("Awaiting teacher approval")
      ) {
        setTimeout(() => navigate("/"), 3000);
        return;
      }

      // ✅ If auto-login (for parent/admin)
      if (data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        navigate("/");
      }
    } catch (err) {
      console.error("❌ Signup Error:", err);
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="bg-white shadow-xl rounded-lg p-8 w-96">
        <h2 className="text-2xl font-bold mb-6 text-center text-blue-700">
          Create Your Account
        </h2>

        {/* Messages */}
        {message && (
          <p className="bg-green-100 text-green-700 text-sm text-center p-2 rounded mb-4">
            {message}
          </p>
        )}
        {error && (
          <p className="bg-red-100 text-red-700 text-sm text-center p-2 rounded mb-4">
            {error}
          </p>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={formData.name}
            onChange={handleChange}
            className="border p-2 w-full mb-4 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            required
          />

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={formData.email}
            onChange={handleChange}
            className="border p-2 w-full mb-4 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            required
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            className="border p-2 w-full mb-6 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            required
          />

          {/* Role Dropdown */}
          <select
            name="role"
            value={formData.role}
            onChange={handleChange}
            className="border p-2 w-full mb-6 rounded focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="parent">Parent</option>
          </select>

          <button
            type="submit"
            className="bg-blue-600 text-white w-full py-2 rounded hover:bg-blue-700 transition-all"
          >
            Sign Up
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-sm text-gray-600 mt-4">
          Already have an account?{" "}
          <Link
            to="/"
            className="text-blue-600 hover:underline font-semibold"
          >
            Login Here
          </Link>
        </p>
      </div>
    </div>
  );
}
