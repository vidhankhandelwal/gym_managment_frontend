"use client";

import { fetchProfile, patchProfile } from "@/api/profileApi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import imageCompression from "browser-image-compression";
import toast from "react-hot-toast";
import {
  Camera, Save, UserCircle, Pencil, X,
  Mail, Phone, ShieldCheck, Clock, CalendarDays,
} from "lucide-react";

function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

const roleLabel: Record<string, string> = {
  member: "Member",
  gym_owner: "Gym Owner",
  admin: "Admin",
};

export default function ProfilePage() {
  const imageRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ full_name: "", mobile_no: "" });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
    staleTime: 1000 * 60 * 5,
    enabled: mounted,
  });

  useEffect(() => {
    if (profile) setForm({ full_name: profile.full_name, mobile_no: profile.mobile_no });
  }, [profile]);

  const qc = useQueryClient();
  const mutation = useMutation({
    mutationFn: patchProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated successfully.");
      setImageFile(null);
      setPreview(null);
      setEditing(false);
    },
    onError: (err: any) => {
      const msgs: string[] = err?.response?.data?.errors ?? [];
      if (msgs.length) msgs.forEach((m) => toast.error(m));
      else toast.error(err?.response?.data?.message ?? "Failed to update profile.");
    },
  });

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await imageCompression(file, {
      maxSizeMB: 0.5, maxWidthOrHeight: 512, useWebWorker: true,
    });
    setImageFile(compressed as File);
    setPreview(URL.createObjectURL(compressed));
  };

  const cancelEdit = () => {
    setEditing(false);
    setImageFile(null);
    setPreview(null);
    if (profile) setForm({ full_name: profile.full_name, mobile_no: profile.mobile_no });
  };

  const avatarSrc = preview ?? profile?.profile_image ?? null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <span className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
          <p className="text-sm text-gray-500 mt-0.5">View and manage your account details.</p>
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            <Pencil size={15} /> Edit Profile
          </button>
        ) : (
          <button
            onClick={cancelEdit}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-colors"
          >
            <X size={15} /> Cancel
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {/* Banner */}
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 px-6 pt-8 pb-16">
          <div className="flex items-end gap-4">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-white/20 overflow-hidden ring-4 ring-white/40">
                {avatarSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarSrc} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <UserCircle className="w-full h-full text-white/50 p-1" />
                )}
              </div>
              {editing && (
                <button
                  type="button"
                  onClick={() => imageRef.current?.click()}
                  className="absolute -bottom-1 -right-1 w-8 h-8 bg-indigo-500 hover:bg-indigo-400 rounded-full flex items-center justify-center border-2 border-white transition-colors"
                >
                  <Camera size={13} className="text-white" />
                </button>
              )}
              <input ref={imageRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
            </div>
            <div className="pb-1 space-y-1.5">
              <p className="text-xl font-bold text-white">{profile?.full_name}</p>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-white/20 rounded-full text-xs text-white font-medium">
                <ShieldCheck size={11} />
                {roleLabel[profile?.role ?? ""] ?? profile?.role}
              </span>
              <div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${profile?.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${profile?.status === "active" ? "bg-green-500" : "bg-gray-400"}`} />
                  {profile?.status ?? "unknown"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 pt-5 pb-6 mt-2">
          {editing ? (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors text-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">Mobile Number</label>
                  <input
                    type="tel"
                    value={form.mobile_no}
                    onChange={(e) => setForm({ ...form, mobile_no: e.target.value })}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors text-black"
                  />
                </div>
              </div>
              {imageFile && (
                <p className="text-xs text-indigo-500">
                  Image ready: {(imageFile.size / 1024).toFixed(0)} KB (compressed)
                </p>
              )}
              <button
                onClick={() => mutation.mutate({ ...form, ...(imageFile ? { profile_image: imageFile } : {}) })}
                disabled={mutation.isPending}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {mutation.isPending
                  ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Saving...</>
                  : <><Save size={15} /> Save changes</>
                }
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { icon: UserCircle, label: "Full Name", value: profile?.full_name },
                { icon: Mail, label: "Email", value: profile?.email },
                { icon: Phone, label: "Mobile", value: profile?.mobile_no },
                { icon: ShieldCheck, label: "Role", value: roleLabel[profile?.role ?? ""] ?? profile?.role },
                { icon: CalendarDays, label: "Member Since", value: formatDate(profile?.createdAt) },
                { icon: Clock, label: "Last Login", value: formatDate(profile?.last_login) },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                    <Icon size={15} className="text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
                    <p className="text-sm font-medium text-gray-800 mt-0.5">{value ?? "—"}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
