"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { sendTrainerOtp, verifyTrainerOtp, addTrainer, AddTrainerPayload } from "@/api/gymApi";
import toast from "react-hot-toast";
import {
  User, Phone, Mail, ChevronLeft, Upload, X, Loader2,
  ShieldCheck, Briefcase, Calendar, Award, Plus, Image as ImageIcon, Eye, EyeOff, KeyRound,
} from "lucide-react";

// ── Constants ────────────────────────────────────────────────────────────────

const SPECIALIZATION_OPTIONS = [
  "Weight Training", "Cardio", "Yoga", "Zumba", "CrossFit",
  "Pilates", "Boxing", "Nutrition", "Spinning", "Stretching",
];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SHIFTS = ["Morning", "Evening", "Full Day"];

// ── Types ────────────────────────────────────────────────────────────────────

type OtpStep = "idle" | "sent" | "verified";
interface CertEntry { name: string; image: File | null; preview: string | null; }
interface FormErrors { [key: string]: string; }

// ── Helpers ──────────────────────────────────────────────────────────────────

async function compressImage(file: File, maxW = 1280, q = 0.82): Promise<File> {
  return new Promise((resolve) => {
    const img = document.createElement("img");
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxW) { height = Math.round((height * maxW) / width); width = maxW; }
      const canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob ? new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }) : file),
        "image/jpeg", q
      );
    };
    img.src = url;
  });
}

// ── Sub-components (outside render) ──────────────────────────────────────────

function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-gray-200">
      <div className="w-8 h-8 rounded-lg bg-indigo-600/10 flex items-center justify-center">
        <Icon size={16} className="text-indigo-500" />
      </div>
      <h2 className="text-base font-semibold text-gray-800">{title}</h2>
    </div>
  );
}

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="text-xs text-red-500 mt-1">{msg}</p>;
}

function ImageUploadBox({
  preview, onUpload, onRemove, label, inputRef,
}: {
  preview: string | null;
  onUpload: (f: File) => void;
  onRemove: () => void;
  label: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-gray-700 mb-2">{label}</p>
      <input ref={inputRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); }} />
      {preview ? (
        <div className="relative h-28 w-full rounded-xl overflow-hidden border border-gray-200 group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt={label} className="w-full h-full object-cover" />
          <button type="button" onClick={onRemove}
            className="absolute top-1.5 right-1.5 p-1 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
            <X size={12} />
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => inputRef.current?.click()}
          className="w-full h-28 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors">
          <Upload size={18} />
          <span className="text-xs">Upload</span>
        </button>
      )}
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AddTrainerPage() {
  const router = useRouter();

  // OTP flow
  const [otpStep, setOtpStep] = useState<OtpStep>("idle");
  const [otp, setOtp] = useState("");

  // Required fields
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [mobileNo, setMobileNo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Optional fields
  const [employeeId, setEmployeeId] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [specialization, setSpecialization] = useState<string[]>([]);
  const [customSpec, setCustomSpec] = useState("");
  const [qualification, setQualification] = useState("");
  const [certifications, setCertifications] = useState<CertEntry[]>([]);
  const [experienceYears, setExperienceYears] = useState("");
  const [salary, setSalary] = useState("");
  const [shift, setShift] = useState("");
  const [workingDays, setWorkingDays] = useState<string[]>([]);
  const [maxMembers, setMaxMembers] = useState("20");
  const [address, setAddress] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyNumber, setEmergencyNumber] = useState("");
  const [aadharNumber, setAadharNumber] = useState("");
  const [notes, setNotes] = useState("");

  // Images
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const [aadharFront, setAadharFront] = useState<File | null>(null);
  const [aadharFrontPreview, setAadharFrontPreview] = useState<string | null>(null);
  const [aadharBack, setAadharBack] = useState<File | null>(null);
  const [aadharBackPreview, setAadharBackPreview] = useState<string | null>(null);

  const [errors, setErrors] = useState<FormErrors>({});

  const profileRef = useRef<HTMLInputElement>(null);
  const aadharFrontRef = useRef<HTMLInputElement>(null);
  const aadharBackRef = useRef<HTMLInputElement>(null);

  // ── Mutations ──────────────────────────────────────────────────────────────

  const sendOtpMutation = useMutation({
    mutationFn: () => sendTrainerOtp(email.trim()),
    onSuccess: () => { setOtpStep("sent"); toast.success("OTP sent! Valid for 10 minutes."); },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err?.response?.data?.message ?? "Failed to send OTP."),
  });

  const verifyOtpMutation = useMutation({
    mutationFn: () => verifyTrainerOtp(email.trim(), otp.trim()),
    onSuccess: () => { setOtpStep("verified"); toast.success("Email verified successfully!"); },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err?.response?.data?.message ?? "Invalid OTP."),
  });

  const submitMutation = useMutation({
    mutationFn: (payload: AddTrainerPayload) => addTrainer(payload),
    onSuccess: () => { toast.success("Trainer added successfully!"); router.push("/dashboard/gym-owner"); },
    onError: (err: { response?: { data?: { errors?: string[]; message?: string } } }) => {
      const msgs = err?.response?.data?.errors ?? [];
      if (msgs.length) msgs.forEach((m) => toast.error(m));
      else toast.error(err?.response?.data?.message ?? "Failed to add trainer.");
    },
  });

  // ── Validation ─────────────────────────────────────────────────────────────

  const validate = (): boolean => {
    const e: FormErrors = {};
    if (!email.trim()) e.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Enter a valid email";
    if (otpStep !== "verified") e.otp = "Please verify the email with OTP first";
    if (!fullName.trim()) e.fullName = "Full name is required";
    if (!mobileNo.trim()) e.mobileNo = "Mobile number is required";
    else if (!/^\d{10}$/.test(mobileNo.trim())) e.mobileNo = "Enter a valid 10-digit number";
    if (!password) e.password = "Password is required";
    else if (password.length < 6) e.password = "Password must be at least 6 characters";
    if (password !== confirmPassword) e.confirmPassword = "Passwords do not match";
    if (emergencyNumber && !/^\d{10}$/.test(emergencyNumber.trim()))
      e.emergencyNumber = "Enter a valid 10-digit number";
    if (aadharNumber && !/^\d{12}$/.test(aadharNumber.replace(/\s/g, "")))
      e.aadharNumber = "Aadhar must be 12 digits";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Submit ─────────────────────────────────────────────────────────────────

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) { toast.error("Please fix the errors before submitting."); return; }
    submitMutation.mutate({
      email: email.trim(),
      full_name: fullName.trim(),
      mobile_no: mobileNo.trim(),
      password,
      employee_id: employeeId.trim(),
      joining_date: joiningDate,
      specialization,
      qualification: qualification.trim(),
      certifications,
      experience_years: Number(experienceYears) || 0,
      salary: Number(salary) || 0,
      shift,
      working_days: workingDays,
      max_members: Number(maxMembers) || 20,
      address: address.trim(),
      emergency_contact_name: emergencyName.trim(),
      emergency_contact_number: emergencyNumber.trim(),
      aadhar_number: aadharNumber.replace(/\s/g, ""),
      notes: notes.trim() || undefined,
      profile_image: profileImage,
      aadhar_front_image: aadharFront,
      aadhar_back_image: aadharBack,
    });
  };

  // ── Handlers ───────────────────────────────────────────────────────────────

  const handleSingleImage = async (
    file: File,
    setter: (f: File) => void,
    previewSetter: (s: string) => void
  ) => {
    const compressed = await compressImage(file, 800, 0.85);
    setter(compressed);
    previewSetter(URL.createObjectURL(compressed));
  };

  const addCertification = () =>
    setCertifications((p) => [...p, { name: "", image: null, preview: null }]);

  const removeCertification = (i: number) =>
    setCertifications((p) => p.filter((_, idx) => idx !== i));

  const updateCertName = (i: number, val: string) =>
    setCertifications((p) => p.map((c, idx) => (idx === i ? { ...c, name: val } : c)));

  const handleCertImage = async (i: number, file: File) => {
    const compressed = await compressImage(file, 800, 0.85);
    setCertifications((p) =>
      p.map((c, idx) => idx === i ? { ...c, image: compressed, preview: URL.createObjectURL(compressed) } : c)
    );
  };

  const toggleSpec = (s: string) =>
    setSpecialization((p) => p.includes(s) ? p.filter((x) => x !== s) : [...p, s]);

  const addCustomSpec = () => {
    const v = customSpec.trim();
    if (v && !specialization.includes(v)) setSpecialization((p) => [...p, v]);
    setCustomSpec("");
  };

  const toggleDay = (d: string) =>
    setWorkingDays((p) => p.includes(d) ? p.filter((x) => x !== d) : [...p, d]);

  // ── Style helpers ──────────────────────────────────────────────────────────

  const inputCls = (field = "") =>
    `w-full bg-gray-50 border ${errors[field] ? "border-red-500" : "border-gray-200"} rounded-xl px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors`;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-full mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <button type="button" onClick={() => router.back()}
          className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors">
          <ChevronLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add New Trainer</h1>
          <p className="text-sm text-gray-500 mt-0.5">Verify the trainer&apos;s email and fill in their details.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">

        {/* ── Email Verification ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={ShieldCheck} title="Email Verification" />
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Trainer Email *</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email" value={email}
                    onChange={(e) => { setEmail(e.target.value); setOtpStep("idle"); setOtp(""); }}
                    placeholder="trainer@example.com"
                    disabled={otpStep === "verified"}
                    className={`${inputCls("email")} pl-10 disabled:opacity-60`}
                  />
                </div>
                {otpStep !== "verified" && (
                  <button type="button"
                    onClick={() => sendOtpMutation.mutate()}
                    disabled={sendOtpMutation.isPending || !email.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-2 whitespace-nowrap">
                    {sendOtpMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                    {otpStep === "sent" ? "Resend OTP" : "Send OTP"}
                  </button>
                )}
                {otpStep === "verified" && (
                  <span className="flex items-center gap-1.5 text-sm text-green-600 font-medium px-3">
                    <ShieldCheck size={16} /> Verified
                  </span>
                )}
              </div>
              <FieldError msg={errors.email} />
            </div>

            {otpStep === "sent" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Enter OTP</label>
                <div className="flex gap-2">
                  <input
                    value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    maxLength={6} placeholder="6-digit OTP"
                    className={`${inputCls("otp")} max-w-xs tracking-widest text-center text-lg`}
                  />
                  <button type="button"
                    onClick={() => verifyOtpMutation.mutate()}
                    disabled={verifyOtpMutation.isPending || otp.length < 4}
                    className="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-2">
                    {verifyOtpMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                    Verify
                  </button>
                </div>
                <FieldError msg={errors.otp} />
              </div>
            )}
            {otpStep === "idle" && errors.otp && <FieldError msg={errors.otp} />}
          </div>
        </div>

        {/* ── Set Password ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={KeyRound} title="Set Login Password" />
          <p className="text-xs text-gray-400 mb-4 -mt-2">
            This password will be used by the trainer to log in to their account.
          </p>
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Password *</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className={`${inputCls("password")} pr-10`}
                />
                <button type="button" onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <FieldError msg={errors.password} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm Password *</label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={`${inputCls("confirmPassword")} pr-10`}
                />
                <button type="button" onClick={() => setShowConfirm((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <FieldError msg={errors.confirmPassword} />
            </div>
            <div className="sm:col-span-2">
              <ul className="text-xs text-gray-400 flex gap-4 flex-wrap">
                <li className={password.length >= 6 ? "text-green-500" : ""}>✓ At least 6 characters</li>
                <li className={/[A-Z]/.test(password) ? "text-green-500" : ""}>✓ One uppercase letter</li>
                <li className={/\d/.test(password) ? "text-green-500" : ""}>✓ One number</li>
                <li className={password === confirmPassword && password.length > 0 ? "text-green-500" : ""}>✓ Passwords match</li>
              </ul>
            </div>
          </div>
        </div>

        {/* ── Basic Info ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={User} title="Basic Information" />
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name *</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rahul Sharma" className={inputCls("fullName")} />
              <FieldError msg={errors.fullName} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Mobile Number *</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={mobileNo} onChange={(e) => setMobileNo(e.target.value.replace(/\D/g, ""))}
                  maxLength={10} placeholder="9876543210" className={`${inputCls("mobileNo")} pl-10`} />
              </div>
              <FieldError msg={errors.mobileNo} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Employee ID</label>
              <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="EMP-001" className={inputCls()} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Joining Date</label>
              <div className="relative">
                <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)}
                  className={`${inputCls()} pl-10`} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Experience (years)</label>
              <input type="number" min="0" value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                placeholder="e.g. 3" className={inputCls()} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Qualification</label>
              <input value={qualification} onChange={(e) => setQualification(e.target.value)}
                placeholder="e.g. B.Sc. Sports Science" className={inputCls()} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Salary (₹)</label>
              <input type="number" min="0" value={salary} onChange={(e) => setSalary(e.target.value)}
                placeholder="e.g. 25000" className={inputCls()} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Address</label>
              <textarea value={address} onChange={(e) => setAddress(e.target.value)}
                rows={2} placeholder="Trainer's home address"
                className={`${inputCls()} resize-none`} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Notes</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
                rows={2} placeholder="Any additional notes..."
                className={`${inputCls()} resize-none`} />
            </div>
          </div>
        </div>

        {/* ── Schedule ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Calendar} title="Schedule" />
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Shift</label>
              <div className="flex gap-2 flex-wrap">
                {SHIFTS.map((s) => (
                  <button type="button" key={s} onClick={() => setShift(s === shift ? "" : s)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${shift === s
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-400 hover:text-indigo-600"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Max Members</label>
              <input type="number" min="1" value={maxMembers}
                onChange={(e) => setMaxMembers(e.target.value)}
                placeholder="20" className={inputCls()} />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Working Days</label>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d) => (
                  <button type="button" key={d} onClick={() => toggleDay(d)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${workingDays.includes(d)
                      ? "bg-indigo-600 border-indigo-600 text-white"
                      : "bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-400 hover:text-indigo-600"}`}>
                    {d.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Specialization ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Briefcase} title="Specialization" />
          <div className="flex flex-wrap gap-2 mb-4">
            {SPECIALIZATION_OPTIONS.map((s) => (
              <button type="button" key={s} onClick={() => toggleSpec(s)}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${specialization.includes(s)
                  ? "bg-indigo-600 border-indigo-600 text-white"
                  : "bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-400 hover:text-indigo-600"}`}>
                {s}
              </button>
            ))}
          </div>
          {specialization.filter((s) => !SPECIALIZATION_OPTIONS.includes(s)).map((s) => (
            <span key={s}
              className="inline-flex items-center gap-1 mr-2 mb-2 px-3.5 py-1.5 rounded-full text-sm font-medium bg-indigo-600 border border-indigo-600 text-white">
              {s}
              <button type="button" onClick={() => setSpecialization((p) => p.filter((x) => x !== s))}>
                <X size={12} />
              </button>
            </span>
          ))}
          <div className="flex gap-2 mt-3">
            <input value={customSpec} onChange={(e) => setCustomSpec(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustomSpec())}
              placeholder="Add custom specialization..."
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors" />
            <button type="button" onClick={addCustomSpec}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-1">
              <Plus size={14} /> Add
            </button>
          </div>
        </div>

        {/* ── Certifications ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Award} title="Certifications" />
          <div className="space-y-3">
            {certifications.map((cert, i) => (
              <div key={i} className="flex gap-3 items-start p-3 bg-gray-50 rounded-xl border border-gray-200">
                <div className="flex-1">
                  <input value={cert.name} onChange={(e) => updateCertName(i, e.target.value)}
                    placeholder="e.g. ACE Certified Personal Trainer"
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-indigo-500 transition-colors" />
                </div>
                <div className="relative">
                  <input type="file" accept="image/*" className="hidden"
                    id={`cert-img-${i}`}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCertImage(i, f); }} />
                  {cert.preview ? (
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-gray-200 group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cert.preview} alt="cert" className="w-full h-full object-cover" />
                      <button type="button"
                        onClick={() => setCertifications((p) => p.map((c, idx) => idx === i ? { ...c, image: null, preview: null } : c))}
                        className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <X size={10} className="text-white" />
                      </button>
                    </div>
                  ) : (
                    <label htmlFor={`cert-img-${i}`}
                      className="w-10 h-10 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors cursor-pointer">
                      <ImageIcon size={14} />
                    </label>
                  )}
                </div>
                <button type="button" onClick={() => removeCertification(i)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                  <X size={15} />
                </button>
              </div>
            ))}
            <button type="button" onClick={addCertification}
              className="w-full py-2.5 rounded-xl border-2 border-dashed border-gray-300 text-sm text-gray-500 hover:border-indigo-400 hover:text-indigo-600 transition-colors flex items-center justify-center gap-1.5">
              <Plus size={15} /> Add Certification
            </button>
          </div>
        </div>

        {/* ── Emergency Contact ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={Phone} title="Emergency Contact" />
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Contact Name</label>
              <input value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)}
                placeholder="e.g. Ramesh Sharma" className={inputCls()} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Contact Number</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={emergencyNumber}
                  onChange={(e) => setEmergencyNumber(e.target.value.replace(/\D/g, ""))}
                  maxLength={10} placeholder="9876543210"
                  className={`${inputCls("emergencyNumber")} pl-10`} />
              </div>
              <FieldError msg={errors.emergencyNumber} />
            </div>
          </div>
        </div>

        {/* ── Identity Documents ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={ShieldCheck} title="Identity Documents" />
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Aadhar Number</label>
              <input value={aadharNumber}
                onChange={(e) => setAadharNumber(e.target.value.replace(/\D/g, ""))}
                maxLength={12} placeholder="12-digit Aadhar number"
                className={inputCls("aadharNumber")} />
              <FieldError msg={errors.aadharNumber} />
            </div>
            <div className="grid sm:grid-cols-2 gap-5">
              <ImageUploadBox
                preview={aadharFrontPreview}
                onUpload={(f) => handleSingleImage(f, setAadharFront, setAadharFrontPreview)}
                onRemove={() => { setAadharFront(null); setAadharFrontPreview(null); }}
                label="Aadhar Front"
                inputRef={aadharFrontRef}
              />
              <ImageUploadBox
                preview={aadharBackPreview}
                onUpload={(f) => handleSingleImage(f, setAadharBack, setAadharBackPreview)}
                onRemove={() => { setAadharBack(null); setAadharBackPreview(null); }}
                label="Aadhar Back"
                inputRef={aadharBackRef}
              />
            </div>
          </div>
        </div>

        {/* ── Profile Image ── */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <SectionHeader icon={ImageIcon} title="Profile Image" />
          <input ref={profileRef} type="file" accept="image/*" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleSingleImage(f, setProfileImage, setProfilePreview); }} />
          {profilePreview ? (
            <div className="relative w-28 h-28 rounded-xl overflow-hidden border border-gray-200 group">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={profilePreview} alt="Profile" className="w-full h-full object-cover" />
              <button type="button" onClick={() => { setProfileImage(null); setProfilePreview(null); }}
                className="absolute top-1.5 right-1.5 p-1 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <X size={12} />
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => profileRef.current?.click()}
              className="w-28 h-28 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors">
              <Upload size={20} />
              <span className="text-xs">Upload photo</span>
            </button>
          )}
        </div>

        {/* ── Actions ── */}
        <div className="flex items-center justify-end gap-3 pb-10">
          <button type="button" onClick={() => router.back()}
            className="px-6 py-2.5 rounded-xl border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button type="submit"
            disabled={submitMutation.isPending}
            className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition-colors flex items-center gap-2">
            {submitMutation.isPending && <Loader2 size={15} className="animate-spin" />}
            Add Trainer
          </button>
        </div>

      </form>
    </div>
  );
}
