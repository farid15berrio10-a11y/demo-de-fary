/** Línea técnica estilo CAD para equipos (SVG). */
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinejoin: "round" as const };

export function TankSchematic({ className }: { className?: string | undefined }) {
  return (
    <svg viewBox="0 0 220 120" className={className}>
      <rect x="20" y="30" width="180" height="60" rx="30" {...S} />
      <path d="M50 90v18h20V90M150 90v18h20V90M100 30V14h20v16M40 60h-16M196 60h16" {...S} />
      <circle cx="110" cy="60" r="8" {...S} />
    </svg>
  );
}
export function ExchangerSchematic({ className }: { className?: string | undefined }) {
  return (
    <svg viewBox="0 0 140 120" className={className}>
      <rect x="25" y="20" width="14" height="86" {...S} /><rect x="101" y="20" width="14" height="86" {...S} />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1={44 + i * 5} y1="26" x2={44 + i * 5} y2="100" {...S} strokeWidth={1} />)}
      <path d="M30 14h80M30 112h80" {...S} />
      <circle cx="18" cy="38" r="6" {...S} /><circle cx="18" cy="86" r="6" {...S} />
    </svg>
  );
}
export function PumpSchematic({ className, motorClass }: { className?: string | undefined; motorClass?: string | undefined }) {
  return (
    <svg viewBox="0 0 260 120" className={className}>
      <path d="M10 100h240v10H10z" {...S} />
      <circle cx="55" cy="60" r="30" {...S} /><path d="M55 30V12h-14M25 60H8" {...S} />
      <rect x="90" y="48" width="40" height="24" {...S} />
      <rect x="140" y="32" width="90" height="60" rx="8" {...S} className={motorClass} />
      {Array.from({ length: 8 }, (_, i) => <line key={i} x1={150 + i * 10} y1="36" x2={150 + i * 10} y2="88" {...S} strokeWidth={1} />)}
      <rect x="170" y="20" width="26" height="12" {...S} />
    </svg>
  );
}
export function MachineIcon({ type, className }: { type: string; className?: string | undefined }) {
  if (type === "Separador" || type === "Tanque") return <TankSchematic className={className} />;
  if (type === "Intercambiador") return <ExchangerSchematic className={className} />;
  return <PumpSchematic className={className} />;
}
