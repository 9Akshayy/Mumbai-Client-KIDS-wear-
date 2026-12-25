import React from "react";

interface BrandLogoProps {
  brandName?: string;
  tagline?: string | null;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({
  brandName = "AVIXO",
  tagline = "Little Style. Big Smiles.",
  logoUrl,
  size = "md",
  showTagline = true,
  className = "",
}: BrandLogoProps) {
  const isCustomUploadedLogo =
    Boolean(logoUrl) &&
    logoUrl !== "/images/avixo-logo.png" &&
    logoUrl !== "/images/avixo-wordmark.png";

  const wordmarkSrc = isCustomUploadedLogo
    ? (logoUrl as string)
    : "/images/avixo-wordmark.png";

  const displayTagline = (tagline || "Little Style. Big Smiles.").trim();

  const imgHeightClass =
    size === "sm"
      ? "h-6 sm:h-7"
      : size === "lg"
      ? "h-10 sm:h-12"
      : "h-7 sm:h-9";

  const taglineTextClass =
    size === "sm"
      ? "text-[7.5px] tracking-[0.16em]"
      : size === "lg"
      ? "text-[10px] sm:text-[11px] tracking-[0.2em]"
      : "text-[8.5px] sm:text-[9.5px] tracking-[0.18em]";

  const lineWidthClass =
    size === "sm" ? "w-2.5" : size === "lg" ? "w-5 sm:w-6" : "w-3 sm:w-4";

  return (
    <span
      className={`inline-flex flex-col items-center justify-center select-none ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={wordmarkSrc}
        alt={brandName}
        className={`${imgHeightClass} w-auto object-contain antialiased`}
      />
      {showTagline && displayTagline && (
        <span className="mt-1 inline-flex items-center gap-1.5 sm:gap-2 max-w-full">
          <span
            aria-hidden="true"
            className={`${lineWidthClass} h-[1px] bg-[#C09A56] shrink-0`}
          />
          <span
            className={`${taglineTextClass} uppercase font-sans font-semibold text-[#0D1F33] leading-none whitespace-nowrap antialiased`}
          >
            {displayTagline}
          </span>
          <span
            aria-hidden="true"
            className={`${lineWidthClass} h-[1px] bg-[#C09A56] shrink-0`}
          />
        </span>
      )}
    </span>
  );
}
