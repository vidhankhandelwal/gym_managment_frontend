"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { forgotPassword } from "@/api/authApi";
import toast from "react-hot-toast";
import { Dumbbell, Mail, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const mutation = useMutation({
    mutationFn: forgotPassword,
    onSuccess: () => { toast.success("Reset link sent! Check your inbox."); setSent(true); },
    onError: (err: any) => toast.error(err?.response?.data?.errors?.[0] ?? err?.response?.data?.message ?? "Failed to send reset link."),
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
            No worries,<br /><span className="text-indigo-400">we got you.</span>
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed max-w-sm">
            Password reset is quick and secure. Just enter your email and follow the link we send you.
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

          {sent ? (
            <div className="text-center">
              <div className="w-16 h-16 bg-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="text-green-400" size={32} />
              </div>
              <h1 className="text-3xl font-extrabold text-white mb-2">Check your inbox</h1>
              <p className="text-gray-400 text-sm mb-1">We sent a reset link to</p>
              <p className="text-indigo-400 font-semibold text-sm mb-8">{email}</p>
              <p className="text-xs text-gray-500 mb-8">
                {"Didn't receive it? Check spam or "}
                <button onClick={() => setSent(false)} className="text-indigo-400 hover:text-indigo-300 underline">
                  try again
                </button>
              </p>
              <Link href="/login" className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
                <ArrowLeft size={14} /> Back to sign in
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-3xl font-extrabold text-white mb-1">Forgot password?</h1>
              <p className="text-sm text-gray-400 mb-8">{"Enter your email and we'll send you a reset link."}</p>

              <form onSubmit={(e) => { e.preventDefault(); mutation.mutate({ email }); }} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                    <input type="email" required value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      suppressHydrationWarning
                      className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                    />
                  </div>
                </div>
                <button type="submit" disabled={mutation.isPending}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl text-sm transition-colors disabled:opacity-50">
                  {mutation.isPending ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending...
                    </span>
                  ) : <>Send reset link <ArrowRight size={16} /></>}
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
