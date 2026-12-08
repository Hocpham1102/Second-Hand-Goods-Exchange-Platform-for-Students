import React, { useId } from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  showSubtitle?: boolean;
  badge?: React.ReactNode;
  className?: string;
}

const SIZE_MAP = {
  sm: 32,
  md: 40,
  lg: 52,
} as const;

export function BrandLogo({
  size = "md",
  showText = true,
  showSubtitle = false,
  badge,
  className = "",
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const dim = SIZE_MAP[size];

  return (
    <span className={`flex items-center gap-2 sm:gap-2.5 min-w-0 ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient
            id={`ce-bg-${uid}`}
            x1="4"
            y1="4"
            x2="44"
            y2="44"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient
            id={`ce-ac-${uid}`}
            x1="28"
            y1="12"
            x2="40"
            y2="24"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#ce-bg-${uid})`} />
        <rect
          x="2.75"
          y="2.75"
          width="42.5"
          height="42.5"
          rx="12.25"
          stroke="#FFFFFF"
          strokeOpacity="0.18"
          strokeWidth="1.5"
        />
        <path
          d="M13 20.5L24 13.5L35 20.5"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 24.5C17.8 21.8 20.6 20 23.8 20H29.5"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M27 17.3L30 20L27 22.7"
          stroke={`url(#ce-ac-${uid})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M31.5 27.5C30.2 30.2 27.4 32 24.2 32H18.5"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M21 29.3L18 32L21 34.7"
          stroke={`url(#ce-ac-${uid})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="34.5" cy="13.5" r="3" fill="#34D399" />
      </svg>

      {showText && (
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex items-center gap-1.5 min-w-0">
            <span className="truncate font-bold text-sm sm:text-lg tracking-tight text-slate-900">
              CampusExchange
            </span>
            {badge}
          </span>
          {showSubtitle && (
            <span className="hidden sm:block text-[11px] font-medium text-slate-500">
              Sàn Giao Dịch Đồ Cũ Sinh Viên
            </span>
          )}
        </span>
      )}
    </span>
  );
}
