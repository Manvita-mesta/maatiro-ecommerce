"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useStore } from "@/context/StoreContext";
import { AuthResponse } from "@/types";

export default function LoginPage() {
  const router = useRouter();
  const { setAuthSession, showToast } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      await setAuthSession(res.token, res.user);
      showToast(`Welcome back, ${res.user.fullName}!`, "success");
      if (res.user.roles.includes("Admin")) {
        router.push("/admin");
      } else {
        router.push("/account");
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Invalid login credentials.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-20">
      <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-6">
        <div className="text-center">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B28A42] font-semibold">Welcome Back</p>
          <h1 className="font-serif text-3xl font-semibold text-[#344B35] mt-1">Sign In to MAATIRO</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <label className="block text-xs font-semibold text-[#344B35] mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
          </div>

          <div className="flex justify-end">
            <Link href="/forgot-password" className="text-xs text-[#79583D] hover:underline">
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#344B35] hover:bg-[#66734B] text-white py-3.5 text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="text-center text-sm text-[#66734B]">
          New to MAATIRO?{" "}
          <Link href="/register" className="font-semibold text-[#344B35] hover:text-[#B28A42]">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
