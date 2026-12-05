import React from 'react';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
  PlaneTakeoff,
  PlaneLanding,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

export type AcaoManual =
  | 'frente'
  | 'tras'
  | 'esquerda'
  | 'direita'
  | 'subir'
  | 'descer'
  | 'rodar_esq'
  | 'rodar_dir';

interface ControlosManuaisProps {
  emVoo: boolean;
  velocidadeAlvo: number;
  inclinacaoCamara: number;
  desativado?: boolean;
  aoDefinirAcao: (acao: AcaoManual, ativo: boolean) => void;
  aoAlternarVoo: () => void;
  aoAlterarVelocidade: (v: number) => void;
  aoAlterarInclinacao: (graus: number) => void;
}

export function ControlosManuais({
  emVoo,
  velocidadeAlvo,
  inclinacaoCamara,
  desativado = false,
  aoDefinirAcao,
  aoAlternarVoo,
  aoAlterarVelocidade,
  aoAlterarInclinacao,
}: ControlosManuaisProps) {
  const criarBotaoHold = (
    acao: AcaoManual,
    label: string,
    icone: React.ReactNode,
    teclaHint: string
  ) => (
    <button
      type="button"
      disabled={desativado}
      aria-label={label}
      title={`${label} (${teclaHint})`}
      onPointerDown={() => aoDefinirAcao(acao, true)}
      onPointerUp={() => aoDefinirAcao(acao, false)}
      onPointerLeave={() => aoDefinirAcao(acao, false)}
      onPointerCancel={() => aoDefinirAcao(acao, false)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') aoDefinirAcao(acao, true);
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') aoDefinirAcao(acao, false);
      }}
      className="h-10 min-w-[44px] px-2 rounded-lg border border-[#273844] bg-[#1a262e] hover:border-[#00a3ad]/70 active:bg-[#007680] text-[#eef5f7] flex flex-col items-center justify-center gap-0.5 cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      {icone}
      <span className="text-[0.65rem] text-[#9cb3be] leading-none">{teclaHint}</span>
    </button>
  );

  return (
    <div className="bg-[#131c22] border border-[#273844] rounded-xl p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <strong className="text-[0.9rem] text-[#eef5f7] block">
            Comando Manual (Voo Livre)
          </strong>
          <span className="text-[0.76rem] text-[#9cb3be]">
            Mantém premido ou usa W/A/S/D, Q/E, Espaço e Shift
          </span>
        </div>

        <button
          type="button"
          disabled={desativado}
          onClick={aoAlternarVoo}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.82rem] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors border-0 ${
            emVoo
              ? 'bg-[#273844] hover:bg-[#344957] text-[#feca1d]'
              : 'bg-[#007680] hover:bg-[#00a3ad] text-white'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {emVoo ? (
            <>
              <PlaneLanding size={15} /> Aterrar (V)
            </>
          ) : (
            <>
              <PlaneTakeoff size={15} /> Descolar (V)
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
        {/* Pad de translação horizontal */}
        <div className="bg-[#0f171d] border border-[#273844] rounded-lg p-2.5">
          <div className="text-[0.72rem] text-[#9cb3be] text-center mb-1.5">Deslocamento</div>
          <div className="grid grid-cols-3 gap-1.5 max-w-[168px] mx-auto">
            <div />
            {criarBotaoHold('frente', 'Avançar', <ArrowUp size={16} />, 'W')}
            <div />
            {criarBotaoHold('esquerda', 'Esquerda', <ArrowLeft size={16} />, 'A')}
            {criarBotaoHold('tras', 'Recuar', <ArrowDown size={16} />, 'S')}
            {criarBotaoHold('direita', 'Direita', <ArrowRight size={16} />, 'D')}
          </div>
        </div>

        {/* Pad de altitude e rotação */}
        <div className="bg-[#0f171d] border border-[#273844] rounded-lg p-2.5">
          <div className="text-[0.72rem] text-[#9cb3be] text-center mb-1.5">
            Altitude e Rotação
          </div>
          <div className="grid grid-cols-3 gap-1.5 max-w-[168px] mx-auto">
            <div />
            {criarBotaoHold('subir', 'Subir', <ChevronUp size={16} />, 'Espaço')}
            <div />
            {criarBotaoHold('rodar_esq', 'Rodar esquerda', <RotateCcw size={15} />, 'Q')}
            {criarBotaoHold('descer', 'Descer', <ChevronDown size={16} />, 'Shift')}
            {criarBotaoHold('rodar_dir', 'Rodar direita', <RotateCw size={15} />, 'E')}
          </div>
        </div>
      </div>

      {/* Sliders de velocidade e inclinação da câmara */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-2.5 border-t border-[#273844]">
        <label className="flex flex-col gap-1 text-[0.78rem] text-[#9cb3be]">
          <div className="flex justify-between">
            <span>Velocidade manual</span>
            <strong className="text-[#eef5f7] tabular-nums">{velocidadeAlvo.toFixed(1)} m/s</strong>
          </div>
          <input
            type="range"
            min={1}
            max={12}
            step={0.5}
            value={velocidadeAlvo}
            disabled={desativado}
            onChange={(e) => aoAlterarVelocidade(Number(e.target.value))}
            className="accent-[#f57b20] cursor-pointer"
          />
        </label>

        <label className="flex flex-col gap-1 text-[0.78rem] text-[#9cb3be]">
          <div className="flex justify-between">
            <span>Inclinação da câmara</span>
            <strong className="text-[#eef5f7] tabular-nums">{inclinacaoCamara}°</strong>
          </div>
          <input
            type="range"
            min={-90}
            max={0}
            step={5}
            value={inclinacaoCamara}
            disabled={desativado}
            onChange={(e) => aoAlterarInclinacao(Number(e.target.value))}
            className="accent-[#00a3ad] cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
