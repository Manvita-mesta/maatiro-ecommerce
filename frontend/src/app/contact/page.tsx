"use client";

import React, { useState } from "react";
import { MapPin, Instagram, MessageCircle, Phone, Mail, Clock, Send } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { apiFetch } from "@/lib/api";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export default function ContactPage() {
  const { storeSettings, showToast } = useStore();
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const waUrl = buildWhatsAppUrl(
    storeSettings.whatsAppNumber,
    "Namaste MAATIRO team, I would like to connect with you."
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>("/api/store/contact", {
        method: "POST",
        body: JSON.stringify(form),
      });
      showToast(res.message, "success");
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not send message.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">Get In Touch</p>
        <h1 className="font-serif text-4xl font-semibold text-[#344B35]">Contact MAATIRO</h1>
        <p className="text-sm text-[#66734B]">
          Have questions about our herbal soaps, packaging options, or bulk enquiries? We would love to hear from you.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contact Details & Map */}
        <div className="lg:col-span-5 min-w-0 space-y-6">
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-5">
            <h2 className="font-serif text-2xl font-semibold text-[#344B35]">Business Information</h2>

            <div className="space-y-4 text-sm text-[#66734B]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#B28A42] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#344B35]">MAATIRO</p>
                  <p>{storeSettings.businessAddress}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#B28A42] shrink-0" />
                <span>{storeSettings.businessHours || "Open 24 hours"}</span>
              </div>

              <div className="flex items-center gap-3">
                <Instagram className="w-5 h-5 text-[#B28A42] shrink-0" />
                <a
                  href={storeSettings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#344B35] font-medium hover:text-[#B28A42]"
                >
                  {storeSettings.instagramHandle || "@maatiro.official"}
                </a>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-[#B28A42] shrink-0" />
                <span>
                  {storeSettings.contactPhone || "Phone number configurable in Admin Settings"}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-[#B28A42] shrink-0" />
                <span>
                  {storeSettings.contactEmail || "Email address configurable in Admin Settings"}
                </span>
              </div>
            </div>

            {waUrl ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white py-3 text-sm font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#B28A42]" />
                Chat on WhatsApp Business
              </a>
            ) : (
              <p className="text-xs text-[#79583D] bg-[#F3EBDD] rounded-xl p-3">
                WhatsApp Business number awaits configuration by the store administrator.
              </p>
            )}
          </div>

          <div className="rounded-3xl overflow-hidden border border-[#A8B49A]/35 h-64 bg-[#F3EBDD]">
            <iframe
              title="MAATIRO Location Map"
              src={
                storeSettings.googleMapsEmbedUrl ||
                "https://maps.google.com/maps?q=Nai%20Abadi,%20Rakesh%20Jain%20Colony,%20Kankroli,%20Rajsamand,%20Rajasthan%20313324&t=&z=15&ie=UTF8&iwloc=&output=embed"
              }
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 min-w-0">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-5 sm:p-8 border border-[#A8B49A]/35 botanical-shadow space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#344B35]">Send Us a Message</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                placeholder="Your Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="email"
                required
                placeholder="Email Address *"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="tel"
                placeholder="Phone Number (optional)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
              <input
                type="text"
                required
                placeholder="Subject *"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
              />
            </div>
            <textarea
              required
              rows={5}
              placeholder="Write your message *"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full rounded-xl border border-[#A8B49A]/50 bg-[#F8F4E9] px-4 py-3 text-sm outline-none focus:border-[#344B35]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-8 py-3.5 text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Sending..." : "Send Message"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
