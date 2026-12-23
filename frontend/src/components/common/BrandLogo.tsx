import React from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-2.5 select-none">
      {/* Authentic MAATIRO double-leaf emblem */}
      <svg
        className={compact ? "w-7 h-7 sm:w-8 sm:h-8 shrink-0" : "w-7 h-7 sm:w-[38px] sm:h-[38px] shrink-0"}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M32 54C19 49 11 37 11 22C11 16 14 11 18 9C22 14 26 23 32 34C38 23 42 14 46 9C50 11 53 16 53 22C53 37 45 49 32 54Z"
          stroke="#B28A42"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M21 15C26 21 30 30 32 42C34 30 38 21 43 15"
          stroke="#B28A42"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M32 10C35 14 35 18 32 22C29 18 29 14 32 10Z"
          fill="#B28A42"
        />
      </svg>
      <div className="flex flex-col leading-none">
        <span className="font-serif text-base sm:text-2xl font-semibold tracking-[0.12em] sm:tracking-[0.18em] text-[#344B35]">
          MAATIRO
        </span>
        <span className="text-[8px] sm:text-[10px] tracking-[0.2em] sm:tracking-[0.28em] text-[#B28A42] font-medium mt-0.5">
          PURE BY NATURE
        </span>
      </div>
    </div>
  );
}
