"use client";

import React, { useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";

export default function ForgotPasswordPage() {
  const { showToast } = useStore();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      showToast(res.message, "success");
      setSent(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not process request.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-5">
        <h1 className="font-serif text-3xl font-semibold text-[#344B35] text-center">Forgot Password</h1>
        {sent ? (
          <p className="text-sm text-[#66734B] text-center">
            If an account exists for <strong>{email}</strong>, password reset instructions have been issued (requires SMTP configuration in backend).
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              placeholder="Enter your registered email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#344B35] text-white py-3 text-sm font-semibold"
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        )}
        <div className="text-center">
          <Link href="/login" className="text-xs font-semibold text-[#79583D] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
