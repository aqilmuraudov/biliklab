/** Tusi astrolab maskotu — mobil tətbiqdəki rəsmi Tusi xarakteri ilə eyni vektor üslubu. */
export function TusiMascot({ size = 84, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Kölgə */}
      <ellipse cx="60" cy="108" rx="28" ry="5" fill="#1C1B19" fillOpacity="0.1" />
      {/* Ayaqlar */}
      <rect x="44" y="92" width="12" height="12" rx="6" fill="#D95D26" />
      <rect x="64" y="92" width="12" height="12" rx="6" fill="#D95D26" />
      {/* Qollar */}
      <path d="M26 68C19 72 16 79 18 85" stroke="#D95D26" strokeWidth="8" strokeLinecap="round" />
      <path d="M94 60C102 54 106 46 104 40" stroke="#D95D26" strokeWidth="8" strokeLinecap="round" />
      {/* Üst halqa */}
      <circle cx="60" cy="20" r="8" stroke="#D95D26" strokeWidth="5.5" />
      {/* Əsas gövdə */}
      <circle cx="60" cy="64" r="36" fill="#F2743A" />
      <circle cx="60" cy="64" r="30" stroke="#FFC531" strokeWidth="2.5" strokeOpacity="0.9" />
      {/* Astrolab nöqtələri */}
      <circle cx="60" cy="34" r="2.5" fill="#FFC531" />
      <circle cx="90" cy="64" r="2.5" fill="#FFC531" />
      <circle cx="60" cy="94" r="2.5" fill="#FFC531" />
      <circle cx="30" cy="64" r="2.5" fill="#FFC531" />
      {/* Orbit halqası */}
      <ellipse
        cx="60"
        cy="70"
        rx="46"
        ry="14"
        transform="rotate(-14 60 70)"
        stroke="#FFC531"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="120 75"
      />
      {/* Ulduz */}
      <path
        d="M21 82L23.2 86.4L28 87.1L24.5 90.5L25.3 95.3L21 93L16.7 95.3L17.5 90.5L14 87.1L18.8 86.4L21 82Z"
        fill="#FFC531"
        stroke="#D95D26"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Gözlər */}
      <ellipse cx="48" cy="60" rx="4.2" ry="5.2" fill="#1C1B19" />
      <ellipse cx="72" cy="60" rx="4.2" ry="5.2" fill="#1C1B19" />
      <circle cx="46.6" cy="58" r="1.6" fill="#FFFFFF" />
      <circle cx="70.6" cy="58" r="1.6" fill="#FFFFFF" />
      {/* Yanaqlar */}
      <ellipse cx="39" cy="69" rx="5.5" ry="3" fill="#FF9E75" fillOpacity="0.65" />
      <ellipse cx="81" cy="69" rx="5.5" ry="3" fill="#FF9E75" fillOpacity="0.65" />
      {/* Təbəssüm */}
      <path
        d="M50 71C53 76 67 76 70 71"
        stroke="#1C1B19"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default TusiMascot;
