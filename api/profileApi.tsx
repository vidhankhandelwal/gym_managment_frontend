import apiClient from "@/lib/apiClient";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ProfileData {
  _id: string;
  full_name: string;
  email: string;
  mobile_no: string;
  role: string;
  profile_image?: string;
  status?: string;
  createdAt?: string;
  last_login?: string;
}

export interface UpdateProfilePayload {
  full_name?: string;
  mobile_no?: string;
  profile_image?: File;
}

// ── API functions ─────────────────────────────────────────────────────────────

export const fetchProfile = async (): Promise<ProfileData> => {
  const response = await apiClient.get("/profile");
  if (response.status !== 200) throw new Error("Failed to fetch profile");
  return response.data.user;
};

export const patchProfile = async (data: UpdateProfilePayload): Promise<ProfileData> => {
  const form = new FormData();
  if (data.full_name) form.append("full_name", data.full_name);
  if (data.mobile_no) form.append("mobile_no", data.mobile_no);
  if (data.profile_image) form.append("profile_image", data.profile_image);

  const response = await apiClient.put("/profile", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (response.status !== 200 && response.status !== 201)
    throw new Error("Failed to update profile");
  return response.data.user;
};
