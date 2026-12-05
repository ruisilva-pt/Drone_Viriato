import React from 'react';

interface LogoViriatoProps {
  compacto?: boolean;
  tamanho?: number;
}

// Símbolo vetorial oficial da Escola Secundária Viriato
export function LogoViriato({ compacto = false, tamanho = 44 }: LogoViriatoProps) {
  const dim = compacto ? 28 : tamanho;
  return (
    <div
      className={`inline-flex items-center ${compacto ? 'gap-2' : 'gap-3'} shrink-0`}
      aria-label="Escola Secundária Viriato"
    >
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 120 120"
        role="img"
        aria-hidden="true"
      >
        {/* Perna direita laranja / amarelo */}
        <path
          d="M28 106 L86 24 C92 16 104 22 99 32 L50 110 C43 119 23 114 28 106 Z"
          fill="#F57B20"
        />
        {/* Braço superior amarelo */}
        <path
          d="M28 14 L92 14 C102 14 104 30 92 32 L34 36 C20 37 16 14 28 14 Z"
          fill="#FECA1D"
        />
        {/* Perna esquerda verde-azulado */}
        <path
          d="M18 28 C18 14 40 12 42 26 L48 98 C49 114 20 116 16 100 Z"
          fill="#008C99"
          opacity="0.93"
        />
        {/* Sobreposição menta no topo esquerdo */}
        <ellipse cx="30" cy="26" rx="13" ry="12" fill="#79C4A3" opacity="0.88" />
        {/* Sombra de interseção inferior */}
        <path d="M18 82 L45 48 L47 98 C44 114 20 112 17 98 Z" fill="#006670" opacity="0.7" />
      </svg>

      {!compacto && (
        <div className="leading-[1.05] text-left">
          <div className="text-[0.72rem] font-semibold text-[#79c4a3] tracking-[0.03em]">
            escola secundária
          </div>
          <div className="text-[1.35rem] font-extrabold text-[#00a3ad] tracking-[0.04em]">
            VIRIATO
          </div>
        </div>
      )}
    </div>
  );
}
