"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchProfile } from "@/api/profileApi";
import { fetchGymByOwner, createGym, GymResponse, CreateGymPayload } from "@/api/gymApi";
import { getUser } from "@/lib/auth";
import {
  Users, CreditCard, BarChart2, Dumbbell, PlusCircle, X,
  MapPin, Phone, Mail, Clock, Globe, Building2,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useForm, SubmitHandler } from "react-hook-form";

// ── Minimal form shape (required fields only; expand as needed) ───────────────
interface GymFormValues {
  gym_name: string;
  description: string;
  contact_number: string;
  whatsapp_number: string;
  email: string;
  website: string;
  // location
  address: string;
  landmark: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  google_map_link: string;
  // timings
  mon_sat_open: string;
  mon_sat_close: string;
  sun_open: string;
  sun_close: string;
  // facilities (comma-separated)
  facilities: string;
  special_features: string;
}

// ── Small helper components ───────────────────────────────────────────────────

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 mt-0.5">
        <Icon size={15} className="text-indigo-600" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm text-gray-800 mt-0.5 break-words">{value}</p>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function GymOwnerDashboard() {
  const [mounted, setMounted] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => { setMounted(true); }, []);

  const user = mounted ? getUser() : null;
  const ownerId: string | undefined = user?._id ?? user?.id;

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
    staleTime: 1000 * 60 * 5,
    enabled: mounted,
  });

  const {
    data: gym,
    isLoading: gymLoading,
    isError: gymError,
  } = useQuery<GymResponse>({
    queryKey: ["gym", ownerId],
    queryFn: () => fetchGymByOwner(ownerId!),
    staleTime: 1000 * 60 * 5,
    enabled: !!ownerId && mounted,
    retry: false,           // 404 = no gym yet, don't hammer the server
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GymFormValues>({
    defaultValues: {
      mon_sat_open: "06:00",
      mon_sat_close: "22:00",
      sun_open: "07:00",
      sun_close: "20:00",
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateGymPayload) => createGym(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gym", ownerId] });
      setShowForm(false);
      reset();
    },
  });

  const onSubmit: SubmitHandler<GymFormValues> = (values) => {
    const payload: CreateGymPayload = {
      gym_name: values.gym_name,
      description: values.description || undefined,
      contact_number: values.contact_number,
      whatsapp_number: values.whatsapp_number || undefined,
      email: values.email,
      website: values.website || undefined,
      location: {
        address: values.address,
        landmark: values.landmark || undefined,
        area: values.area,
        city: values.city,
        state: values.state,
        pincode: values.pincode,
        google_map_link: values.google_map_link || undefined,
      },
      gym_timings: {
        monday_to_saturday: { open: values.mon_sat_open, close: values.mon_sat_close },
        sunday: { open: values.sun_open, close: values.sun_close },
      },
      facilities: values.facilities
        ? values.facilities.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      special_features: values.special_features
        ? values.special_features.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
    };
    createMutation.mutate(payload);
  };

  // Close modal on backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      setShowForm(false);
    }
  };

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}!
          </h1>
          <p className="text-sm text-gray-500 mt-1">Here&apos;s your gym overview for today.</p>
        </div>
        {!gymLoading && !gym && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors shadow-sm"
          >
            <PlusCircle size={17} />
            Add Gym
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
        {[
          { label: "Total members", value: "248", icon: Users, color: "bg-indigo-50 text-indigo-600" },
          { label: "Active plans", value: "3", icon: CreditCard, color: "bg-green-50 text-green-600" },
          { label: "Revenue this month", value: "₹1.2L", icon: BarChart2, color: "bg-purple-50 text-purple-600" },
          { label: "Equipment items", value: "120", icon: Dumbbell, color: "bg-orange-50 text-orange-600" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
              <Icon size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Gym Section */}
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-4">My Gym</h2>

        {gymLoading && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!gymLoading && (gymError || !gym) && (
          <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
              <Building2 size={26} className="text-indigo-400" />
            </div>
            <p className="text-base font-semibold text-gray-700">No gym details added yet</p>
            <p className="text-sm text-gray-400 mt-1 mb-5 max-w-xs">
              Add your gym details here so members can find and join your gym.
            </p>
            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
            >
              <PlusCircle size={16} />
              Add Gym Details
            </button>
          </div>
        )}

        {!gymLoading && gym && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Cover / header strip */}
            <div className="h-60 bg-gradient-to-r from-indigo-600 to-indigo-400 relative">
              {gym.cover_image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gym.cover_image} alt="cover" className="w-full h-full object-cover" />
              )}
              <div className="absolute bottom-0 left-6 translate-y-1/2">
                <div className="w-16 h-16 rounded-2xl border-4 border-white bg-white shadow overflow-hidden">
                  {gym.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={gym.logo} alt="logo" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-indigo-100 flex items-center justify-center">
                      <Dumbbell size={22} className="text-indigo-500" />
                    </div>
                  )}
                </div>
              </div>
              <span className={`absolute top-3 right-4 text-xs font-semibold px-3 py-1 rounded-full ${gym.status === "active"
                ? "bg-green-100 text-green-700"
                : "bg-yellow-100 text-yellow-700"
                }`}>
                {gym.status}
              </span>
            </div>

            <div className="pt-12 px-6 pb-6">
              <h3 className="text-xl font-bold text-gray-900">{gym.gym_name}</h3>
              {gym.description && (
                <p className="text-sm text-gray-500 mt-1">{gym.description}</p>
              )}

              <div className="grid md:grid-cols-2 gap-4 mt-6">
                <InfoRow icon={MapPin} label="Address"
                  value={`${gym.location.address}${gym.location.landmark ? ", " + gym.location.landmark : ""}, ${gym.location.area}, ${gym.location.city}, ${gym.location.state} — ${gym.location.pincode}`}
                />
                <InfoRow icon={Phone} label="Contact" value={gym.contact_number} />
                <InfoRow icon={Mail} label="Email" value={gym.email} />
                {gym.website && <InfoRow icon={Globe} label="Website" value={gym.website} />}
                <InfoRow
                  icon={Clock}
                  label="Timings"
                  value={`Mon–Sat: ${gym.gym_timings.monday_to_saturday.open} – ${gym.gym_timings.monday_to_saturday.close}  |  Sun: ${gym.gym_timings.sunday.open} – ${gym.gym_timings.sunday.close}`}
                />
              </div>

              {gym.facilities?.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Facilities</p>
                  <div className="flex flex-wrap gap-2">
                    {gym.facilities.map((f) => (
                      <span key={f} className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full font-medium">{f}</span>
                    ))}
                  </div>
                </div>
              )}

              {gym.special_features?.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Special Features</p>
                  <div className="flex flex-wrap gap-2">
                    {gym.special_features.map((f) => (
                      <span key={f} className="text-xs bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full font-medium">{f}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Add Gym Modal ───────────────────────────────────────────────────── */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={handleBackdropClick}
        >
          <div
            ref={modalRef}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">Add Gym Details</h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable form body */}
            <form onSubmit={handleSubmit(onSubmit)} className="overflow-y-auto flex-1 px-6 py-5 space-y-5">

              {/* Basic Info */}
              <Section title="Basic Info">
                <Field label="Gym Name *" error={errors.gym_name?.message}>
                  <input {...register("gym_name", { required: "Required" })} placeholder="e.g. IronPeak Fitness" className={input()} />
                </Field>
                <Field label="Description">
                  <textarea {...register("description")} rows={2} placeholder="Short description about your gym" className={input()} />
                </Field>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Contact Number *" error={errors.contact_number?.message}>
                    <input {...register("contact_number", { required: "Required" })} placeholder="+91 98765 43210" className={input()} />
                  </Field>
                  <Field label="WhatsApp Number">
                    <input {...register("whatsapp_number")} placeholder="+91 98765 43210" className={input()} />
                  </Field>
                  <Field label="Email *" error={errors.email?.message}>
                    <input {...register("email", { required: "Required" })} type="email" placeholder="gym@example.com" className={input()} />
                  </Field>
                  <Field label="Website">
                    <input {...register("website")} placeholder="https://example.com" className={input()} />
                  </Field>
                </div>
              </Section>

              {/* Location */}
              <Section title="Location">
                <Field label="Address *" error={errors.address?.message}>
                  <input {...register("address", { required: "Required" })} placeholder="Street address" className={input()} />
                </Field>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Landmark">
                    <input {...register("landmark")} placeholder="Near..." className={input()} />
                  </Field>
                  <Field label="Area *" error={errors.area?.message}>
                    <input {...register("area", { required: "Required" })} placeholder="Area / Colony" className={input()} />
                  </Field>
                  <Field label="City *" error={errors.city?.message}>
                    <input {...register("city", { required: "Required" })} placeholder="City" className={input()} />
                  </Field>
                  <Field label="State *" error={errors.state?.message}>
                    <input {...register("state", { required: "Required" })} placeholder="State" className={input()} />
                  </Field>
                  <Field label="Pincode *" error={errors.pincode?.message}>
                    <input {...register("pincode", { required: "Required" })} placeholder="400001" className={input()} />
                  </Field>
                  <Field label="Google Map Link">
                    <input {...register("google_map_link")} placeholder="https://maps.google.com/..." className={input()} />
                  </Field>
                </div>
              </Section>

              {/* Timings */}
              <Section title="Timings">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Mon–Sat Open">
                    <input {...register("mon_sat_open")} type="time" className={input()} />
                  </Field>
                  <Field label="Mon–Sat Close">
                    <input {...register("mon_sat_close")} type="time" className={input()} />
                  </Field>
                  <Field label="Sunday Open">
                    <input {...register("sun_open")} type="time" className={input()} />
                  </Field>
                  <Field label="Sunday Close">
                    <input {...register("sun_close")} type="time" className={input()} />
                  </Field>
                </div>
              </Section>

              {/* Facilities & Features */}
              <Section title="Facilities & Features">
                <Field label="Facilities (comma-separated)">
                  <input {...register("facilities")} placeholder="e.g. Parking, AC, Locker Room, Shower" className={input()} />
                </Field>
                <Field label="Special Features (comma-separated)">
                  <input {...register("special_features")} placeholder="e.g. 24/7 CCTV, Personal Trainer, Sauna" className={input()} />
                </Field>
              </Section>

              {/* API error */}
              {createMutation.isError && (
                <p className="text-sm text-red-600 bg-red-50 px-4 py-2.5 rounded-lg">
                  {(createMutation.error as Error)?.message ?? "Something went wrong. Please try again."}
                </p>
              )}
            </form>

            {/* Modal footer */}
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="gym-form"
                onClick={handleSubmit(onSubmit)}
                disabled={isSubmitting || createMutation.isPending}
                className="px-5 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl transition-colors flex items-center gap-2"
              >
                {createMutation.isPending ? (
                  <><span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving...</>
                ) : "Save Gym"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tiny layout helpers ───────────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-3">{title}</p>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

const input = () =>
  "w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder:text-gray-400 transition";
