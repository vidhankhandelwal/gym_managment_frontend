import apiClient from "@/lib/apiClient";
import axios from "axios";
import Cookies from "js-cookie";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface SendOtpPayload { email: string; }
export interface VerifyOtpPayload { email: string; otp: string; }
export interface RegisterPayload { full_name: string; email: string; mobile_no: string; role: string; profile_image?: File; }
export interface SetPasswordPayload { email: string; password: string; }
export interface LoginPayload { email: string; password: string; }
export interface ForgotPasswordPayload { email: string; }
export interface ResetPasswordPayload { email: string; token: string; new_password: string; }

// ── API functions ─────────────────────────────────────────────────────────────
// Auth endpoints don't need the token interceptor (pre-login), so they use
// plain axios. Protected endpoints (logout) use apiClient so 401 is handled.

export const sendOtp = async (data: SendOtpPayload) => {
  const response = await axios.post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/send-otp`, data);
  if (response.status !== 200 && response.status !== 201) throw new Error("Failed to send OTP");
  return response.data;
};

export const verifyOtp = async (data: VerifyOtpPayload) => {
  const response = await axios.post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/verify-otp`, data);
  if (response.status !== 200 && response.status !== 201) throw new Error("Failed to verify OTP");
  return response.data;
};

export const registerUser = async (data: RegisterPayload) => {
  const form = new FormData();
  form.append("full_name", data.full_name);
  form.append("email", data.email);
  form.append("mobile_no", data.mobile_no);
  form.append("role", data.role);
  if (data.profile_image) form.append("profile_image", data.profile_image);

  const response = await axios.post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/register`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (response.status !== 200 && response.status !== 201) throw new Error("Registration failed");
  return response.data;
};

export const setPassword = async (data: SetPasswordPayload) => {
  const response = await axios.post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/set-password`, data);
  if (response.status !== 200 && response.status !== 201) throw new Error("Failed to set password");
  return response.data;
};

export const loginUser = async (data: LoginPayload) => {
  const response = await axios.post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login`, data);
  if (response.status !== 200 && response.status !== 201) throw new Error("Login failed");
  return response.data;
};

export const logoutUser = async () => {
  const token = Cookies.get("token");
  if (!token) return;
  // Use apiClient so the 401 interceptor handles expired tokens on logout too
  const response = await apiClient.post("/auth/logout");
  if (response.status !== 200 && response.status !== 201) throw new Error("Logout failed");
  return response.data;
};

export const forgotPassword = async (data: ForgotPasswordPayload) => {
  const response = await axios.post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/forgot-password`, data);
  if (response.status !== 200 && response.status !== 201) throw new Error("Failed to send reset link");
  return response.data;
};

export const resetPassword = async (data: ResetPasswordPayload) => {
  const response = await axios.post(`${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/reset-password`, data);
  if (response.status !== 200 && response.status !== 201) throw new Error("Password reset failed");
  return response.data;
};
