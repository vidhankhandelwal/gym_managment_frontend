"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchTrainersByGym, TrainerResponse } from "@/api/gymApi";
import { fetchGymByOwner } from "@/api/gymApi";
import { getUser } from "@/lib/auth";
import { useRouter, useParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import {
  ChevronLeft, User, Mail, Phone, Briefcase, Calendar,
  Star, Users, MapPin, Shield, Award, Clock,
  FileText, Loader2, Edit,
} from "lucide-react";
import Image from "next/image";

// ── Helpers ───────────────────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
}

function formatDate(iso?: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value?: string | number | null }) {
  if (value == null || value === "" || value === "—") return null;
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center shrink-0 mt-0.5">
        <Icon size={14} className="text-indigo-500" />
      </div>
      <div>
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-sm text-gray-800 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function SectionCard({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
        <div className="w-7 h-7 rounded-lg bg-indigo-600/10 flex items-center justify-center">
          <Icon size={14} className="text-indigo-600" />
        </div>
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TrainerDetailPage() {
  const router = useRouter();
  const params = useParams();
  const trainerId = params.trainerId as string;

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const user = mounted ? getUser() : null;
  const ownerId: string | undefined = user?._id ?? user?.id;

  const { data: gym } = useQuery({
    queryKey: ["gym", ownerId],
    queryFn: () => fetchGymByOwner(ownerId!),
    enabled: !!ownerId && mounted,
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const gymId = gym?._id;

  const { data: trainers = [], isLoading } = useQuery({
    queryKey: ["trainers", gymId],
    queryFn: () => fetchTrainersByGym(gymId!),
    enabled: !!gymId,
    staleTime: 1000 * 60 * 2,
  });

  const trainer: TrainerResponse | undefined = trainers.find((t) => t._id === trainerId);

  if (isLoading || !mounted) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={30} className="animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!trainer) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-lg font-semibold text-gray-700">Trainer not found</p>
        <button onClick={() => router.back()} className="mt-4 text-sm text-indigo-600 hover:underline">Go back</button>
      </div>
    );
  }

  const name = trainer.user_id?.full_name ?? "—";
  const email = trainer.user_id?.email ?? "—";
  const mobile = trainer.user_id?.mobile_no ?? "—";
  const profileImg = trainer.profile_image || trainer.user_id?.profile_image || null;

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header nav */}
      <div className="flex items-center gap-3 mb-6">
        <button type="button" onClick={() => router.back()}
          className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">Trainer Profile</h1>
          <p className="text-sm text-gray-400">Full details for {name}</p>
        </div>
        <button
          onClick={() => router.push(`/dashboard/gym-owner/trainers/${trainerId}/edit`)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          <Edit size={14} /> Edit
        </button>
      </div>

      {/* Profile hero */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-5 flex items-start gap-5">
        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-indigo-100 flex items-center justify-center shrink-0">
          {profileImg
            ? <img src={profileImg} alt={name} className="w-full h-full object-cover" />
            : <span className="text-2xl font-bold text-indigo-600">{initials(name)}</span>
          }
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-xl font-bold text-gray-900">{name}</h2>
              <p className="text-sm text-gray-400">{email}</p>
              <p className="text-sm text-gray-400">{mobile}</p>
            </div>
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
              trainer.status === "active" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
            }`}>
              {trainer.status ?? "active"}
            </span>
          </div>

          {/* Quick stats */}
          <div className="grid  sm:grid-cols-3 gap-3 mt-5">
            {[
              { label: "Experience", value: `${trainer.experience_years ?? 0} yrs` },
              { label: "Members", value: `${trainer.total_clients ?? 0} / ${trainer.max_members ?? 20}` },
              { label: "Shift", value: trainer.shift ?? "—" },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-3 text-center">
                <p className="text-sm font-bold text-gray-800">{value}</p>
                <p className="text-xs text-gray-400 mt-0.5">{label}</p>
              </div>
            ))}
          </div>

          {/* Specializations */}
          {(trainer.specialization?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {trainer.specialization!.map((s) => (
                <span key={s} className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-medium">{s}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Details grid */}
      <div className="grid md:grid-cols-2 gap-5">

        {/* Employment */}
        <SectionCard title="Employment Details" icon={Briefcase}>
          <InfoRow icon={Briefcase} label="Employee ID" value={trainer.employee_id} />
          <InfoRow icon={Calendar} label="Joining Date" value={formatDate(trainer.joining_date)} />
          <InfoRow icon={Clock} label="Shift" value={trainer.shift} />
          <InfoRow icon={User} label="Qualification" value={trainer.qualification} />
          <InfoRow icon={Star} label="Experience" value={trainer.experience_years != null ? `${trainer.experience_years} years` : null} />
          <InfoRow icon={FileText} label="Salary" value={trainer.salary != null ? `₹${trainer.salary.toLocaleString("en-IN")}` : null} />
        </SectionCard>

        {/* Schedule */}
        <SectionCard title="Schedule" icon={Calendar}>
          {trainer.working_days && trainer.working_days.length > 0 ? (
            <div>
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Working Days</p>
              <div className="flex flex-wrap gap-1.5">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => {
                  const full = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" }[d]!;
                  const active = trainer.working_days!.includes(full);
                  return (
                    <span key={d} className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                      active ? "bg-indigo-600 border-indigo-600 text-white" : "bg-gray-50 border-gray-200 text-gray-400"
                    }`}>{d}</span>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">No working days set</p>
          )}
          <InfoRow icon={Users} label="Max Members" value={trainer.max_members} />
        </SectionCard>

        {/* Contact & Address */}
        <SectionCard title="Contact & Address" icon={Phone}>
          <InfoRow icon={Mail} label="Email" value={email} />
          <InfoRow icon={Phone} label="Mobile" value={mobile} />
          <InfoRow icon={MapPin} label="Address" value={trainer.address} />
          {trainer.emergency_contact_name && (
            <div className="pt-2 border-t border-gray-100">
              <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Emergency Contact</p>
              <InfoRow icon={User} label="Name" value={trainer.emergency_contact_name} />
              <InfoRow icon={Phone} label="Number" value={trainer.emergency_contact_number} />
            </div>
          )}
        </SectionCard>

        {/* Certifications */}
        <SectionCard title="Certifications" icon={Award}>
          {(trainer.certifications?.length ?? 0) > 0 ? (
            <div className="space-y-2">
              {trainer.certifications!.map((c, i) => (
                <div key={i} className="flex items-center gap-2 p-2.5 bg-gray-50 rounded-xl">
                  <div className="w-6 h-6 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                    <Award size={12} className="text-indigo-600" />
                  </div>
                  <span className="text-sm text-gray-700">{c.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-400">No certifications added</p>
          )}
        </SectionCard>

        {/* Notes */}
        {trainer.notes && (
          <SectionCard title="Notes" icon={FileText}>
            <p className="text-sm text-gray-700 leading-relaxed">{trainer.notes}</p>
          </SectionCard>
        )}

        {/* Identity */}
        {(trainer.aadhar_number || trainer.aadhar_front_image || trainer.aadhar_back_image) && (
          <SectionCard title="Identity Documents" icon={Shield}>
            <InfoRow icon={Shield} label="Aadhar Number" value={trainer.aadhar_number ? `XXXX XXXX ${trainer.aadhar_number.slice(-4)}` : null} />
            <div className="grid grid-cols-2 gap-3 mt-2">
              {trainer.aadhar_front_image && (
                <div>
                  <p className="text-xs text-gray-400 mb-1">Aadhar Front</p>
                  <img src={trainer.aadhar_front_image} alt="Aadhar Front" className="w-full h-24 object-cover rounded-lg border border-gray-200" />
                </div>
              )}
              {trainer.aadhar_back_image && (
                <div>
                  <p className="text-xs text-gray-400 mb-1">Aadhar Back</p>
                  <Image src={trainer.aadhar_back_image} alt="Aadhar Back" className="w-full h-24 object-cover rounded-lg border border-gray-200" />
                </div>
              )}
            </div>
          </SectionCard>
        )}

      </div>

      {/* Joined date footer */}
      <p className="text-center text-xs text-gray-400 mt-6 pb-6">
        Trainer added on {formatDate(trainer.createdAt)}
      </p>
    </div>
  );
}
