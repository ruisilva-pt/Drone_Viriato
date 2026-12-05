import React, { useEffect } from 'react';
import { AlertOctagon, BellRing, Flame, ShieldAlert, Volume2, X } from 'lucide-react';
import { EventoAlerta } from '../api';
import { gestorAudio } from '../audio';
import { LogoArgos } from './LogoArgos';

interface JanelaAlertaProps {
  alerta: EventoAlerta | null;
  aoFechar: () => void;
}

const ROTULOS_ALERTA: Record<string, string> = {
  incendio: 'Incêndio',
  foco_calor: 'Foco de Calor',
  pessoa: 'Pessoa Perdida / Resgate',
  veiculo: 'Veículo Detetado',
  animal: 'Animal na Área',
  obstaculo: 'Obstáculo / Perigo',
  falso_alarme: 'Falso Alarme',
  perigo: 'Perigo Geral',
};

function obterRotuloTipo(tipo: string): string {
  const chave = tipo.toLowerCase().trim();
  return ROTULOS_ALERTA[chave] || tipo.replace(/_/g, ' ');
}

function anunciarAlertaPorVoz(alerta: EventoAlerta) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const rotulo = obterRotuloTipo(alerta.tipo);
  const texto = alerta.falsoAlarme
    ? `Árgos informa: Aviso grave! Falso alarme detetado. ${alerta.mensagem}`
    : `Árgos informa: Alerta de ${rotulo}. ${alerta.mensagem}`;

  const fala = new SpeechSynthesisUtterance(texto.replace(/\bArgos\b/gi, 'Árgos'));
  fala.lang = 'pt-PT';
  const vozes = window.speechSynthesis.getVoices();
  const vozPtPt =
    vozes.find((v) => v.lang.toLowerCase() === 'pt-pt') ||
    vozes.find((v) => v.lang.toLowerCase().startsWith('pt-pt')) ||
    vozes.find((v) => v.lang.toLowerCase().startsWith('pt'));
  if (vozPtPt) fala.voice = vozPtPt;
  fala.rate = 0.98;
  window.speechSynthesis.speak(fala);
}

export function JanelaAlerta({ alerta, aoFechar }: JanelaAlertaProps) {
  useEffect(() => {
    if (!alerta) return;
    gestorAudio.tocarSireneAlerta(alerta.falsoAlarme);
    const timerVoz = window.setTimeout(() => {
      anunciarAlertaPorVoz(alerta);
    }, 320);

    return () => {
      window.clearTimeout(timerVoz);
      gestorAudio.pararSirene();
    };
  }, [alerta]);

  if (!alerta) return null;

  const rotulo = obterRotuloTipo(alerta.tipo);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="titulo-alerta-drone"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        className={`max-w-[490px] w-full rounded-2xl p-5 shadow-2xl border-2 transition-colors ${
          alerta.falsoAlarme
            ? 'bg-[#2b3036] border-[#9ca3af] text-[#f3f4f6]'
            : 'bg-[#1d1215] border-[#ef4444] text-[#eef5f7]'
        }`}
      >
        <div
          className={`flex items-start justify-between gap-3 pb-3 mb-3 border-b ${
            alerta.falsoAlarme ? 'border-[#4b5563]' : 'border-[#ef4444]/35'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-xl ${
                alerta.falsoAlarme ? 'bg-[#4b5563]' : 'bg-[#ef4444]/20'
              }`}
            >
              {alerta.falsoAlarme ? (
                <AlertOctagon size={26} color="#FECA1D" />
              ) : alerta.tipo.toLowerCase().includes('incend') ||
                alerta.tipo.toLowerCase().includes('calor') ? (
                <Flame size={26} color="#F57B20" />
              ) : (
                <BellRing size={26} color="#EF4444" />
              )}
            </div>

            <div>
              <div className="text-[0.75rem] font-bold uppercase tracking-wider opacity-85">
                {alerta.falsoAlarme ? 'Janela de Ocorrência · Falso Alarme' : 'Alerta Operacional · Sirene Ativa'}
              </div>
              <h2 id="titulo-alerta-drone" className="m-0 text-[1.15rem] font-extrabold">
                {alerta.falsoAlarme ? 'AVISO GRAVE — Falso Alarme' : `Alerta: ${rotulo}`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              gestorAudio.pararSirene();
              if ('speechSynthesis' in window) window.speechSynthesis.cancel();
              aoFechar();
            }}
            aria-label="Fechar janela de alerta"
            className={`p-1.5 rounded-lg border cursor-pointer ${
              alerta.falsoAlarme
                ? 'bg-[#374151] border-[#6b7280] text-[#e5e7eb]'
                : 'bg-[#2b181c] border-[#ef4444]/40 text-[#fca5a5]'
            }`}
          >
            <X size={16} />
          </button>
        </div>

        {alerta.falsoAlarme && (
          <div className="bg-[#3f464e] border border-[#9ca3af]/60 rounded-xl p-3 mb-3 flex items-start gap-2.5 text-[0.84rem] text-[#f9fafb]">
            <ShieldAlert size={20} color="#FECA1D" className="shrink-0 mt-0.5" />
            <div>
              <strong className="block text-[#feca1d]">Aviso grave sobre falsos alarmes:</strong>
              Este sinal não corresponde a uma emergência térmica real. Confirmar com a câmara
              térmica evita mobilizar meios de socorro sem necessidade.
            </div>
          </div>
        )}

        <div
          className={`rounded-xl p-3.5 mb-4 text-[0.9rem] ${
            alerta.falsoAlarme
              ? 'bg-[#22272c] border border-[#4b5563]'
              : 'bg-[#120b0d] border border-[#ef4444]/30'
          }`}
        >
          <p className="m-0 font-medium">{alerta.mensagem}</p>
          {(alerta.etiqueta || typeof alerta.temperatura === 'number') && (
            <div className="mt-2 text-[0.78rem] opacity-85 flex flex-wrap gap-3 tabular-nums">
              {alerta.etiqueta && <span>Alvo: {alerta.etiqueta}</span>}
              {typeof alerta.temperatura === 'number' && (
                <span>Temperatura medida: {alerta.temperatura.toFixed(1)} °C</span>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-[0.78rem] opacity-90">
            <LogoArgos tamanho={26} ativo />
            <span>Anunciado por voz do Argos (pt-PT)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => anunciarAlertaPorVoz(alerta)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[0.8rem] font-semibold cursor-pointer ${
                alerta.falsoAlarme
                  ? 'bg-[#374151] border-[#6b7280] text-white'
                  : 'bg-[#2b181c] border-[#ef4444]/40 text-[#fecaca]'
              }`}
            >
              <Volume2 size={14} /> Repetir voz
            </button>

            <button
              type="button"
              onClick={() => {
                gestorAudio.pararSirene();
                if ('speechSynthesis' in window) window.speechSynthesis.cancel();
                aoFechar();
              }}
              className={`px-4 py-1.5 rounded-lg border-0 text-[0.82rem] font-bold cursor-pointer ${
                alerta.falsoAlarme
                  ? 'bg-[#d1d5db] hover:bg-white text-[#111827]'
                  : 'bg-[#ef4444] hover:bg-[#f87171] text-white'
              }`}
            >
              Silenciar e Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
