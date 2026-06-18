"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import imageCompression from "browser-image-compression";
import { useMutation } from "@tanstack/react-query";
import { sendOtp, verifyOtp, registerUser, setPassword } from "@/api/authApi";
import toast from "react-hot-toast";
import {
  Dumbbell, Mail, User, Phone, ShieldCheck,
  Eye, EyeOff, Lock, ArrowRight, ArrowLeft, CheckCircle2, Camera,
} from "lucide-react";

type Step = "send-otp" | "verify-otp" | "register" | "set-password";
const STEP_LABELS = ["Email", "Verify OTP", "Profile", "Password"];

function PasswordStrength({ password }: { password: string }) {
  const checks = [password.length >= 8, /[A-Z]/.test(password), /[0-9]/.test(password), /[^A-Za-z0-9]/.test(password)];
  const score = checks.filter(Boolean).length;
  const labels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "bg-red-500", "bg-yellow-500", "bg-blue-500", "bg-green-500"];
  const textColors = ["", "text-red-400", "text-yellow-400", "text-blue-400", "text-green-400"];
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

function OtpInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const slots = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const handleChange = (i: number, v: string) => {
    if (!/^\d*$/.test(v)) return;
    const next = slots.map((d, idx) => (idx === i ? v.slice(-1) : d));
    onChange(next.join(""));
    if (v && i < 5) inputs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (slots[i]) { onChange(slots.map((d, idx) => (idx === i ? "" : d)).join("")); }
      else if (i > 0) { inputs.current[i - 1]?.focus(); onChange(slots.map((d, idx) => (idx === i - 1 ? "" : d)).join("")); }
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    onChange(Array.from({ length: 6 }, (_, i) => pasted[i] ?? "").join(""));
    inputs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div className="flex gap-3 justify-center">
      {slots.map((d, i) => (
        <input
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className={`w-12 h-14 text-center text-xl font-bold rounded-xl border-2 transition-all outline-none bg-gray-900 text-white
            ${d ? "border-indigo-500 bg-indigo-600/20" : "border-gray-700"}
            focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20`}
        />
      ))}
    </div>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("send-otp");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [profile, setProfile] = useState({ full_name: "", mobile_no: "", role: "user" });
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [passwords, setPasswords] = useState({ password: "", confirm: "" });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const steps: Step[] = ["send-otp", "verify-otp", "register", "set-password"];
  const stepIndex = steps.indexOf(step);
  const goBack = () => { setError(""); if (stepIndex > 0) setStep(steps[stepIndex - 1] as Step); };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await imageCompression(file, { maxSizeMB: 0.5, maxWidthOrHeight: 512, useWebWorker: true });
      setProfileImage(compressed as File);
      setProfilePreview(URL.createObjectURL(compressed));
    } catch {
      setProfileImage(file);
      setProfilePreview(URL.createObjectURL(file));
    }
  };

  const sendOtpMutation = useMutation({
    mutationFn: sendOtp,
    onSuccess: () => { setError(""); setStep("verify-otp"); },
    onError: (err: any) => toast.error(err?.response?.data?.errors?.[0] ?? err?.response?.data?.message ?? "Failed to send OTP."),
  });

  const verifyOtpMutation = useMutation({
    mutationFn: verifyOtp,
    onSuccess: () => { setError(""); setStep("register"); },
    onError: (err: any) => toast.error(err?.response?.data?.errors?.[0] ?? err?.response?.data?.message ?? "Invalid OTP."),
  });

  const registerMutation = useMutation({
    mutationFn: registerUser,
    onSuccess: () => { setError(""); setStep("set-password"); },
    onError: (err: any) => {
      const msgs: string[] = err?.response?.data?.errors ?? [];
      if (msgs.length) msgs.forEach((m) => toast.error(m));
      else toast.error(err?.response?.data?.message ?? "Registration failed.");
    },
  });

  const setPasswordMutation = useMutation({
    mutationFn: setPassword,
    onSuccess: () => {
      toast.success("Account created successfully!");
      setSuccess("Account created! Redirecting to login...");
      setTimeout(() => router.push("/login"), 1500);
    },
    onError: (err: any) => {
      const msgs: string[] = err?.response?.data?.errors ?? [];
      if (msgs.length) msgs.forEach((m) => toast.error(m));
      else toast.error(err?.response?.data?.message ?? "Failed to set password.");
    },
  });

  return (
    <div className="min-h-screen flex bg-gray-950">
      {/* Left branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-gray-900 via-gray-950 to-indigo-950 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/30 via-transparent to-transparent pointer-events-none" />
        <Link href="/" className="flex items-center gap-2 z-10">
          <Dumbbell className="text-indigo-400" size={28} />
          <span className="text-2xl font-bold text-white tracking-tight">IronPeak</span>
        </Link>
        <div className="z-10">
          <h2 className="text-4xl font-extrabold text-white leading-tight mb-4">
            Start your<br /><span className="text-indigo-400">fitness journey.</span>
          </h2>
          <p className="text-gray-400 text-sm leading-relaxed max-w-sm mb-8">
            Join thousands of members who train smarter and achieve real results.
          </p>
          <div className="space-y-3">
            {STEP_LABELS.map((label, i) => (
              <div key={label} className="flex items-center gap-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${i < stepIndex ? "bg-indigo-600 text-white" :
                  i === stepIndex ? "bg-indigo-500 text-white ring-2 ring-indigo-400/40" :
                    "bg-gray-800 text-gray-500"
                  }`}>
                  {i < stepIndex ? <CheckCircle2 size={14} /> : i + 1}
                </div>
                <span className={`text-sm ${i === stepIndex ? "text-white font-medium" : i < stepIndex ? "text-indigo-400" : "text-gray-600"}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-gray-600 z-10">© {new Date().getFullYear()} IronPeak Fitness</p>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-2 mb-10 lg:hidden">
            <Dumbbell className="text-indigo-400" size={24} />
            <span className="text-xl font-bold text-white">IronPeak</span>
          </Link>

          <div className="flex gap-1.5 mb-8 lg:hidden">
            {steps.map((_, i) => (
              <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= stepIndex ? "bg-indigo-500" : "bg-gray-800"}`} />
            ))}
          </div>

          {stepIndex > 0 && (
            <button onClick={goBack} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors mb-6">
              <ArrowLeft size={16} /> Back
            </button>
          )}

          <h1 className="text-3xl font-extrabold text-white mb-1">Create account</h1>
          <p className="text-sm text-gray-400 mb-8">Step {stepIndex + 1} of 4 — {STEP_LABELS[stepIndex]}</p>

          {error && (
            <div className="mb-6 px-4 py-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-sm">
              <span className="flex items-start gap-2"><span className="mt-0.5 shrink-0">⚠</span> {error}</span>
            </div>
          )}
          {success && (
            <div className="mb-6 flex items-center gap-3 px-4 py-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl text-sm">
              <CheckCircle2 size={16} /> {success}
            </div>
          )}

          {/* Step 1: Email */}
          {step === "send-otp" && (
            <form onSubmit={(e) => { e.preventDefault(); setError(""); sendOtpMutation.mutate({ email }); }} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input
                    type="email" required value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    suppressHydrationWarning
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">{"We'll send a 6-digit OTP to verify your email."}</p>
              </div>
              <button type="submit" disabled={sendOtpMutation.isPending}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl text-sm transition-colors disabled:opacity-50">
                {sendOtpMutation.isPending
                  ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Sending OTP...</span>
                  : <>Send OTP <ArrowRight size={16} /></>}
              </button>
            </form>
          )}

          {/* Step 2: OTP */}
          {step === "verify-otp" && (
            <form onSubmit={(e) => { e.preventDefault(); setError(""); verifyOtpMutation.mutate({ email, otp }); }} className="space-y-6">
              <div className="text-center">
                <div className="w-14 h-14 bg-indigo-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <ShieldCheck className="text-indigo-400" size={26} />
                </div>
                <p className="text-gray-300 text-sm">OTP sent to</p>
                <p className="text-white font-semibold text-sm mt-0.5">{email}</p>
              </div>
              <OtpInput value={otp} onChange={setOtp} />
              <button type="submit" disabled={verifyOtpMutation.isPending || otp.replace(/ /g, "").length < 6}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl text-sm transition-colors disabled:opacity-50">
                {verifyOtpMutation.isPending
                  ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Verifying...</span>
                  : <>Verify OTP <ArrowRight size={16} /></>}
              </button>
              <button type="button"
                onClick={() => { setError(""); setOtp(""); sendOtpMutation.mutate({ email }); }}
                disabled={sendOtpMutation.isPending}
                className="w-full text-sm text-indigo-400 hover:text-indigo-300 transition-colors py-1">
                {sendOtpMutation.isPending ? "Resending..." : "Resend OTP"}
              </button>
            </form>
          )}

          {/* Step 3: Profile */}
          {step === "register" && (
            <form onSubmit={(e) => {
              e.preventDefault(); setError("");
              registerMutation.mutate({ ...profile, email, ...(profileImage ? { profile_image: profileImage } : {}) });
            }} className="space-y-5">
              <div className="flex flex-col items-center gap-2 mb-2">
                <button type="button" onClick={() => imageInputRef.current?.click()}
                  className="relative w-24 h-24 rounded-full bg-gray-800 border-2 border-dashed border-gray-600 hover:border-indigo-500 transition-colors overflow-hidden group focus:outline-none">
                  {profilePreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={profilePreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full gap-1">
                      <Camera className="text-gray-500 group-hover:text-indigo-400 transition-colors" size={22} />
                      <span className="text-xs text-gray-600 group-hover:text-indigo-400 transition-colors">Photo</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-full">
                    <Camera className="text-white" size={20} />
                  </div>
                </button>
                <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                <p className="text-xs text-gray-500">
                  {profileImage ? `${(profileImage.size / 1024).toFixed(0)} KB (compressed)` : "Upload profile photo (optional)"}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Full name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input type="text" required value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    placeholder="John Doe"
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Mobile number</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input type="tel" required value={profile.mobile_no}
                    onChange={(e) => setProfile({ ...profile, mobile_no: e.target.value })}
                    placeholder="9876543210"
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Role</label>
                <select value={profile.role} onChange={(e) => setProfile({ ...profile, role: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors">
                  <option value="user">Member</option>
                  <option value="gym_owner">Gym Owner</option>
                </select>
              </div>
              <button type="submit" disabled={registerMutation.isPending}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl text-sm transition-colors disabled:opacity-50">
                {registerMutation.isPending
                  ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</span>
                  : <>Continue <ArrowRight size={16} /></>}
              </button>
            </form>
          )}

          {/* Step 4: Password */}
          {step === "set-password" && (
            <form onSubmit={(e) => {
              e.preventDefault(); setError("");
              if (passwords.password !== passwords.confirm) { setError("Passwords do not match."); return; }
              setPasswordMutation.mutate({ email, password: passwords.password });
            }} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input type={showPw ? "text" : "password"} required value={passwords.password}
                    onChange={(e) => setPasswords({ ...passwords, password: e.target.value })}
                    placeholder="Min 8 characters"
                    suppressHydrationWarning
                    className="w-full bg-gray-900 border border-gray-700 rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                    {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <PasswordStrength password={passwords.password} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Confirm password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" size={16} />
                  <input type={showConfirm ? "text" : "password"} required value={passwords.confirm}
                    onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                    placeholder="••••••••"
                    suppressHydrationWarning
                    className={`w-full bg-gray-900 border rounded-xl pl-10 pr-11 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:ring-1 transition-colors ${passwords.confirm && passwords.confirm !== passwords.password
                      ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                      : "border-gray-700 focus:border-indigo-500 focus:ring-indigo-500"
                      }`}
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {passwords.confirm && passwords.confirm !== passwords.password && (
                  <p className="text-xs text-red-400 mt-1.5">{"Passwords don't match"}</p>
                )}
              </div>
              <button type="submit" disabled={setPasswordMutation.isPending}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl text-sm transition-colors disabled:opacity-50">
                {setPasswordMutation.isPending
                  ? <span className="flex items-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Creating account...</span>
                  : <>Create account <ArrowRight size={16} /></>}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-gray-500 mt-8">
            Already have an account?{" "}
            <Link href="/login" className="text-indigo-400 font-medium hover:text-indigo-300 transition-colors">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
