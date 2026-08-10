import apiClient from "@/lib/apiClient";

export interface GymLocation {
  address: string;
  landmark?: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  google_map_link?: string;
}

export interface GymTimingSlot {
  open: string;
  close: string;
}

export interface GymTimings {
  monday_to_saturday: GymTimingSlot;
  sunday: GymTimingSlot;
}

export interface CreateGymPayload {
  gym_name: string;
  description?: string;
  contact_number: string;
  whatsapp_number?: string;
  email: string;
  website?: string;
  location: GymLocation;
  gym_timings: GymTimings;
  facilities?: string[];
  special_features?: string[];
  logo?: File;
  cover_image?: File;
  media?: File[];
}

export interface GymOwnerPopulated {
  _id: string;
  email: string;
  profile_image?: string;
  full_name: string;
  mobile_no?: string;
}

export interface GymMediaItem {
  _id: string;
  url: string;
  resource_type: "image" | "video";
  public_id: string;
}

export interface GymResponse {
  _id: string;
  /** Can be a string ID or a populated owner object */
  owner_id: string | GymOwnerPopulated;
  gym_name: string;
  gym_slug: string;
  logo?: string;
  cover_image?: string;
  description?: string;
  contact_number: string;
  whatsapp_number?: string;
  email: string;
  website?: string;
  location: GymLocation;
  gym_timings: GymTimings;
  facilities: string[];
  special_features: string[];
  media: GymMediaItem[];
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateGymPayload extends Partial<CreateGymPayload> {
  remove_media?: string[];
  remove_logo?: boolean;
  remove_cover_image?: boolean;
}

// ── API functions

//  Fetch gym by owner ID (falls back to owner_id lookup on the backend).
export const fetchGymByOwner = async (ownerId: string): Promise<GymResponse> => {
  const response = await apiClient.get(`/gym/${ownerId}`);
  return response.data.gym ?? response.data;
};

// createGym
export const createGym = async (data: CreateGymPayload): Promise<GymResponse> => {
  const form = buildGymFormData(data);
  const response = await apiClient.post("/gym", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  if (response.status !== 200 && response.status !== 201)
    throw new Error("Failed to create gym");
  return response.data.gym;
};

// Update a gym by its _id.

export const updateGym = async (gymId: string, data: UpdateGymPayload): Promise<GymResponse> => {
  const form = buildGymFormData(data);

  // Media IDs to remove — always send as a JSON array so the backend
  // receives an array whether there's 1 ID or many
  if (data.remove_media?.length) {
    form.append("remove_media", JSON.stringify(data.remove_media));
  }

  // Signal the backend to delete the existing logo / cover
  if (data.remove_logo) form.append("remove_logo", "true");
  if (data.remove_cover_image) form.append("remove_cover_image", "true");

  const response = await apiClient.put(`/gym/${gymId}`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data.gym ?? response.data;
};

// ── Trainer API ───────────────────────────────────────────────────────────────

export interface TrainerUserPopulated {
  _id: string;
  email: string;
  full_name: string;
  mobile_no?: string;
  profile_image?: string | null;
  status?: string;
  last_login?: string | null;
}

export interface TrainerResponse {
  _id: string;
  user_id: TrainerUserPopulated;
  gym_id: string;
  employee_id?: string;
  joining_date?: string;
  specialization?: string[];
  qualification?: string;
  certifications?: { name: string; image?: string }[];
  experience_years?: number;
  salary?: number;
  shift?: string;
  working_days?: string[];
  assigned_members?: string[];
  max_members?: number;
  rating?: number;
  total_clients?: number;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_number?: string;
  aadhar_number?: string;
  notes?: string;
  profile_image?: string | null;
  aadhar_front_image?: string;
  aadhar_back_image?: string;
  certificate_images?: string[];
  status?: string;
  createdAt: string;
  updatedAt: string;
}

export const fetchTrainersByGym = async (gymId: string): Promise<TrainerResponse[]> => {
  const response = await apiClient.get(`/gym/${gymId}/trainers`);
  return response.data.trainers ?? response.data;
};

// Set / reset trainer password — both use POST /gym/trainers/:id/set-password
export const setTrainerPassword = async (trainerId: string, password: string): Promise<void> => {
  await apiClient.post(`/gym/trainers/${trainerId}/set-password`, { password });
};

export const resetTrainerPassword = async (trainerId: string, password: string): Promise<void> => {
  await apiClient.post(`/gym/trainers/${trainerId}/set-password`, { password });
};

export interface TrainerCertification {
  name: string;
  image?: File | null; // certificate image file (index-mapped)
}

export interface AddTrainerPayload {
  email: string;
  full_name: string;
  mobile_no: string;
  password: string;
  employee_id?: string;
  joining_date?: string;
  specialization?: string[];
  qualification?: string;
  certifications?: TrainerCertification[];
  experience_years?: number;
  salary?: number;
  shift?: string;
  working_days?: string[];
  max_members?: number;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_number?: string;
  aadhar_number?: string;
  notes?: string;
  // file fields
  profile_image?: File | null;
  aadhar_front_image?: File | null;
  aadhar_back_image?: File | null;
}

export const sendTrainerOtp = async (email: string): Promise<void> => {
  await apiClient.post("/gym/trainers/send-otp", { email });
};

export const verifyTrainerOtp = async (email: string, otp: string): Promise<void> => {
  await apiClient.post("/gym/trainers/verify-otp", { email, otp });
};

export const addTrainer = async (data: AddTrainerPayload): Promise<void> => {
  const form = new FormData();

  // required scalar fields
  form.append("email", data.email);
  form.append("full_name", data.full_name);
  form.append("mobile_no", data.mobile_no);
  form.append("password", data.password);

  // optional scalar fields
  if (data.employee_id) form.append("employee_id", data.employee_id);
  if (data.joining_date) form.append("joining_date", data.joining_date);
  if (data.qualification) form.append("qualification", data.qualification);
  if (data.experience_years != null) form.append("experience_years", String(data.experience_years));
  if (data.salary != null) form.append("salary", String(data.salary));
  if (data.shift) form.append("shift", data.shift);
  if (data.max_members != null) form.append("max_members", String(data.max_members));
  if (data.address) form.append("address", data.address);
  if (data.emergency_contact_name) form.append("emergency_contact_name", data.emergency_contact_name);
  if (data.emergency_contact_number) form.append("emergency_contact_number", data.emergency_contact_number);
  if (data.aadhar_number) form.append("aadhar_number", data.aadhar_number);
  if (data.notes) form.append("notes", data.notes);

  // JSON-stringified arrays
  if (data.specialization?.length) form.append("specialization", JSON.stringify(data.specialization));
  if (data.working_days?.length) form.append("working_days", JSON.stringify(data.working_days));
  if (data.certifications?.length) {
    form.append("certifications", JSON.stringify(data.certifications.map((c) => ({ name: c.name }))));
  }

  // file fields
  if (data.profile_image instanceof File) form.append("profile_image", data.profile_image);
  if (data.aadhar_front_image instanceof File) form.append("aadhar_front_image", data.aadhar_front_image);
  if (data.aadhar_back_image instanceof File) form.append("aadhar_back_image", data.aadhar_back_image);

  // certificate_images — index maps to certifications[index]
  data.certifications?.forEach((cert) => {
    if (cert.image instanceof File) form.append("certificate_images", cert.image);
  });

  await apiClient.post("/gym/trainers", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

// ── Shared FormData builder
function buildGymFormData(data: Partial<CreateGymPayload>): FormData {
  const form = new FormData();

  if (data.gym_name) form.append("gym_name", data.gym_name);
  if (data.description) form.append("description", data.description);
  if (data.contact_number) form.append("contact_number", data.contact_number);
  if (data.whatsapp_number) form.append("whatsapp_number", data.whatsapp_number);
  if (data.email) form.append("email", data.email);
  if (data.website) form.append("website", data.website);

  if (data.location) form.append("location", JSON.stringify(data.location));
  if (data.gym_timings) form.append("gym_timings", JSON.stringify(data.gym_timings));

  if (data.facilities?.length) form.append("facilities", JSON.stringify(data.facilities));
  if (data.special_features?.length) form.append("special_features", JSON.stringify(data.special_features));

  // Only append files when they are actual File objects (never append undefined/null)
  if (data.logo instanceof File) form.append("logo", data.logo);
  if (data.cover_image instanceof File) form.append("cover_image", data.cover_image);
  if (data.media?.length) data.media.forEach((file) => form.append("media", file));

  return form;
}
