"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchTrainersByGym, TrainerResponse } from "@/api/gymApi";
import { fetchGymByOwner } from "@/api/gymApi";
import { getUser } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  UserPlus, User, Star, Users, Briefcase, Calendar,
  Search, Loader2, Dumbbell,
} from "lucide-react";

// ── Helpers ───────────────────────────────────────────────────────────────────

function avatar(trainer: TrainerResponse) {
  return trainer.profile_image || trainer.user_id?.profile_image || null;
}

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function statusColor(status = "active") {
  return status === "active"
    ? "bg-green-100 text-green-700"
    : "bg-yellow-100 text-yellow-700";
}

// ── Trainer Card ──────────────────────────────────────────────────────────────

function TrainerCard({ trainer, onView }: { trainer: TrainerResponse; onView: () => void }) {
  const name = trainer.user_id?.full_name ?? "—";
  const email = trainer.user_id?.email ?? "—";
  const mobile = trainer.user_id?.mobile_no ?? "—";
  const img = avatar(trainer);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow p-5 flex flex-col gap-4">
      {/* Top row */}
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl overflow-hidden bg-indigo-100 flex items-center justify-center shrink-0">
          {img
            ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt={name} className="w-full h-full object-cover" />
            : <span className="text-indigo-600 font-bold text-sm">{initials(name)}</span>
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 truncate">{name}</p>
          <p className="text-xs text-gray-400 truncate">{email}</p>
          <p className="text-xs text-gray-400">{mobile}</p>
        </div>
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusColor(trainer.status)}`}>
          {trainer.status ?? "active"}
        </span>
      </div>

      {/* Chips */}
      <div className="flex flex-wrap gap-1.5">
        {trainer.specialization?.slice(0, 3).map((s) => (
          <span key={s} className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-medium">
            {s}
          </span>
        ))}
        {(trainer.specialization?.length ?? 0) > 3 && (
          <span className="text-xs bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full">
            +{(trainer.specialization?.length ?? 0) - 3}
          </span>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="bg-gray-50 rounded-xl py-2">
          <p className="text-sm font-bold text-gray-800">{trainer.experience_years ?? 0}</p>
          <p className="text-xs text-gray-400">Yrs exp</p>
        </div>
        <div className="bg-gray-50 rounded-xl py-2">
          <p className="text-sm font-bold text-gray-800">{trainer.total_clients ?? 0}/{trainer.max_members ?? 20}</p>
          <p className="text-xs text-gray-400">Members</p>
        </div>
       
      </div>

      {/* Meta */}
      <div className="flex items-center gap-3 text-xs text-gray-400">
        {trainer.shift && (
          <span className="flex items-center gap-1"><Calendar size={11} />{trainer.shift}</span>
        )}
        {trainer.employee_id && (
          <span className="flex items-center gap-1"><Briefcase size={11} />{trainer.employee_id}</span>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1 border-t border-gray-100">
        <button
          onClick={onView}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors"
        >
          <User size={14} /> View
        </button>
        <button
          onClick={() => {/* edit route */}}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium transition-colors"
        >
          Edit
        </button>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TrainersPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");

  // Hydration guard — avoids SSR/client mismatch from cookie-derived state
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const user = mounted ? getUser() : null;
  const ownerId: string | undefined = user?._id ?? user?.id;

  // First get the gym to obtain gymId
  const { data: gym, isLoading: gymLoading } = useQuery({
    queryKey: ["gym", ownerId],
    queryFn: () => fetchGymByOwner(ownerId!),
    enabled: !!ownerId && mounted,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const gymId = gym?._id;

  const { data: trainers = [], isLoading: trainersLoading } = useQuery({
    queryKey: ["trainers", gymId],
    queryFn: () => fetchTrainersByGym(gymId!),
    enabled: !!gymId,
    staleTime: 1000 * 60 * 2,
  });

  const isLoading = gymLoading || trainersLoading;

  const filtered = trainers.filter((t) => {
    const q = search.toLowerCase();
    const name = t.user_id?.full_name?.toLowerCase() ?? "";
    const email = t.user_id?.email?.toLowerCase() ?? "";
    const specs = t.specialization?.join(" ").toLowerCase() ?? "";
    return name.includes(q) || email.includes(q) || specs.includes(q);
  });

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Trainers</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {isLoading ? "Loading..." : `${trainers.length} trainer${trainers.length !== 1 ? "s" : ""} in your gym`}
          </p>
        </div>
        <button
          onClick={() => router.push("/dashboard/gym-owner/add-trainer")}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors shadow-sm"
        >
          <UserPlus size={16} />
          Add Trainer
        </button>
      </div>

      {/* Search */}
      {!isLoading && trainers.length > 0 && (
        <div className="relative mb-6 max-w-sm">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or specialization..."
            className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors shadow-sm"
          />
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={28} className="animate-spin text-indigo-500" />
        </div>
      )}

      {/* No gym */}
      {!isLoading && !gymId && (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
            <Dumbbell size={26} className="text-indigo-400" />
          </div>
          <p className="font-semibold text-gray-700">No gym found</p>
          <p className="text-sm text-gray-400 mt-1">Add your gym first before managing trainers.</p>
        </div>
      )}

      {/* Empty */}
      {!isLoading && gymId && trainers.length === 0 && (
        <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-12 flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4">
            <Users size={26} className="text-indigo-400" />
          </div>
          <p className="font-semibold text-gray-700">No trainers yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">Add your first trainer to get started.</p>
          <button
            onClick={() => router.push("/dashboard/gym-owner/add-trainer")}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
          >
            <UserPlus size={15} /> Add Trainer
          </button>
        </div>
      )}

      {/* No search results */}
      {!isLoading && gymId && trainers.length > 0 && filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400 text-sm">
          No trainers match &quot;{search}&quot;
        </div>
      )}

      {/* Grid */}
      {!isLoading && filtered.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((trainer) => (
            <TrainerCard
              key={trainer._id}
              trainer={trainer}
              onView={() => router.push(`/dashboard/gym-owner/trainers/${trainer._id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
