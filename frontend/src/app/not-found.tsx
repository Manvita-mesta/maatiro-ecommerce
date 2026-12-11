import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="text-xs uppercase tracking-[0.22em] text-[#B28A42] font-semibold">404</p>
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#344B35]">Page Not Found</h1>
      <p className="text-sm text-[#66734B]">
        The page you are looking for may have moved or is no longer available.
      </p>
      <Link
        href="/"
        className="inline-block rounded-full bg-[#344B35] hover:bg-[#66734B] text-white px-7 py-3 text-sm font-semibold transition-colors"
      >
        Back to Home
      </Link>
    </div>
  );
}
