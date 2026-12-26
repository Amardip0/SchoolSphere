import React from "react";

export default function OfficialSignAndStamp({
  show = true,
  principalName = "Dr. Meera Patel",
  designation = "Principal, Chetwode Crest Academy",
  signatureUrl = "",
  stampUrl = "",
}) {
  if (!show) return null;

  return (
    <div className="official-sign-stamp">
      <div className="oss-stamp">
        <img
          src={stampUrl || "/logo-crest.png"}
          alt="Chetwode Crest Academy Official Seal"
          style={{
            width: 86,
            height: 86,
            objectFit: "contain",
            borderRadius: "50%",
            opacity: stampUrl ? 1 : 0.9,
          }}
        />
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
