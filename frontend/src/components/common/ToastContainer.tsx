"use client";

import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-20 inset-x-3 sm:inset-x-auto sm:right-4 z-50 flex flex-col gap-2.5 sm:max-w-sm sm:w-full pointer-events-none">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg border backdrop-blur-sm transition-all ${
            toast.type === "success"
              ? "bg-[#344B35] text-[#F8F4E9] border-[#66734B]"
              : toast.type === "error"
              ? "bg-[#79583D] text-white border-[#B28A42]"
              : "bg-white text-[#344B35] border-[#A8B49A]/50"
          }`}
        >
          {toast.type === "success" && <CheckCircle2 className="w-5 h-5 shrink-0 text-[#B28A42] mt-0.5" />}
          {toast.type === "error" && <AlertCircle className="w-5 h-5 shrink-0 text-amber-200 mt-0.5" />}
          {toast.type === "info" && <Info className="w-5 h-5 shrink-0 text-[#66734B] mt-0.5" />}
          <p className="text-sm font-medium flex-1">{toast.message}</p>
          <button
            onClick={() => dismissToast(toast.id)}
            className="opacity-70 hover:opacity-100 transition-opacity"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
