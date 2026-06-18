"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { resetPassword } from "@/api/authApi";
import toast from "react-hot-toast";
import { Dumbbell, Lock, Eye, EyeOff, ArrowRight, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

function PasswordStrength({ password }: { password: string }) {
  const checks = [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)];
  const score = checks.filter(Boolean).length;
  const colors = ["", "bg-red-500", "bg-yellow-500", "bg-blue-500", "bg-green-500"];
  const textColors = ["", "text-red-400", "text-yellow-400", "text-blue-400", "text-green-400"];
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  if (!password) return null;
  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${i <= score ? colors[score] : "bg-gray-700"}`} />
        ))}
      </div>
      <p className={`text-xs ${textColors[score]}`}>{labels[score]}</p>
    </div>
  );
}

function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";

  const [passwords, setPasswords] = useState({ new_password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [localError, setLocalError] = useState("");
  const [success, setSuccess] = useState(false);

  const mutation = useMutation({
    mutationFn: resetPassword,
    onSuccess: () => { toast.success("Password reset successfully!"); setSuccess(true); setTimeout(() => router.push("/login"), 2000); },
    onError: (err: any) => toast.error(err?.response?.data?.errors?.[0] ?? err?.response?.data?.message ?? "Password reset failed."),
  });

  if (!email || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-950 px-6">
        <div className="w-full max-w-md text-center">
          <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="text-red-400" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Invalid link</h1>
          <p className="text-gray-400 text-sm mb-6">This reset link is invalid or has expired.</p>
          <Link href="/forgot-password" className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors">
            Request new link <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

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
            Set a strong<br /><span className="text-indigo-400">new password.</span>
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
            Use at least 8 characters with uppercase letters, numbers, and symbols.
          </p>
        </div>
        <p className="text-xs text-gray-600 z-10">© {new Date().getFullYear()} IronPeak Fitness</p>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-2 mb-10 lg:hidden">
            <Dumbbell className="text-indigo-400" size={24} />
            <span className="text-xl font-bold text-white">IronPeak</span>
          </Link>

          {success ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="text-green-400" size={32} />
              </div>
              <h1 className="text-3xl font-extrabold text-white mb-2">Password reset!</h1>
              <p className="text-gray-400 text-sm mb-8">Redirecting to sign in...</p>
              <Link href="/login" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
                <ArrowLeft size={14} /> Go to sign in
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold text-white mb-1">Reset password</h1>
              <p className="text-sm text-gray-400 mb-8">Choose a new password for your account.</p>

              {localError && (
                <div className="mb-6 flex items-start gap-3 px-4 py-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-sm">
                  <span className="mt-0.5">⚠</span> {localError}
                </div>
              )}

              <form onSubmit={(e) => {
                e.preventDefault();
                setLocalError("");
                if (passwords.new_password !== passwords.confirm) { setLocalError("Passwords do not match."); return; }
                mutation.mutate({ email, token, new_password: passwords.new_password });
              }} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">New password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input type={showPw ? "text" : "password"} required value={passwords.new_password}
                      onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                      placeholder="Min 8 characters"
                      suppressHydrationWarning
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                    />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <PasswordStrength password={passwords.new_password} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Confirm password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input type={showConfirm ? "text" : "password"} required value={passwords.confirm}
                      onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                      placeholder="••••••••"
                      suppressHydrationWarning
                      className={`w-full bg-gray-900 border rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-1 transition-colors ${passwords.confirm && passwords.confirm !== passwords.new_password
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                        : "border-gray-700 focus:border-indigo-500 focus:ring-indigo-500"
                        }`}
                    />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {passwords.confirm && passwords.confirm !== passwords.new_password && (
                    <p className="text-xs text-red-400 mt-1.5">{"Passwords don't match"}</p>
                  )}
                </div>
                <button type="submit" disabled={mutation.isPending}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl text-sm transition-colors disabled:opacity-50">
                  {mutation.isPending ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Resetting...
                    </span>
                  ) : <>Reset password <ArrowRight size={16} /></>}
                </button>
              </form>

              <div className="mt-8 text-center">
                <Link href="/login" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
                  <ArrowLeft size={14} /> Back to sign in
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-950">
        <span className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
