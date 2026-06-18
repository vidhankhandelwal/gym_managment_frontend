"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  fetchGymByOwner, updateGym, UpdateGymPayload,
  GymResponse, GymMediaItem,
} from "@/api/gymApi";
import { getUser } from "@/lib/auth";
import toast from "react-hot-toast";
import {
  Building2, Phone, Mail, Globe, MapPin, Clock, Dumbbell,
  Star, Upload, X, Image as ImageIcon, Video, ChevronLeft,
  Plus, Loader2, Trash2,
} from "lucide-react";

// ── Constants (same as add-gym) ───────────────────────────────────────────────

const FACILITY_OPTIONS = [
  "Parking", "Locker Room", "Steam Room", "Swimming Pool",
  "Cafeteria", "Shower", "AC", "WiFi", "Towel Service", "Juice Bar",
];

const FEATURE_OPTIONS = [
  "Personal Training", "Zumba Classes", "CrossFit", "Yoga",
  "Pilates", "Boxing", "Spinning", "Nutrition Counseling",
  "Group Classes", "Online Coaching",
];

const TIME_OPTIONS = [
  "05:00 AM", "05:30 AM", "06:00 AM", "06:30 AM", "07:00 AM", "07:30 AM",
  "08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM",
  "11:00 AM", "11:30 AM", "12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM",
  "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
  "05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM", "07:30 PM",
  "08:00 PM", "08:30 PM", "09:00 PM", "09:30 PM", "10:00 PM", "10:30 PM",
  "11:00 PM",
];

const MAX_MEDIA_IMAGES = 25;
const MAX_MEDIA_VIDEOS = 5;
const MAX_VIDEO_SIZE_MB = 5;

// ── Image compression ─────────────────────────────────────────────────────────

async function compressImage(file: File, maxWidthPx = 1280, quality = 0.82): Promise<File> {
  return new Promise((resolve) => {
    const img = document.createElement("img");
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxWidthPx) { height = Math.round((height * maxWidthPx) / width); width = maxWidthPx; }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob ? new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }) : file),
        "image/jpeg", quality,
      );
    };
    img.src = url;
  });
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface NewMediaItem { file: File; preview: string; type: "image" | "video"; }
interface FormErrors { [key: string]: string; }

// ── Inner loader — waits for gym data then renders form ───────────────────────

function EditGymForm({ gym, ownerId }: { gym: GymResponse; ownerId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  // ── Pre-fill from existing gym ────────────────────────────────────────────
  const [gymName, setGymName] = useState(gym.gym_name);
  const [description, setDescription] = useState(gym.description ?? "");
  const [contactNumber, setContactNumber] = useState(gym.contact_number);
  const [whatsappNumber, setWhatsappNumber] = useState(gym.whatsapp_number ?? "");
  const [email, setEmail] = useState(gym.email);
  const [website, setWebsite] = useState(gym.website ?? "");

  const [address, setAddress] = useState(gym.location.address);
  const [landmark, setLandmark] = useState(gym.location.landmark ?? "");
  const [area, setArea] = useState(gym.location.area);
  const [city, setCity] = useState(gym.location.city);
  const [state, setState] = useState(gym.location.state);
  const [pincode, setPincode] = useState(gym.location.pincode);
  const [googleMapLink, setGoogleMapLink] = useState(gym.location.google_map_link ?? "");

  const [monSatOpen, setMonSatOpen] = useState(gym.gym_timings.monday_to_saturday.open);
  const [monSatClose, setMonSatClose] = useState(gym.gym_timings.monday_to_saturday.close);
  const [sunOpen, setSunOpen] = useState(gym.gym_timings.sunday.open);
  const [sunClose, setSunClose] = useState(gym.gym_timings.sunday.close);

  const [facilities, setFacilities] = useState<string[]>(gym.facilities ?? []);
  const [features, setFeatures] = useState<string[]>(gym.special_features ?? []);
  const [customFacility, setCustomFacility] = useState("");
  const [customFeature, setCustomFeature] = useState("");

  // ── Existing media — user can mark IDs for removal ────────────────────────
  const [existingMedia] = useState<GymMediaItem[]>(gym.media ?? []);
  const [removeMediaIds, setRemoveMediaIds] = useState<string[]>([]);

  // ── Logo / cover: show existing URL, allow replacement ────────────────────
  const [logo, setLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(gym.logo ?? null);
  const [logoCleared, setLogoCleared] = useState(false);

  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(gym.cover_image ?? null);
  const [coverCleared, setCoverCleared] = useState(false);

  // ── New media to upload ───────────────────────────────────────────────────
  const [newMediaItems, setNewMediaItems] = useState<NewMediaItem[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const mediaRef = useRef<HTMLInputElement>(null);

  // ── Mutation ──────────────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: (payload: UpdateGymPayload) => updateGym(gym._id, payload),
    onSuccess: (updated) => {
      // Remove stale cache so next visit always refetches fresh data
      queryClient.removeQueries({ queryKey: ["gym", ownerId] });
      // Seed the cache with the fresh response immediately
      queryClient.setQueryData(["gym", ownerId], updated);
      toast.success("Gym updated successfully!");
      router.push("/dashboard/gym-owner/gym");
    },
    onError: (err: any) => {
      const msgs: string[] = err?.response?.data?.errors ?? [];
      if (msgs.length) msgs.forEach((m) => toast.error(m));
      else toast.error(err?.response?.data?.message ?? "Failed to update gym.");
    },
  });

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!gymName.trim()) e.gymName = "Gym name is required";
    else if (gymName.trim().length < 3) e.gymName = "Min 3 characters";

    if (!contactNumber.trim()) e.contactNumber = "Required";
    else if (!/^\d{10}$/.test(contactNumber.trim())) e.contactNumber = "10-digit number required";

    if (whatsappNumber && !/^\d{10}$/.test(whatsappNumber.trim()))
      e.whatsappNumber = "10-digit number required";

    if (!email.trim()) e.email = "Required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Invalid email";

    if (website && !/^https?:\/\/.+/.test(website.trim())) e.website = "Must start with http:// or https://";
    if (!address.trim()) e.address = "Required";
    if (!area.trim()) e.area = "Required";
    if (!city.trim()) e.city = "Required";
    if (!state.trim()) e.state = "Required";
    if (!pincode.trim()) e.pincode = "Required";
    else if (!/^\d{6}$/.test(pincode.trim())) e.pincode = "6-digit pincode required";
    if (googleMapLink && !/^https?:\/\/.+/.test(googleMapLink.trim())) e.googleMapLink = "Must start with http:// or https://";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate()) { toast.error("Please fix the errors before saving."); return; }

    const payload: UpdateGymPayload = {
      gym_name: gymName.trim(),
      description: description.trim() || undefined,
      contact_number: contactNumber.trim(),
      whatsapp_number: whatsappNumber.trim() || undefined,
      email: email.trim(),
      website: website.trim() || undefined,
      location: {
        address: address.trim(),
        landmark: landmark.trim() || undefined,
        area: area.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        google_map_link: googleMapLink.trim() || undefined,
      },
      gym_timings: {
        monday_to_saturday: { open: monSatOpen, close: monSatClose },
        sunday: { open: sunOpen, close: sunClose },
      },
      facilities: facilities.length ? facilities : undefined,
      special_features: features.length ? features : undefined,
      // Only include file if user actually picked a new one
      ...(logo instanceof File && { logo }),
      ...(coverImage instanceof File && { cover_image: coverImage }),
      // New media files to upload
      ...(newMediaItems.length && { media: newMediaItems.map((m) => m.file) }),
      // Remove flags for logo / cover
      ...(logoCleared && { remove_logo: true }),
      ...(coverCleared && { remove_cover_image: true }),
      // IDs of existing media items to delete
      ...(removeMediaIds.length && { remove_media: removeMediaIds }),
    };
    mutation.mutate(payload);
  };

  // ── Logo / Cover handlers ─────────────────────────────────────────────────
  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Logo must be an image"); return; }
    setCompressing(true);
    const compressed = await compressImage(file, 400, 0.85);
    setLogo(compressed);
    setLogoPreview(URL.createObjectURL(compressed));
    setLogoCleared(false);
    setCompressing(false);
  };

  const handleCoverChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Cover must be an image"); return; }
    setCompressing(true);
    const compressed = await compressImage(file, 1280, 0.82);
    setCoverImage(compressed);
    setCoverPreview(URL.createObjectURL(compressed));
    setCoverCleared(false);
    setCompressing(false);
  };

  // ── New media handler ─────────────────────────────────────────────────────
  const handleMediaChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const existingImages = existingMedia.filter((m) => !removeMediaIds.includes(m._id) && m.resource_type === "image").length;
    const existingVideos = existingMedia.filter((m) => !removeMediaIds.includes(m._id) && m.resource_type === "video").length;
    const currentImages = existingImages + newMediaItems.filter((m) => m.type === "image").length;
    const currentVideos = existingVideos + newMediaItems.filter((m) => m.type === "video").length;

    const newImages = files.filter((f) => f.type.startsWith("image/"));
    const newVideos = files.filter((f) => f.type.startsWith("video/"));

    if (currentImages + newImages.length > MAX_MEDIA_IMAGES) { toast.error(`Max ${MAX_MEDIA_IMAGES} images`); return; }
    if (currentVideos + newVideos.length > MAX_MEDIA_VIDEOS) { toast.error(`Max ${MAX_MEDIA_VIDEOS} videos`); return; }

    setCompressing(true);
    const items: NewMediaItem[] = [];
    for (const file of files) {
      if (file.type.startsWith("image/")) {
        const compressed = await compressImage(file, 1280, 0.82);
        items.push({ file: compressed, preview: URL.createObjectURL(compressed), type: "image" });
      } else if (file.type.startsWith("video/")) {
        if (file.size > MAX_VIDEO_SIZE_MB * 1024 * 1024) { toast.error(`Video "${file.name}" exceeds ${MAX_VIDEO_SIZE_MB}MB`); continue; }
        items.push({ file, preview: URL.createObjectURL(file), type: "video" });
      }
    }
    setNewMediaItems((prev) => [...prev, ...items]);
    setCompressing(false);
    e.target.value = "";
  }, [existingMedia, newMediaItems, removeMediaIds]);

  // ── Toggle existing media for removal ─────────────────────────────────────
  const toggleRemoveMedia = (id: string) => {
    setRemoveMediaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const removeNewMedia = (index: number) => {
    setNewMediaItems((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  // ── Toggle helpers ────────────────────────────────────────────────────────
  const toggleFacility = (item: string) =>
    setFacilities((prev) => prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]);
  const toggleFeature = (item: string) =>
    setFeatures((prev) => prev.includes(item) ? prev.filter((f) => f !== item) : [...prev, item]);
  const addCustomFacility = () => {
    const v = customFacility.trim();
    if (v && !facilities.includes(v)) setFacilities((p) => [...p, v]);
    setCustomFacility("");
  };
  const addCustomFeature = () => {
    const v = customFeature.trim();
    if (v && !features.includes(v)) setFeatures((p) => [...p, v]);
    setCustomFeature("");
  };

  // ── Style helpers ─────────────────────────────────────────────────────────
  const E = ({ field }: { field: string }) =>
    errors[field] ? <p className="text-xs text-red-500 mt-1">{errors[field]}</p> : null;

  const inputCls = (field = "") =>
    `w-full bg-white border ${errors[field] ? "border-red-400" : "border-gray-200"} rounded-xl px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors`;

  const selectCls = () =>
    "w-full bg-white border border-gray-200 rounded-xl px-3 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors";

  const SectionHeader = ({ icon: Icon, title }: { icon: React.ElementType; title: string }) => (
    <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-gray-100">
      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
        <Icon size={16} className="text-indigo-500" />
      </div>
      <h2 className="text-base font-semibold text-gray-800">{title}</h2>
    </div>
  );

  const existingImageCount = existingMedia.filter((m) => !removeMediaIds.includes(m._id) && m.resource_type === "image").length;
  const existingVideoCount = existingMedia.filter((m) => !removeMediaIds.includes(m._id) && m.resource_type === "video").length;
  const newImageCount = newMediaItems.filter((m) => m.type === "image").length;
  const newVideoCount = newMediaItems.filter((m) => m.type === "video").length;
  const totalImages = existingImageCount + newImageCount;
  const totalVideos = existingVideoCount + newVideoCount;

  return (
    <div className="max-w-full mx-auto">
      {/* Page header */}
      <div className="flex items-center gap-3 mb-8">
        <button type="button" onClick={() => router.back()}
          className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
          <ChevronLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Update Gym</h1>
          <p className="text-sm text-gray-500 mt-0.5">Edit your gym details and save changes.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">

        {/* ── Basic Information ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Building2} title="Basic Information" />
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Gym Name *</label>
              <input value={gymName} onChange={(e) => setGymName(e.target.value)}
                placeholder="e.g. FitZone Gym" className={inputCls("gymName")} />
              <E field="gymName" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)}
                rows={3} placeholder="Tell members what makes your gym special..."
                className={`${inputCls("description")} resize-none`} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Contact Number *</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={contactNumber} onChange={(e) => setContactNumber(e.target.value.replace(/\D/g, ""))}
                  maxLength={10} placeholder="9876543210" className={`${inputCls("contactNumber")} pl-10`} />
              </div>
              <E field="contactNumber" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">WhatsApp Number</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value.replace(/\D/g, ""))}
                  maxLength={10} placeholder="9876543210" className={`${inputCls("whatsappNumber")} pl-10`} />
              </div>
              <E field="whatsappNumber" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Email *</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="gym@example.com" className={`${inputCls("email")} pl-10`} />
              </div>
              <E field="email" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Website</label>
              <div className="relative">
                <Globe size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={website} onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://yourgym.com" className={`${inputCls("website")} pl-10`} />
              </div>
              <E field="website" />
            </div>
          </div>
        </div>

        {/* ── Location ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={MapPin} title="Location" />
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Address *</label>
              <input value={address} onChange={(e) => setAddress(e.target.value)}
                placeholder="123 Main Street" className={inputCls("address")} />
              <E field="address" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Landmark</label>
              <input value={landmark} onChange={(e) => setLandmark(e.target.value)}
                placeholder="Near City Mall" className={inputCls()} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Area *</label>
              <input value={area} onChange={(e) => setArea(e.target.value)}
                placeholder="Bandra West" className={inputCls("area")} />
              <E field="area" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">City *</label>
              <input value={city} onChange={(e) => setCity(e.target.value)}
                placeholder="Mumbai" className={inputCls("city")} />
              <E field="city" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">State *</label>
              <input value={state} onChange={(e) => setState(e.target.value)}
                placeholder="Maharashtra" className={inputCls("state")} />
              <E field="state" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Pincode *</label>
              <input value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                maxLength={6} placeholder="400050" className={inputCls("pincode")} />
              <E field="pincode" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Google Maps Link</label>
              <input value={googleMapLink} onChange={(e) => setGoogleMapLink(e.target.value)}
                placeholder="https://maps.google.com/..." className={inputCls("googleMapLink")} />
              <E field="googleMapLink" />
            </div>
          </div>
        </div>

        {/* ── Timings ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Clock} title="Gym Timings" />
          <div className="space-y-5">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Monday – Saturday</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Opening Time</label>
                  <select value={monSatOpen} onChange={(e) => setMonSatOpen(e.target.value)} className={selectCls()}>
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Closing Time</label>
                  <select value={monSatClose} onChange={(e) => setMonSatClose(e.target.value)} className={selectCls()}>
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Sunday</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Opening Time</label>
                  <select value={sunOpen} onChange={(e) => setSunOpen(e.target.value)} className={selectCls()}>
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Closing Time</label>
                  <select value={sunClose} onChange={(e) => setSunClose(e.target.value)} className={selectCls()}>
                    {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Facilities ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Dumbbell} title="Facilities" />
          <div className="flex flex-wrap gap-2 mb-4">
            {FACILITY_OPTIONS.map((item) => (
              <button type="button" key={item} onClick={() => toggleFacility(item)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${facilities.includes(item)
                  ? "bg-indigo-600 border-indigo-600 text-white"
                  : "bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-400 hover:text-indigo-600"
                  }`}>
                {item}
              </button>
            ))}
          </div>
          {facilities.filter((f) => !FACILITY_OPTIONS.includes(f)).map((f) => (
            <span key={f} className="inline-flex items-center gap-1 mr-2 mb-2 px-3.5 py-1.5 rounded-full text-sm font-medium bg-indigo-600 border border-indigo-600 text-white">
              {f}
              <button type="button" onClick={() => setFacilities((p) => p.filter((x) => x !== f))}><X size={12} /></button>
            </span>
          ))}
          <div className="flex gap-2 mt-3">
            <input value={customFacility} onChange={(e) => setCustomFacility(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustomFacility())}
              placeholder="Add custom facility..."
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" />
            <button type="button" onClick={addCustomFacility}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-1">
              <Plus size={14} /> Add
            </button>
          </div>
        </div>

        {/* ── Special Features ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Star} title="Special Features" />
          <div className="flex flex-wrap gap-2 mb-4">
            {FEATURE_OPTIONS.map((item) => (
              <button type="button" key={item} onClick={() => toggleFeature(item)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${features.includes(item)
                  ? "bg-purple-600 border-purple-600 text-white"
                  : "bg-gray-50 border-gray-200 text-gray-600 hover:border-purple-400 hover:text-purple-600"
                  }`}>
                {item}
              </button>
            ))}
          </div>
          {features.filter((f) => !FEATURE_OPTIONS.includes(f)).map((f) => (
            <span key={f} className="inline-flex items-center gap-1 mr-2 mb-2 px-3.5 py-1.5 rounded-full text-sm font-medium bg-purple-600 border border-purple-600 text-white">
              {f}
              <button type="button" onClick={() => setFeatures((p) => p.filter((x) => x !== f))}><X size={12} /></button>
            </span>
          ))}
          <div className="flex gap-2 mt-3">
            <input value={customFeature} onChange={(e) => setCustomFeature(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustomFeature())}
              placeholder="Add custom feature..."
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" />
            <button type="button" onClick={addCustomFeature}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-1">
              <Plus size={14} /> Add
            </button>
          </div>
        </div>

        {/* ── Images (Logo + Cover) ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={ImageIcon} title="Images" />
          <p className="text-xs text-gray-400 mb-4">Upload a new file to replace the existing one, or leave it to keep the current image.</p>
          <div className="grid sm:grid-cols-2 gap-6">

            {/* Logo */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Logo</p>
              <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
              {logoPreview && !logoCleared ? (
                <div className="relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 group cursor-pointer"
                  onClick={() => logoRef.current?.click()}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                    <Upload size={18} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <button type="button"
                    onClick={(e) => { e.stopPropagation(); setLogoCleared(true); setLogo(null); setLogoPreview(null); }}
                    className="absolute top-1 right-1 p-1 bg-red-500 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <X size={11} />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => logoRef.current?.click()}
                  className="w-28 h-28 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors">
                  <Upload size={20} />
                  <span className="text-xs">Upload logo</span>
                </button>
              )}
            </div>

            {/* Cover Image */}
            <div>
              <p className="text-sm font-medium text-gray-700 mb-2">Cover Image</p>
              <input ref={coverRef} type="file" accept="image/*" className="hidden" onChange={handleCoverChange} />
              {coverPreview && !coverCleared ? (
                <div className="relative h-28 rounded-xl overflow-hidden border border-gray-200 group cursor-pointer"
                  onClick={() => coverRef.current?.click()}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                    <Upload size={18} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <button type="button"
                    onClick={(e) => { e.stopPropagation(); setCoverCleared(true); setCoverImage(null); setCoverPreview(null); }}
                    className="absolute top-1 right-1 p-1 bg-red-500 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity z-10">
                    <X size={11} />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => coverRef.current?.click()}
                  className="w-full h-28 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors">
                  <Upload size={20} />
                  <span className="text-xs">Upload cover</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ── Existing Media Gallery ── */}
        {existingMedia.length > 0 && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                  <ImageIcon size={16} className="text-indigo-500" />
                </div>
                <h2 className="text-base font-semibold text-gray-800">Current Media Gallery</h2>
              </div>
              {removeMediaIds.length > 0 && (
                <span className="text-xs font-medium text-red-500 bg-red-50 px-2.5 py-1 rounded-full">
                  {removeMediaIds.length} marked for removal
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400 mb-4 ml-10">
              Click the <Trash2 size={11} className="inline" /> icon to mark items for removal. Click again to undo.
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {existingMedia.map((item) => {
                const markedForRemoval = removeMediaIds.includes(item._id);
                return (
                  <div key={item._id}
                    className={`relative aspect-square rounded-xl overflow-hidden border-2 group transition-all ${markedForRemoval ? "border-red-400 opacity-50" : "border-transparent hover:border-gray-300"
                      }`}>
                    {item.resource_type === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.url} alt="media" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gray-900 flex items-center justify-center">
                        <Video size={24} className="text-gray-400" />
                      </div>
                    )}
                    {/* Type badge */}
                    <div className="absolute top-1.5 left-1.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full flex items-center gap-1 ${item.resource_type === "video"
                        ? "bg-black/60 text-white"
                        : "bg-black/40 text-white"
                        }`}>
                        {item.resource_type === "video" ? <Video size={9} /> : <ImageIcon size={9} />}
                        {item.resource_type === "video" ? "Video" : "Photo"}
                      </span>
                    </div>
                    {/* Remove toggle */}
                    <button
                      type="button"
                      onClick={() => toggleRemoveMedia(item._id)}
                      className={`absolute top-1.5 right-1.5 p-1.5 rounded-full text-white transition-all ${markedForRemoval
                        ? "bg-red-500 opacity-100"
                        : "bg-black/50 opacity-0 group-hover:opacity-100"
                        }`}
                      title={markedForRemoval ? "Undo removal" : "Mark for removal"}
                    >
                      {markedForRemoval ? <X size={11} /> : <Trash2 size={11} />}
                    </button>
                    {/* Removal overlay */}
                    {markedForRemoval && (
                      <div className="absolute inset-0 bg-red-500/10 flex items-end justify-center pb-2">
                        <span className="text-xs text-red-600 font-semibold bg-white/90 px-2 py-0.5 rounded-full">
                          Will be removed
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── New Media Upload ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-start justify-between mb-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
                <Video size={16} className="text-indigo-500" />
              </div>
              <h2 className="text-base font-semibold text-gray-800">New Media</h2>
            </div>
            <div className="text-xs text-gray-400 text-right">
              <p><ImageIcon size={11} className="inline mr-1" />{totalImages}/{MAX_MEDIA_IMAGES} images</p>
              <p><Video size={11} className="inline mr-1" />{totalVideos}/{MAX_MEDIA_VIDEOS} videos · max {MAX_VIDEO_SIZE_MB}MB each</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mb-4 ml-10">Files uploaded here will be added to your existing gallery.</p>

          <input ref={mediaRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleMediaChange} />
          <button type="button" onClick={() => mediaRef.current?.click()}
            disabled={compressing || (totalImages >= MAX_MEDIA_IMAGES && totalVideos >= MAX_MEDIA_VIDEOS)}
            className="w-full h-24 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4">
            {compressing ? (
              <><Loader2 size={20} className="animate-spin" /><span className="text-xs">Compressing...</span></>
            ) : (
              <><Upload size={20} /><span className="text-xs">Click to upload images or videos</span></>
            )}
          </button>

          {newMediaItems.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
              {newMediaItems.map((item, i) => (
                <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-gray-200 group bg-gray-100">
                  {item.type === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.preview} alt={`new-${i}`} className="w-full h-full object-cover" />
                  ) : (
                    <video src={item.preview} className="w-full h-full object-cover" muted />
                  )}
                  {item.type === "video" && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-8 h-8 rounded-full bg-black/50 flex items-center justify-center">
                        <Video size={14} className="text-white" />
                      </div>
                    </div>
                  )}
                  <span className="absolute top-1.5 left-1.5 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full font-medium">New</span>
                  <button type="button" onClick={() => removeNewMedia(i)}
                    className="absolute top-1.5 right-1.5 p-1 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex gap-3 justify-end pb-8">
          <button type="button" onClick={() => router.back()}
            className="px-6 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button type="submit" disabled={mutation.isPending || compressing}
            className="px-8 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
            {mutation.isPending
              ? <><Loader2 size={16} className="animate-spin" /> Saving Changes...</>
              : "Save Changes"
            }
          </button>
        </div>

      </form>
    </div>
  );
}

// ── Page wrapper — loads gym data then renders form ───────────────────────────

export default function EditGymPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const user = mounted ? getUser() : null;
  const ownerId: string | undefined = user?._id ?? user?.id;

  const { data: gym, isLoading, isError } = useQuery<GymResponse>({
    queryKey: ["gym", ownerId],
    queryFn: () => fetchGymByOwner(ownerId!),
    staleTime: 1000 * 60 * 5,
    enabled: !!ownerId && mounted,
    retry: false,
  });

  if (!mounted || isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={28} className="animate-spin text-indigo-500" />
      </div>
    );
  }

  if (isError || !gym) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <p className="text-gray-500">Could not load gym data. Please try again.</p>
      </div>
    );
  }

  return <EditGymForm key={gym.updatedAt} gym={gym} ownerId={ownerId!} />;
}
