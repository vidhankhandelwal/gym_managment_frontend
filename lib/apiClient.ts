import axios from "axios";
import Cookies from "js-cookie";

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
});

// Attach token to every request
apiClient.interceptors.request.use((config) => {
  const token = Cookies.get("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401 — clear session and redirect to login with session-expired flag
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      Cookies.remove("token");
      Cookies.remove("user");
      // Only redirect in browser context
      if (typeof window !== "undefined") {
        window.location.href = "/login?session=expired";
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
