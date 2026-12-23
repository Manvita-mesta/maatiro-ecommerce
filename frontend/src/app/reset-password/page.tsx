"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

function ResetPasswordContent() {
  const params = useSearchParams();
  const router = useRouter();
  const { showToast } = useStore();

  const [email, setEmail] = useState(params.get("email") || "");
  const [token, setToken] = useState(params.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email, token, newPassword, confirmPassword }),
      });
      showToast(res.message, "success");
      router.push("/login");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not reset password.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-5">
        <h1 className="font-serif text-3xl font-semibold text-[#344B35] text-center">Reset Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
          />
          <input
            type="text"
            required
            placeholder="Reset Token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
          />
          <input
            type="password"
            required
            placeholder="Confirm New Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#344B35] text-white py-3 text-sm font-semibold"
          >
            {loading ? "Updating..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-[#66734B]">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
