"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchGymByOwner, GymResponse, GymMediaItem } from "@/api/gymApi";
import { getUser } from "@/lib/auth";
import Link from "next/link";
import {
  MapPin, Phone, Mail, Clock, Globe, Building2,
  PlusCircle, ExternalLink, Image as ImageIcon, Video,
  CheckCircle2, Wifi, Car, Dumbbell, Loader2, Pencil,
} from "lucide-react";
import { useState, useEffect } from "react";

// ── Helpers ───────────────────────────────────────────────────────────────────

function InfoCard({
  icon: Icon,
  label,
  value,
  link,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  link?: string;
}) {
  return (
    <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
      <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
        <Icon size={15} className="text-indigo-600" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
        {link ? (
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-indigo-600 hover:underline flex items-center gap-1 break-all"
          >
            {value} <ExternalLink size={12} className="shrink-0" />
          </a>
        ) : (
          <p className="text-sm text-gray-800 break-words">{value}</p>
        )}
      </div>
    </div>
  );
}

function Badge({ label, color }: { label: string; color: "indigo" | "purple" }) {
  const cls =
    color === "indigo"
      ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
      : "bg-purple-50 text-purple-700 border border-purple-100";
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${cls}`}>
      <CheckCircle2 size={11} />
      {label}
    </span>
  );
}

// ── Media grid ────────────────────────────────────────────────────────────────

function MediaGrid({ media }: { media: GymMediaItem[] }) {
  const [lightbox, setLightbox] = useState<GymMediaItem | null>(null);

  if (!media?.length) return null;

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {media.map((item) => (
          <button
            key={item._id}
            onClick={() => setLightbox(item)}
            className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 group focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {item.resource_type === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.url}
                alt="gym media"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gray-900">
                <Video size={28} className="text-gray-400" />
                <span className="sr-only">Video</span>
              </div>
            )}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
            <div className="absolute top-2 left-2">
              {item.resource_type === "video" ? (
                <span className="bg-black/60 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Video size={10} /> Video
                </span>
              ) : (
                <span className="bg-black/40 text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                  <ImageIcon size={10} /> Photo
                </span>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="max-w-4xl max-h-full" onClick={(e) => e.stopPropagation()}>
            {lightbox.resource_type === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={lightbox.url}
                alt="preview"
                className="max-w-full max-h-[85vh] rounded-xl object-contain"
              />
            ) : (
              <video
                src={lightbox.url}
                controls
                autoPlay
                className="max-w-full max-h-[85vh] rounded-xl"
              />
            )}
            <button
              onClick={() => setLightbox(null)}
              className="absolute top-4 right-4 text-white bg-black/50 hover:bg-black/80 rounded-full p-2 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function MyGymPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const user = mounted ? getUser() : null;
  const ownerId: string | undefined = user?._id ?? user?.id;

  const {
    data: gym,
    isLoading,
    isError,
  } = useQuery<GymResponse>({
    queryKey: ["gym", ownerId],
    queryFn: () => fetchGymByOwner(ownerId!),
    staleTime: 0,
    enabled: !!ownerId && mounted,
    retry: false,
  });

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={28} className="animate-spin text-indigo-500" />
      </div>
    );
  }

  // ── No gym / error ─────────────────────────────────────────────────────────
  if (isError || !gym) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
          <Building2 size={28} className="text-indigo-400" />
        </div>
        <h2 className="text-lg font-semibold text-gray-800">No gym added yet</h2>
        <p className="text-sm text-gray-400 mt-1 mb-6 max-w-sm">
          Add your gym details so members can discover and join your gym.
        </p>
        <Link
          href="/dashboard/gym-owner/add-gym"
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors shadow-sm"
        >
          <PlusCircle size={16} />
          Add Gym Details
        </Link>
      </div>
    );
  }

  // ── Gym card ───────────────────────────────────────────────────────────────
  const mediaImages = gym.media?.filter((m) => m.resource_type === "image") ?? [];
  const mediaVideos = gym.media?.filter((m) => m.resource_type === "video") ?? [];

  return (
    <div className="max-w-full mx-auto space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Gym</h1>
          <p className="text-sm text-gray-500 mt-0.5">View and manage your gym profile.</p>
        </div>
        <Link
          href="/dashboard/gym-owner/edit-gym"
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors shadow-sm"
        >
          <Pencil size={15} />
          Update Gym
        </Link>
      </div>

      {/* Hero card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Cover */}
        <div className="relative h-44 sm:h-56 bg-gradient-to-br from-indigo-600 to-indigo-400">
          {gym.cover_image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={gym.cover_image}
              alt="cover"
              className="w-full h-full object-cover"
            />
          )}
          {/* Status badge */}
          <span
            className={`absolute top-3 right-4 text-xs font-semibold px-3 py-1 rounded-full ${gym.status === "active"
              ? "bg-green-100 text-green-700"
              : "bg-yellow-100 text-yellow-700"
              }`}
          >
            {gym.status}
          </span>
          {/* Logo */}
          <div className="absolute -bottom-7 left-6">
            <div className="w-16 h-16 rounded-2xl border-4 border-white bg-white shadow-md overflow-hidden">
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
        </div>

        {/* Gym name + description */}
        <div className="pt-10 px-6 pb-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{gym.gym_name}</h2>
              {gym.gym_slug && (
                <p className="text-xs text-gray-400 mt-0.5">/{gym.gym_slug}</p>
              )}
            </div>
          </div>
          {gym.description && (
            <p className="text-sm text-gray-500 mt-3 leading-relaxed">{gym.description}</p>
          )}
        </div>
      </div>

      {/* Contact & Location */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Contact */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Phone size={15} className="text-indigo-500" /> Contact Info
          </h3>
          <div className="space-y-3">
            <InfoCard icon={Phone} label="Phone" value={gym.contact_number} />
            {gym.whatsapp_number && (
              <InfoCard icon={Phone} label="WhatsApp" value={gym.whatsapp_number} />
            )}
            <InfoCard icon={Mail} label="Email" value={gym.email} />
            {gym.website && (
              <InfoCard icon={Globe} label="Website" value={gym.website} link={gym.website} />
            )}
          </div>
        </div>

        {/* Location */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <MapPin size={15} className="text-indigo-500" /> Location
          </h3>
          <div className="space-y-3">
            <InfoCard
              icon={MapPin}
              label="Address"
              value={[
                gym.location.address,
                gym.location.landmark,
                gym.location.area,
                `${gym.location.city}, ${gym.location.state}`,
                gym.location.pincode,
              ]
                .filter(Boolean)
                .join(", ")}
            />
            {gym.location.google_map_link && (
              <InfoCard
                icon={ExternalLink}
                label="Google Maps"
                value="View on Map"
                link={gym.location.google_map_link}
              />
            )}
          </div>
        </div>
      </div>

      {/* Timings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Clock size={15} className="text-indigo-500" /> Gym Timings
        </h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-xl">
            <span className="text-sm font-medium text-gray-700">Monday – Saturday</span>
            <span className="text-sm text-indigo-600 font-semibold">
              {gym.gym_timings.monday_to_saturday.open} – {gym.gym_timings.monday_to_saturday.close}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-xl">
            <span className="text-sm font-medium text-gray-700">Sunday</span>
            <span className="text-sm text-indigo-600 font-semibold">
              {gym.gym_timings.sunday.open} – {gym.gym_timings.sunday.close}
            </span>
          </div>
        </div>
      </div>

      {/* Facilities */}
      {gym.facilities?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Wifi size={15} className="text-indigo-500" /> Facilities
            <span className="ml-auto text-xs text-gray-400 font-normal">{gym.facilities.length} available</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {gym.facilities.map((f) => (
              <Badge key={f} label={f} color="indigo" />
            ))}
          </div>
        </div>
      )}

      {/* Special Features */}
      {gym.special_features?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <Car size={15} className="text-purple-500" /> Special Features
            <span className="ml-auto text-xs text-gray-400 font-normal">{gym.special_features.length} features</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {gym.special_features.map((f) => (
              <Badge key={f} label={f} color="purple" />
            ))}
          </div>
        </div>
      )}

      {/* Media Gallery */}
      {gym.media?.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
            <ImageIcon size={15} className="text-indigo-500" /> Media Gallery
          </h3>
          <p className="text-xs text-gray-400 mb-4">
            {mediaImages.length} photo{mediaImages.length !== 1 ? "s" : ""}
            {mediaVideos.length > 0 && ` · ${mediaVideos.length} video${mediaVideos.length !== 1 ? "s" : ""}`}
            &nbsp;· Click to preview
          </p>
          <MediaGrid media={gym.media} />
        </div>
      )}

    </div>
  );
}
