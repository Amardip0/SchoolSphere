import React from "react";

export default function OfficialSignAndStamp({
  show = true,
  principalName = "Dr. Meera Patel",
  designation = "Principal, Sunrise Academy",
  signatureUrl = "",
  stampUrl = "",
}) {
  if (!show) return null;

  return (
    <div className="official-sign-stamp">
      <div className="oss-stamp">
        {stampUrl ? (
          <img src={stampUrl} alt="Official School Stamp" style={{ width: 88, height: 88, objectFit: "contain" }} />
        ) : (
          <svg viewBox="0 0 120 120" width="88" height="88" aria-label="Sunrise Academy Official Stamp">
            <circle cx="60" cy="60" r="54" fill="none" stroke="#312e81" strokeWidth="2.5" strokeDasharray="3 2" opacity="0.82" />
            <circle cx="60" cy="60" r="46" fill="none" stroke="#312e81" strokeWidth="1.5" opacity="0.82" />
            <text x="60" y="34" textAnchor="middle" fill="#312e81" fontSize="8.5" fontWeight="800" letterSpacing="1.2">SUNRISE</text>
            <text x="60" y="45" textAnchor="middle" fill="#312e81" fontSize="8.5" fontWeight="800" letterSpacing="1.2">ACADEMY</text>
            <line x1="28" y1="54" x2="92" y2="54" stroke="#312e81" strokeWidth="1" opacity="0.6" />
            <text x="60" y="65" textAnchor="middle" fill="#312e81" fontSize="7.2" fontWeight="700" letterSpacing="0.8">OFFICIAL SEAL</text>
            <line x1="28" y1="72" x2="92" y2="72" stroke="#312e81" strokeWidth="1" opacity="0.6" />
            <text x="60" y="85" textAnchor="middle" fill="#312e81" fontSize="6.8" fontWeight="700">EST. 2001 · DDN</text>
          </svg>
        )}
      </div>

      <div className="oss-sign">
        <div className="oss-sign-ink">
          {signatureUrl ? (
            <img src={signatureUrl} alt="Principal Signature" style={{ maxHeight: 44, objectFit: "contain" }} />
          ) : (
            <svg viewBox="0 0 210 58" width="165" height="44" aria-label="Principal Digital Signature">
              <path
                d="M12 42 C24 10, 42 8, 38 40 C36 52, 54 14, 68 38 C76 28, 92 24, 96 36 C102 22, 118 22, 122 36 C130 28, 146 10, 152 36 C160 22, 178 24, 198 30"
                fill="none"
                stroke="#1e3a8a"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M16 49 C64 44, 122 43, 184 46"
                fill="none"
                stroke="#1e3a8a"
                strokeWidth="1.2"
                opacity="0.7"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>
        <strong>{principalName}</strong>
        <span>{designation}</span>
      </div>
    </div>
  );
}
