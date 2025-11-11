import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api", // ✅ Ensure this matches your backend URL
  withCredentials: false, // set to true if using cookies later
});

// ============================
// 🔁 Refresh Token Handling
// ============================
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

// ============================
// 🚀 Request Interceptor
// ============================
API.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem("accessToken") || localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Default Content-Type header (prevents undefined)
    if (!config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ============================
// ⚙️ Response Interceptor
// ============================
API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // ✅ Fix: Handle network failure (no backend response)
    if (!error.response) {
      console.error("Network error:", error);
      return Promise.reject({ message: "Network error, please try again." });
    }

    // ✅ Unauthorized (401) → Try to refresh once
    if (error.response.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      if (isRefreshing) {
        // If another request is already refreshing → wait
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = "Bearer " + token;
            return API(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      isRefreshing = true;
      const refreshToken = localStorage.getItem("refreshToken");

      // ❌ No refresh token → force logout
      if (!refreshToken) {
        clearAuthStorage();
        window.location.href = "/";
        return Promise.reject(error);
      }

      try {
        // ✅ Request new access token
        const { data } = await axios.post(
          "http://localhost:5000/api/auth/refresh",
          { refreshToken }
        );

        const newToken = data.accessToken;
        localStorage.setItem("accessToken", newToken);

        // Continue queued requests
        processQueue(null, newToken);

        // Retry original request
        originalRequest.headers.Authorization = "Bearer " + newToken;
        return API(originalRequest);
      } catch (err) {
        processQueue(err, null);
        clearAuthStorage();
        window.location.href = "/";
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    // ✅ Handle 403 or 498 → token invalid or expired
    if (
      error.response &&
      (error.response.status === 403 || error.response.status === 498)
    ) {
      console.warn("⚠️ Token invalid or expired. Logging out...");
      clearAuthStorage();
      window.location.href = "/";
    }

    return Promise.reject(error);
  }
);

// ============================
// 🧹 Helper: Logout Cleaner
// ============================
export const clearAuthStorage = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
};

export default API;
