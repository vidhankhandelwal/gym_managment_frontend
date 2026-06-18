"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { loginUser } from "@/api/authApi";
import { setToken, setUser } from "@/lib/auth";
import toast from "react-hot-toast";
import { Dumbbell, Eye, EyeOff, Mail, Lock, ArrowRight, AlertTriangle } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionExpired = params.get("session") === "expired";

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: loginUser,
    onSuccess: (res) => {
      const { token, user } = res;
      setToken(token);
      setUser(user);
      if (user.role === "admin") router.push("/dashboard/admin");
      else if (user.role === "gym_owner") router.push("/dashboard/gym-owner");
      else router.push("/dashboard/member");
    },
    onError: (err: any) => {
      const msgs: string[] = err?.response?.data?.errors ?? [];
      if (msgs.length) msgs.forEach((m) => toast.error(m));
      else toast.error(err?.response?.data?.message ?? "Login failed.");
    },
  });

  return (
    <div className="min-h-screen flex bg-gray-950">
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-gray-900 via-gray-950 to-indigo-950 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/30 via-transparent to-transparent pointer-events-none" />
        <Link href="/" className="flex items-center gap-2 z-10">
          <Dumbbell className="text-indigo-400" size={28} />
          <span className="text-2xl font-bold text-white tracking-tight">IronPeak</span>
        </Link>
        <div className="z-10">
          <h2 className="text-4xl font-extrabold text-white leading-tight mb-4">
            Welcome back,<br /><span className="text-indigo-400">Champion.</span>
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
            Track your workouts, manage memberships, and stay on top of your fitness journey.
          </p>
          <div className="mt-10 flex gap-6">
            {[["10K+", "Members"], ["50+", "Trainers"], ["24/7", "Access"]].map(([val, label]) => (
              <div key={label}>
                <p className="text-2xl font-bold text-indigo-400">{val}</p>
                <p className="text-xs text-gray-500 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-gray-600 z-10">© {new Date().getFullYear()} IronPeak Fitness</p>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-2 mb-10 lg:hidden">
            <Dumbbell className="text-indigo-400" size={24} />
            <span className="text-xl font-bold text-white tracking-tight">IronPeak</span>
          </Link>

          <h1 className="text-3xl font-extrabold text-white mb-1">Sign in</h1>
          <p className="text-sm text-gray-400 mb-8">Enter your credentials to access your dashboard.</p>

          {sessionExpired && (
            <div className="mb-6 flex items-start gap-3 px-4 py-3 bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 rounded-xl text-sm">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              Your session has expired. Please sign in again.
            </div>
          )}

          {error && (
            <div className="mb-6 flex items-start gap-3 px-4 py-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-sm">
              <span className="mt-0.5">⚠</span> {error}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); setError(""); mutation.mutate(form); }} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <input type="email" required value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  suppressHydrationWarning
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-sm font-medium text-gray-300">Password</label>
                <Link href="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                <input type={showPw ? "text" : "password"} required value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  suppressHydrationWarning
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={mutation.isPending}
              className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2">
              {mutation.isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : <>Sign in <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-8">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-indigo-400 font-medium hover:text-indigo-300 transition-colors">
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <span className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
