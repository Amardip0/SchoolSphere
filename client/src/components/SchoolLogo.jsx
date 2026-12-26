import React from "react";

export default function SchoolLogo({ size = 39, className = "" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label="Sunrise Academy Dehradun Official Emblem"
      className={`school-logo-svg ${className}`.trim()}
      style={{ flexShrink: 0, display: "block" }}
    >
      <defs>
        <linearGradient id="sa-shield-bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="60%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="sa-gold" x1="16" y1="8" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="sa-sun" x1="22" y1="20" x2="42" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Classic academic shield */}
      <path
        d="M32 4L54 12.5V30.5C54 44.5 44.2 54.4 32 60C19.8 54.4 10 44.5 10 30.5V12.5L32 4Z"
        fill="url(#sa-shield-bg)"
        stroke="url(#sa-gold)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Inner crest border */}
      <path
        d="M32 8.5L49.5 15.3V30C49.5 41.3 41.7 49.5 32 54.5C22.3 49.5 14.5 41.3 14.5 30V15.3L32 8.5Z"
        stroke="#FFFFFF"
        strokeOpacity="0.18"
        strokeWidth="1"
      />
      {/* Rising sun */}
      <path d="M22 33A10 10 0 0 1 42 33Z" fill="url(#sa-sun)" />
      {/* Sun rays */}
      <path d="M32 16V20M22.5 20L25.2 22.7M41.5 20L38.8 22.7M17.5 28H21M43 28H46.5" stroke="#FCD34D" strokeWidth="1.8" strokeLinecap="round" />
      {/* Himalayan mountain ridge silhouette (Dehradun vibe) */}
      <path d="M16 36L24.5 27.5L31.5 34L38.5 26.5L48 36Z" fill="#0F172A" fillOpacity="0.9" />
      {/* Open book emblem */}
      <path d="M18 40C22.5 38.5 27.5 39 32 41.8C36.5 39 41.5 38.5 46 40V46.5C41.5 45 36.5 45.5 32 48.2C27.5 45.5 22.5 45 18 46.5V40Z" fill="#FFFFFF" fillOpacity="0.95" />
      <path d="M32 41.8V48.2" stroke="#312E81" strokeWidth="1.4" />
      {/* Subtle crest star */}
      <circle cx="32" cy="12.5" r="1.6" fill="#FDE68A" />
    </svg>
  );
}
