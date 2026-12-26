import React from "react";

export const SCHOOL_NAME = "Chetwode Crest Academy";
export const SCHOOL_MOTTO = "Vidya · Anushasan · Seva";
export const CREST_LOGO_SRC = "/logo-crest.png";
export const HORIZONTAL_LOGO_SRC = "/logo-horizontal.png";

export default function SchoolLogo({
  size = 42,
  variant = "crest",
  className = "",
  alt = "Chetwode Crest Academy Official Emblem",
  style = {},
}) {
  const src = variant === "horizontal" ? HORIZONTAL_LOGO_SRC : CREST_LOGO_SRC;
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`brand-logo-img ${variant === "crest" ? "brand-logo-crest" : "brand-logo-horizontal"} ${className}`.trim()}
      draggable="false"
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "block",
        flexShrink: 0,
        borderRadius: variant === "crest" ? "50%" : 8,
        ...style,
      }}
    />
  );
}
