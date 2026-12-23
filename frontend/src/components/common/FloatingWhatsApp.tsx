"use client";

import React, { useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export function FloatingWhatsApp() {
  const { storeSettings, showToast } = useStore();
  const [open, setOpen] = useState(false);

  const quickQueries = [
    "Hi MAATIRO team, I would like to enquire about your handmade herbal soaps.",
    "Hi MAATIRO team, I would like to know packaging and quantity options.",
    "Hi MAATIRO team, I need assistance with an existing order.",
  ];

  const handleOpenWhatsApp = (message: string) => {
    const url = buildWhatsAppUrl(storeSettings.whatsAppNumber, message);
    if (!url) {
      showToast(
        "WhatsApp Business number is not yet configured in Store Settings. Admin can set it under Admin → Settings.",
        "info"
      );
      setOpen(false);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <div className="fixed bottom-20 sm:bottom-5 right-3 sm:right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[calc(100vw-1.5rem)] max-w-80 rounded-2xl bg-white border border-[#A8B49A]/40 shadow-2xl overflow-hidden">
          <div className="bg-[#344B35] text-[#F8F4E9] px-4 py-3.5 flex items-center justify-between">
            <div>
              <p className="font-serif text-base font-semibold tracking-wide">MAATIRO Support</p>
              <p className="text-[11px] text-[#A8B49A]">WhatsApp Business Assistance</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1 rounded-full hover:bg-white/10 transition-colors"
              aria-label="Close WhatsApp menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 bg-[#F8F4E9] space-y-2.5">
            <p className="text-xs text-[#66734B] font-medium">
              Select a topic to start a WhatsApp chat with us:
            </p>
            {quickQueries.map((q, i) => (
              <button
                key={i}
                onClick={() => handleOpenWhatsApp(q)}
                className="w-full text-left text-xs bg-white hover:bg-[#F3EBDD] text-[#344B35] border border-[#A8B49A]/30 rounded-xl p-3 transition-colors"
              >
                {q}
              </button>
            ))}
            {!storeSettings.whatsAppNumber && (
              <p className="text-[11px] text-[#79583D] bg-[#F3EBDD] rounded-lg p-2.5 border border-[#B28A42]/30">
                WhatsApp Business number awaits configuration by the store administrator.
              </p>
            )}
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((prev) => !prev)}
        className="group flex items-center gap-2.5 rounded-full bg-[#344B35] hover:bg-[#273a28] text-[#F8F4E9] px-4 py-3.5 shadow-xl border border-[#B28A42]/40 transition-all hover:scale-105"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="w-5 h-5 text-[#B28A42]" />
        <span className="text-xs font-medium tracking-wide hidden sm:inline">Ask on WhatsApp</span>
      </button>
    </div>
  );
}
