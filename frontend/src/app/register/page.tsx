"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { AuthResponse } from "@/types";

export default function RegisterPage() {
  const router = useRouter();
  const { setAuthSession, showToast } = useStore();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      showToast("Passwords do not match.", "error");
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ fullName, email, phoneNumber, password, confirmPassword }),
      });
      await setAuthSession(res.token, res.user);
      showToast("Account created! Welcome to MAATIRO.", "success");
      router.push("/account");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Registration failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-20">
      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">Join MAATIRO</p>
          <h1 className="font-serif text-3xl font-semibold text-[#344B35] mt-1">Create Your Account</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#344B35] mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344B35] mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344B35] mb-1.5">Phone Number</label>
            <input
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344B35] mb-1.5">Password (min 8 chars, upper &amp; digit)</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#344B35] mb-1.5">Confirm Password</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#344B35] hover:bg-[#66734B] text-white py-3.5 text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p className="text-center text-sm text-[#66734B]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#344B35] hover:text-[#B28A42]">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
