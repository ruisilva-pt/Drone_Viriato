import React from 'react';
import {
  Battery,
  Gauge,
  ArrowUpFromLine,
  CheckCircle2,
  Circle,
  Lightbulb,
  Star,
} from 'lucide-react';
import { Missao } from '../missoes';

export interface TelemetriaDrone {
  x: number;
  y: number;
  altitude: number;
  velocidade: number;
  bateria: number;
  emVoo: boolean;
  inclinacao: number;
  zoom: number;
  modoTermico: boolean;
  enxameQtd?: number;
}

interface PainelTelemetriaProps {
  telemetria: TelemetriaDrone;
  missao: Missao;
  estadoTarefas: boolean[];
  estrelasObtidas: number;
}

export function PainelTelemetria({
  telemetria,
  missao,
  estadoTarefas,
  estrelasObtidas,
}: PainelTelemetriaProps) {
  const corBateria =
    telemetria.bateria > 50 ? '#79c4a3' : telemetria.bateria > 20 ? '#feca1d' : '#ef4444';

  return (
    <div className="flex flex-col gap-3">
      {/* Painel de Telemetria */}
      <div className="bg-[#131c22] border border-[#273844] rounded-xl p-3">
        <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
          <div className="text-[0.82rem] text-[#9cb3be] font-medium">Telemetria do Drone</div>
          <div className="flex items-center gap-1.5">
            {Boolean(telemetria.enxameQtd && telemetria.enxameQtd > 0) && (
              <span className="text-[0.72rem] font-bold text-[#c4b5fd] bg-[#6d28d9]/25 border border-[#8b5cf6]/50 rounded px-1.5 py-0.5 tabular-nums">
                Enxame: {telemetria.enxameQtd} drones
              </span>
            )}
            {telemetria.modoTermico && (
              <span className="text-[0.72rem] font-bold text-[#feca1d] bg-[#f57b20]/20 border border-[#f57b20]/50 rounded px-1.5 py-0.5">
                Câmara Térmica ON
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#1a262e] p-2 rounded-lg text-center">
            <div className="text-[0.72rem] text-[#9cb3be] flex justify-center items-center gap-1">
              <ArrowUpFromLine size={13} color="#00a3ad" /> Altura
            </div>
            <strong className="text-base tabular-nums text-[#eef5f7]">
              {telemetria.altitude.toFixed(1)} m
            </strong>
          </div>

          <div className="bg-[#1a262e] p-2 rounded-lg text-center">
            <div className="text-[0.72rem] text-[#9cb3be] flex justify-center items-center gap-1">
              <Gauge size={13} color="#f57b20" /> Veloc.
            </div>
            <strong className="text-base tabular-nums text-[#eef5f7]">
              {telemetria.velocidade.toFixed(1)} m/s
            </strong>
          </div>

          <div className="bg-[#1a262e] p-2 rounded-lg text-center">
            <div className="text-[0.72rem] text-[#9cb3be] flex justify-center items-center gap-1">
              <Battery size={13} color={corBateria} /> Bateria
            </div>
            <strong className="text-base tabular-nums" style={{ color: corBateria }}>
              {Math.round(telemetria.bateria)}%
            </strong>
          </div>
        </div>

        <div className="mt-2 flex justify-between text-[0.78rem] text-[#9cb3be] tabular-nums">
          <span>
            Posição: ({telemetria.x.toFixed(1)}, {telemetria.y.toFixed(1)}) m
          </span>
          <span>Estado: {telemetria.emVoo ? 'Em voo' : 'Aterrado'}</span>
        </div>
      </div>

      {/* Painel da Missão */}
      <div className="bg-[#131c22] border border-[#273844] rounded-xl p-3">
        <div className="flex justify-between items-center gap-2 mb-1.5">
          <strong className="text-[#feca1d] text-[0.95rem]">
            {missao.modoLivre
              ? missao.titulo
              : `${missao.fase ? `Fase ${missao.fase} · ` : ''}Missão ${missao.numero}: ${missao.titulo}`}
          </strong>
          {!missao.modoLivre ? (
            <div
              className="inline-flex gap-0.5 shrink-0"
              aria-label={`${estrelasObtidas} de 3 estrelas`}
            >
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  size={15}
                  color="#feca1d"
                  fill={n <= estrelasObtidas ? '#feca1d' : 'none'}
                />
              ))}
            </div>
          ) : (
            <span className="text-[0.75rem] font-semibold text-[#79c4a3] whitespace-nowrap shrink-0">
              Sem restrições
            </span>
          )}
        </div>

        <p className="m-0 mb-2.5 text-[0.85rem] text-[#9cb3be]">{missao.objetivo}</p>

        {missao.tarefas.length > 0 && (
          <ul className="list-none p-0 m-0 mb-2.5 grid gap-1.5">
            {missao.tarefas.map((tarefa, idx) => {
              const feita = Boolean(estadoTarefas[idx]);
              return (
                <li
                  key={idx}
                  className={`flex items-center gap-1.5 text-[0.82rem] ${
                    feita ? 'text-[#79c4a3]' : 'text-[#eef5f7]'
                  }`}
                >
                  {feita ? (
                    <CheckCircle2 size={15} color="#79c4a3" className="shrink-0" />
                  ) : (
                    <Circle size={15} color="#5f7683" className="shrink-0" />
                  )}
                  <span>{tarefa}</span>
                </li>
              );
            })}
          </ul>
        )}

        <details className="text-[0.8rem] text-[#9cb3be]" open={Boolean(missao.modoLivre)}>
          <summary className="cursor-pointer text-[#00a3ad] inline-flex items-center gap-1.5 select-none">
            <Lightbulb size={14} /> {missao.modoLivre ? 'Controlos e dicas' : 'Dicas da missão'}
          </summary>
          <ul className="pl-4 mt-1.5 mb-0 list-disc space-y-1">
            {missao.dicas.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}
