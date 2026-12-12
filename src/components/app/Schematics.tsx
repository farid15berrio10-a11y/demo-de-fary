/** Línea técnica estilo CAD para equipos (SVG). */
const S = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinejoin: "round" as const,
};

export function TankSchematic({
  className,
  faultActive,
}: {
  className?: string | undefined;
  faultActive?: boolean | undefined;
}) {
  return (
    <svg viewBox="0 0 220 120" className={className}>
      <rect
        x="20"
        y="30"
        width="180"
        height="60"
        rx="30"
        {...S}
        className={faultActive ? "fill-crit/15 text-crit" : undefined}
      />
      <path d="M50 90v18h20V90M150 90v18h20V90M100 30V14h20v16M40 60h-16M196 60h16" {...S} />
      <circle
        cx="110"
        cy="60"
        r="8"
        {...S}
        className={faultActive ? "fill-crit/40 text-crit" : undefined}
      />
    </svg>
  );
}

export function ExchangerSchematic({
  className,
  faultActive,
}: {
  className?: string | undefined;
  faultActive?: boolean | undefined;
}) {
  return (
    <svg viewBox="0 0 140 120" className={className}>
      <rect
        x="25"
        y="20"
        width="14"
        height="86"
        {...S}
        className={faultActive ? "fill-crit/20 text-crit" : undefined}
      />
      <rect
        x="101"
        y="20"
        width="14"
        height="86"
        {...S}
        className={faultActive ? "fill-crit/20 text-crit" : undefined}
      />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1={44 + i * 5} y1="26" x2={44 + i * 5} y2="100" {...S} strokeWidth={1} />
      ))}
      <path d="M30 14h80M30 112h80" {...S} />
      <circle cx="18" cy="38" r="6" {...S} />
      <circle cx="18" cy="86" r="6" {...S} />
    </svg>
  );
}

export function PumpSchematic({
  className,
  motorClass,
  bearingClass,
}: {
  className?: string | undefined;
  motorClass?: string | undefined;
  bearingClass?: string | undefined;
}) {
  return (
    <svg viewBox="0 0 260 120" className={className}>
      {/* Bancada */}
      <path d="M10 100h240v10H10z" {...S} />
      {/* Carcasa voluta + succión/descarga */}
      <circle cx="55" cy="60" r="30" {...S} />
      <path d="M55 30V12h-14M25 60H8" {...S} />
      {/* Alojamiento de sello y rodamiento (eje) */}
      <rect x="88" y="47" width="38" height="26" rx="3" {...S} className={bearingClass} />
      <line x1="85" y1="60" x2="140" y2="60" {...S} />
      {/* Acople */}
      <rect x="128" y="51" width="10" height="18" rx="2" {...S} />
      {/* Motor eléctrico */}
      <rect x="140" y="32" width="90" height="60" rx="8" {...S} className={motorClass} />
      {Array.from({ length: 8 }, (_, i) => (
        <line key={i} x1={150 + i * 10} y1="36" x2={150 + i * 10} y2="88" {...S} strokeWidth={1} />
      ))}
      {/* Caja de terminales */}
      <rect x="170" y="20" width="26" height="12" {...S} />
    </svg>
  );
}

export function MachineIcon({
  type,
  className,
  faultActive,
}: {
  type: string;
  className?: string | undefined;
  faultActive?: boolean | undefined;
}) {
  if (type === "Motor")
    return (
      <svg viewBox="0 0 180 120" className={className}>
        <path d="M22 100h145v8H22z M49 88v12h13V88 M121 88v12h13V88" {...S} />
        <rect x="39" y="31" width="102" height="58" rx="8" {...S} />
        <rect x="70" y="17" width="36" height="14" rx="2" {...S} />
        <path d="M39 40H29v40h10M29 55H7v10h22M141 34h14q8 0 8 8v36q0 8-8 8h-14" {...S} />
        {Array.from({ length: 8 }, (_, i) => (
          <line key={i} x1="49" y1={39 + i * 6} x2="131" y2={39 + i * 6} {...S} />
        ))}
      </svg>
    );
  if (type === "Separador" || type === "Tanque")
    return <TankSchematic className={className} faultActive={faultActive} />;
  if (type === "Intercambiador")
    return <ExchangerSchematic className={className} faultActive={faultActive} />;
  return (
    <PumpSchematic
      className={className}
      bearingClass={faultActive ? "fill-crit/40 text-crit" : undefined}
      motorClass={faultActive ? "fill-crit/15 text-crit" : undefined}
    />
  );
}
