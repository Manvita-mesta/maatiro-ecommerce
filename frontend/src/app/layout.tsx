import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/navigation/Navbar";
import { SearchModal } from "@/components/navigation/SearchModal";
import { Footer } from "@/components/footer/Footer";
import { FloatingWhatsApp } from "@/components/common/FloatingWhatsApp";
import { ToastContainer } from "@/components/common/ToastContainer";

export const metadata: Metadata = {
  title: {
    default: "MAATIRO – Pure by Nature | Herbal Soaps & Natural Products",
    template: "%s | MAATIRO – Pure by Nature",
  },
  description:
    "Discover the beauty of nature through thoughtfully crafted herbal soaps, wild honey, Chetri Rose Gulkand, Rose Sharbat, and Jamun Ark by MAATIRO.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#F8F4E9] text-[#344B35] overflow-x-hidden">
        <StoreProvider>
          <Navbar />
          <SearchModal />
          <ToastContainer />
          <main className="flex-1 pb-16 sm:pb-0">{children}</main>
          <Footer />
          <FloatingWhatsApp />
        </StoreProvider>
      </body>
    </html>
  );
}
