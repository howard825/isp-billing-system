"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { User, Camera, Lock, Save, Mail, Building2, ShieldCheck } from "lucide-react";

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    avatarUrl: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    apiFetch("/api/profile")
      .then((res) => {
        if (res && !res.error) {
          setUser(res);
          setForm((prev) => ({
            ...prev,
            name: res.name || "",
            email: res.email || "",
            avatarUrl: res.avatarUrl || "",
          }));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      return alert("Masyadong malaki ang picture (max 2MB).");
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, avatarUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      return alert("Hindi magkatugma ang New Password at Confirm Password.");
    }

    setSaving(true);
    const res = await apiFetch("/api/profile", {
      method: "PUT",
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        avatarUrl: form.avatarUrl,
        currentPassword: form.currentPassword || undefined,
        newPassword: form.newPassword || undefined,
      }),
    });
    setSaving(false);

    if (res?.error) {
      alert(res.error);
      return;
    }

    alert(res?.message || "Profile updated!");
    setUser(res.user);
    setForm((prev) => ({
      ...prev,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    }));

    // I-sync ang localStorage para ma-update din ang top header/sidebar
    const saved = localStorage.getItem("rms_user");
    if (saved) {
      const parsed = JSON.parse(saved);
      localStorage.setItem(
        "rms_user",
        JSON.stringify({
          ...parsed,
          name: res.user.name,
          email: res.user.email,
          avatarUrl: res.user.avatarUrl,
        })
      );
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        Loading profile...
      </div>
    );
  }

  const initials = (form.name || "U")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <User className="w-5 h-5 text-emerald-400" /> My Profile
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          I-update ang iyong profile picture, pangalan, email address, at password.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Avatar Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center gap-5">
          <div className="relative">
            {form.avatarUrl ? (
              <img
                src={form.avatarUrl}
                alt="Profile Avatar"
                className="w-24 h-24 rounded-full object-cover border-2 border-emerald-500"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-emerald-500/15 border-2 border-emerald-500/40 text-emerald-400 flex items-center justify-center text-2xl font-extrabold">
                {initials}
              </div>
            )}
            <label className="absolute bottom-0 right-0 p-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-slate-950 cursor-pointer shadow-lg">
              <Camera className="w-4 h-4" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>

          <div className="text-center sm:text-left space-y-1">
            <h2 className="text-lg font-bold text-white">{user?.name}</h2>
            <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 font-bold">
                <ShieldCheck className="w-3 h-3" /> {user?.role}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                <Building2 className="w-3 h-3" /> {user?.branch?.name || "All Branches"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 pt-1">
              JPG o PNG, maximum 2MB.{" "}
              {form.avatarUrl && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, avatarUrl: "" }))}
                  className="text-rose-400 hover:text-rose-300 font-semibold ml-1 underline"
                >
                  Remove photo
                </button>
              )}
            </p>
          </div>
        </div>

        {/* Account Details */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-emerald-400" /> Account Details
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Full Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Email Address</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Change Password */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-400" /> Change Password
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Iwanang blangko kung hindi mo papalitan ang password mo.
            </p>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Current Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">New Password</label>
              <input
                type="password"
                placeholder="Min 6 characters"
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Confirm New Password</label>
              <input
                type="password"
                placeholder="Repeat password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            disabled={saving}
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm transition"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving Changes..." : "Save Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}