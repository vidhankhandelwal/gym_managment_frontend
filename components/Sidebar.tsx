"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getNavByRole, getDashboardRoot } from "@/data/panel-data";
import { getUser, logout } from "@/lib/auth";
import { logoutUser } from "@/api/authApi";
import { fetchProfile } from "@/api/profileApi";
import { LogOut, Dumbbell, UserCircle, X } from "lucide-react";
import { useState, useEffect } from "react";

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export default function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  // mounted guard — prevents SSR/client mismatch from cookie-derived state
  const [mounted, setMounted] = useState(false);
  const [role, setRole] = useState("member");
  const [cachedUser, setCachedUser] = useState<any>(null);

  useEffect(() => {
    const u = getUser();
    setCachedUser(u);
    // normalise role to lowercase so "Admin" / "ADMIN" all match
    setRole((u?.role ?? "member").toLowerCase());
    setMounted(true);
  }, []);

  const nav = getNavByRole(role);
  const dashRoot = getDashboardRoot(role);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
    staleTime: 1000 * 60 * 5,
    enabled: mounted,
  });
  const avatarSrc = profile?.profile_image ?? null;

  const logoutMutation = useMutation({
    mutationFn: logoutUser,
    onSettled: () => { logout(); router.push("/login"); },
  });

  const roleLabel: Record<string, string> = {
    member: "Member Panel",
    gym_owner: "Gym Owner Panel",
    admin: "Admin Panel",
  };

  // Before mount: render a skeleton sidebar with just icons so SSR output is stable
  if (!mounted) {
    return (
      <aside className="hidden md:flex flex-col shrink-0 w-16 sticky top-0 h-screen bg-gray-900 border-r border-gray-800">
        <div className="flex items-center justify-center px-4 py-4 border-b border-gray-800">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Dumbbell size={16} className="text-white" />
          </div>
        </div>
      </aside>
    );
  }

  return (
    <>
      {/* ── DESKTOP: in-flow, icon-only, expands on hover ── */}
      <aside className="
        hidden md:flex flex-col shrink-0
        w-16 hover:w-64
        sticky top-0 h-screen
        bg-gray-900 text-white
        border-r border-gray-800
        overflow-hidden
        transition-[width] duration-300 ease-in-out
        group
      ">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-gray-800 overflow-hidden">
          <Link href={dashRoot} className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0">
              <Dumbbell size={16} className="text-white" />
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 min-w-0 overflow-hidden">
              <p className="text-sm font-bold text-white leading-tight whitespace-nowrap">IronPeak</p>
              <p className="text-xs text-indigo-400 leading-tight whitespace-nowrap">{roleLabel[role]}</p>
            </div>
          </Link>
        </div>

        {/* Profile */}
        <Link
          href={`${dashRoot}/profile`}
          title={profile?.full_name ?? "Profile"}
          className="flex items-center gap-3 px-3.5 py-3 border-b border-gray-800 hover:bg-gray-800/60 transition-colors group/profile overflow-hidden"
        >
          <div className="w-9 h-9 rounded-full bg-gray-700 overflow-hidden shrink-0 ring-2 ring-gray-700 group-hover/profile:ring-indigo-500 transition-all">
            {avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarSrc} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <UserCircle className="text-gray-500" size={26} />
              </div>
            )}
          </div>
          <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex-1 min-w-0 overflow-hidden">
            <p className="text-sm font-semibold text-white truncate whitespace-nowrap">
              {profile?.full_name ?? cachedUser?.full_name ?? "..."}
            </p>
            <p className="text-xs text-gray-400 truncate whitespace-nowrap">
              {profile?.email ?? cachedUser?.email ?? ""}
            </p>
          </div>
        </Link>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto overflow-x-hidden">
          {nav.map(({ label, href, icon: Icon }) => {
            const active = pathname === href || (href !== dashRoot && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                title={label}
                className={`flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? "bg-indigo-600 text-white" : "text-gray-400 hover:bg-gray-800 hover:text-white"
                  }`}
              >
                <Icon size={18} className="shrink-0" />
                <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="px-2 py-3 border-t border-gray-800">
          <button
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            title="Logout"
            className="flex items-center gap-3 w-full px-2.5 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut size={18} className="shrink-0" />
            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
              {logoutMutation.isPending ? "Logging out..." : "Logout"}
            </span>
          </button>
        </div>
      </aside>

      {/* ── MOBILE: overlay drawer ── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onMobileClose} />
      )}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-72 flex flex-col
        bg-gray-900 text-white border-r border-gray-800
        transition-transform duration-300 ease-in-out
        md:hidden
        ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-gray-800">
          <Link href={dashRoot} onClick={onMobileClose} className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0">
              <Dumbbell size={16} className="text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">IronPeak</p>
              <p className="text-xs text-indigo-400 leading-tight">{roleLabel[role]}</p>
            </div>
          </Link>
          <button onClick={onMobileClose} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700 transition-colors">
            <X size={17} />
          </button>
        </div>

        {/* Profile */}
        <Link
          href={`${dashRoot}/profile`}
          onClick={onMobileClose}
          className="flex items-center gap-3 px-4 py-3 border-b border-gray-800 hover:bg-gray-800/60 transition-colors group"
        >
          <div className="w-9 h-9 rounded-full bg-gray-700 overflow-hidden shrink-0 ring-2 ring-gray-700 group-hover:ring-indigo-500 transition-all">
            {avatarSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarSrc} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <UserCircle className="text-gray-500" size={26} />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">
              {profile?.full_name ?? cachedUser?.full_name ?? "..."}
            </p>
            <p className="text-xs text-gray-400 truncate">
              {profile?.email ?? cachedUser?.email ?? ""}
            </p>
          </div>
        </Link>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
          {nav.map(({ label, href, icon: Icon }) => {
            const active = pathname === href || (href !== dashRoot && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={onMobileClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? "bg-indigo-600 text-white" : "text-gray-400 hover:bg-gray-800 hover:text-white"
                  }`}
              >
                <Icon size={18} className="shrink-0" />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="px-2 py-3 border-t border-gray-800">
          <button
            onClick={() => { onMobileClose(); logoutMutation.mutate(); }}
            disabled={logoutMutation.isPending}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut size={18} className="shrink-0" />
            {logoutMutation.isPending ? "Logging out..." : "Logout"}
          </button>
        </div>
      </div>
    </>
  );
}
