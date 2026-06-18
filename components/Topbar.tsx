"use client";

import { fetchProfile } from "@/api/profileApi";
import { useQuery } from "@tanstack/react-query";
import { getUser } from "@/lib/auth";
import { Menu, Bell, UserCircle } from "lucide-react";
import Link from "next/link";
import { getDashboardRoot } from "@/data/panel-data";
import { useState, useEffect } from "react";

interface TopbarProps {
  onMenuClick: () => void;
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  // Read user only on client to avoid hydration mismatch
  const [mounted, setMounted] = useState(false);
  const [role, setRole] = useState("member");
  const [cachedUser, setCachedUser] = useState<any>(null);
  useEffect(() => {
    const u = getUser();
    setCachedUser(u);
    setRole(u?.role ?? "member");
    setMounted(true);
  }, []);
  const dashRoot = getDashboardRoot(role);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
    staleTime: 1000 * 60 * 5,
    enabled: mounted,
  });
  const avatarSrc = profile?.profile_image ?? null;

  const roleLabel: Record<string, string> = {
    member: "Member",
    gym_owner: "Gym Owner",
    admin: "Admin",
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 md:px-6 bg-white border-b border-gray-200 shadow-sm">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
          aria-label="Open sidebar"
        >
          <Menu size={20} />
        </button>
        <div className="hidden sm:block">
          <p className="text-sm font-semibold text-gray-800">IronPeak</p>
          {mounted && <p className="text-xs text-gray-400">{roleLabel[role] ?? "Dashboard"}</p>}
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        <button className="relative p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors">
          <Bell size={19} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-indigo-500 rounded-full" />
        </button>

        {mounted && (
          <Link
            href={`${dashRoot}/profile`}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-gray-100 transition-colors group"
          >
            <div className="w-8 h-8 rounded-full bg-gray-200 overflow-hidden ring-2 ring-gray-200 group-hover:ring-indigo-400 transition-all shrink-0">
              {avatarSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarSrc} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <UserCircle className="text-gray-400" size={24} />
                </div>
              )}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-semibold text-gray-800 leading-tight line-clamp-1">
                {profile?.full_name ?? cachedUser?.full_name ?? "..."}
              </p>
              <p className="text-xs text-gray-400 leading-tight">{roleLabel[role]}</p>
            </div>
          </Link>
        )}
      </div>
    </header>
  );
}
