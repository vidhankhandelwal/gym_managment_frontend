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

9// ── Shared FormData builder ───────────────────────────────────────────────────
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
