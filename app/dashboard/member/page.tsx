"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchProfile } from "@/api/profileApi";
import { Dumbbell, CalendarDays, CreditCard, TrendingUp } from "lucide-react";
import { useState, useEffect } from "react";

export default function MemberDashboard() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
    staleTime: 1000 * 60 * 5,
    enabled: mounted,
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}!
        </h1>
        <p className="text-sm text-gray-500 mt-1">Here&apos;s your fitness overview.</p>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[
          { label: "Workouts this month", value: "12", icon: Dumbbell, color: "bg-indigo-50 text-indigo-600" },
          { label: "Classes booked", value: "4", icon: CalendarDays, color: "bg-green-50 text-green-600" },
          { label: "Active plan", value: "Pro", icon: CreditCard, color: "bg-purple-50 text-purple-600" },
          { label: "Streak", value: "7 days", icon: TrendingUp, color: "bg-orange-50 text-orange-600" },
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
    </div>
  );
}
