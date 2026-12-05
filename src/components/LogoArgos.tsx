import React from 'react';

interface LogoArgosProps {
  tamanho?: number;
  ativo?: boolean;
  aPensar?: boolean;
}

export function LogoArgos({ tamanho = 34, ativo = false, aPensar = false }: LogoArgosProps) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${aPensar ? 'animate-pulse' : 'argos-logo-flutuar'}`}
    >
      {/* Halo de telemetria */}
      <circle
        cx="32"
        cy="32"
        r="29"
        stroke={ativo || aPensar ? '#FECA1D' : '#00A3AD'}
        strokeWidth="2"
        strokeDasharray="6 4"
        className="argos-anel-girar origin-center"
        opacity="0.75"
      />
      {/* Escudo / Corpo do Argos */}
      <circle cx="32" cy="32" r="24" fill="#13222A" stroke="#00A3AD" strokeWidth="2.5" />
      {/* Antenas / Asas estilizadas */}
      <path d="M13 24 L21 17 L24 23 Z" fill="#F57B20" />
      <path d="M51 24 L43 17 L40 23 Z" fill="#F57B20" />
      {/* Visor de coruja-drone */}
      <rect x="17" y="23" width="30" height="16" rx="8" fill="#0B1318" stroke="#79C4A3" strokeWidth="1.6" />
      {/* Olhos luminosos animados */}
      <circle
        cx="25.5"
        cy="31"
        r="4.2"
        fill={aPensar ? '#F57B20' : '#00A3AD'}
        className="argos-olho"
      />
      <circle
        cx="38.5"
        cy="31"
        r="4.2"
        fill={aPensar ? '#F57B20' : '#00A3AD'}
        className="argos-olho"
      />
      <circle cx="25.5" cy="31" r="1.7" fill="#FECA1D" />
      <circle cx="38.5" cy="31" r="1.7" fill="#FECA1D" />
      {/* Bico / Indicador de voz */}
      <path
        d="M29 41 L32 45 L35 41"
        stroke="#FECA1D"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
