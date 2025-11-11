import { useEffect, useState, useContext } from "react";
import API from "../api/axios";
import { AuthContext } from "../context/AuthContext";

export default function Profile() {
  const { user, login } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const { data } = await API.get("/users/me");
      setProfile(data);
      setName(data.name);
      setEmail(data.email);
    } catch {
      setError("Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const { data } = await API.put("/users/me", { name, email });
      setProfile(data);
      setSuccess("Profile updated successfully!");

      const updated = { ...user, name: data.name, email: data.email };
      localStorage.setItem("user", JSON.stringify(updated));
      login({
        user: updated,
        accessToken: localStorage.getItem("accessToken"),
        refreshToken: localStorage.getItem("refreshToken"),
      });
    } catch {
      setError("Update failed");
    }
  };

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setPreview(URL.createObjectURL(file));
    const formData = new FormData();
    formData.append("image", file);

    try {
      const { data } = await API.post("/users/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setProfile((prev) => ({ ...prev, profile_picture: data.profile_picture }));

      const updated = { ...user, profile_picture: data.profile_picture };
      localStorage.setItem("user", JSON.stringify(updated));
      login({
        user: updated,
        accessToken: localStorage.getItem("accessToken"),
        refreshToken: localStorage.getItem("refreshToken"),
      });

      setSuccess("Profile picture updated!");
    } catch {
      setError("Failed to upload image");
    }
  };

  if (loading) return <p className="text-center py-10">Loading...</p>;

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <div className="bg-white shadow-lg rounded-lg p-8 w-96">
        <h2 className="text-2xl font-bold mb-6 text-center text-blue-700">
          My Profile
        </h2>

        {success && (
          <p className="text-green-600 bg-green-100 p-2 text-sm text-center mb-4 rounded">
            {success}
          </p>
        )}
        {error && (
          <p className="text-red-600 bg-red-100 p-2 text-sm text-center mb-4 rounded">
            {error}
          </p>
        )}

        <div className="flex flex-col items-center mb-4">
          <img
            src={
              preview ||
              (profile?.profile_picture
                ? `http://localhost:5000${profile.profile_picture}`
                : "https://via.placeholder.com/100")
            }
            alt="Profile"
            className="w-24 h-24 rounded-full object-cover mb-3 border"
          />
          <input
            type="file"
            accept="image/*"
            onChange={handleImageChange}
            className="text-sm text-gray-600"
          />
        </div>

        <form onSubmit={handleUpdate}>
          <label className="block mb-2 text-gray-700 font-semibold">Name</label>
          <input
            type="text"
            className="border p-2 w-full mb-4 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label className="block mb-2 text-gray-700 font-semibold">Email</label>
          <input
            type="email"
            className="border p-2 w-full mb-6 rounded focus:ring-2 focus:ring-blue-500 outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <button
            type="submit"
            className="bg-blue-600 text-white w-full py-2 rounded hover:bg-blue-700 transition-all"
          >
            Update Profile
          </button>
        </form>
      </div>
    </div>
  );
}
