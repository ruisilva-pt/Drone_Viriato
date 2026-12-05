import React from 'react';
import { Award, GraduationCap, Play, Trash2, UserCheck } from 'lucide-react';
import { LogoViriato } from './LogoViriato';
import { NIVEIS_ENSINO } from '../progresso';

interface EcraArranqueProps {
  codigoAluno: string;
  nomeAluno?: string;
  xpTotal?: number;
  nivelSelecionado: string;
  aoEscolherNivel: (id: string) => void;
  aoAbrirConsentimento: () => void;
  aoApagarNome: () => void;
  aoAbrirProgresso?: () => void;
  aoAbrirProfessor?: () => void;
  aoIniciar: () => void;
}

export function EcraArranque({
  codigoAluno,
  nomeAluno,
  xpTotal = 0,
  nivelSelecionado,
  aoEscolherNivel,
  aoAbrirConsentimento,
  aoApagarNome,
  aoAbrirProgresso,
  aoAbrirProfessor,
  aoIniciar,
}: EcraArranqueProps) {
  return (
    <main className="flex-1 flex flex-col items-center justify-center px-4 py-6">
      <section className="max-w-[900px] w-full bg-[#131c22] border border-[#273844] rounded-2xl p-7 shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5 border-b border-[#273844] pb-4">
          <LogoViriato tamanho={54} />
          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-[#1a262e] border border-[#007680] rounded-[10px] px-3.5 py-2 text-[0.9rem]">
              {nomeAluno ? (
                <>
                  Aluno: <strong className="text-[#79c4a3]">{nomeAluno}</strong>{' '}
                  <span className="text-[#9cb3be] tabular-nums">({codigoAluno})</span>
                </>
              ) : (
                <>
                  Código do aluno:{' '}
                  <strong className="text-[#feca1d] tabular-nums">{codigoAluno}</strong>
                </>
              )}
            </div>

            <span className="text-[0.75rem] text-[#feca1d] font-medium">
              Usa só o teu código. Não escrevas o teu nome completo.
            </span>

            <button
              type="button"
              onClick={aoAbrirConsentimento}
              title="Usa só o teu código. Não escrevas o teu nome completo."
              className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#00a3ad]/70 text-[#eef5f7] border border-[#273844] rounded-[10px] px-3 py-2 text-[0.82rem] font-semibold cursor-pointer transition-colors"
            >
              <UserCheck size={15} color="#79C4A3" />
              {nomeAluno ? 'Gerir identificação' : 'Identificar-se (opcional)'}
            </button>

            {aoAbrirProgresso && (
              <button
                type="button"
                onClick={aoAbrirProgresso}
                className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#feca1d]/70 text-[#eef5f7] border border-[#273844] rounded-[10px] px-3 py-2 text-[0.82rem] font-semibold cursor-pointer transition-colors tabular-nums"
              >
                <Award size={15} color="#FECA1D" /> {xpTotal} XP · Medalhas
              </button>
            )}

            {aoAbrirProfessor && (
              <button
                type="button"
                onClick={aoAbrirProfessor}
                className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#79c4a3]/70 text-[#79c4a3] border border-[#273844] rounded-[10px] px-3 py-2 text-[0.82rem] font-semibold cursor-pointer transition-colors"
              >
                <GraduationCap size={15} /> Modo Professor
              </button>
            )}

            {nomeAluno && (
              <button
                type="button"
                onClick={aoApagarNome}
                title="Apagar nome imediatamente"
                aria-label="Apagar nome imediatamente"
                className="inline-flex items-center gap-1 bg-[#ef4444]/15 hover:bg-[#ef4444]/25 text-[#ef4444] border border-[#ef4444]/40 rounded-[10px] px-2.5 py-2 text-[0.8rem] font-semibold cursor-pointer transition-colors"
              >
                <Trash2 size={14} /> Apagar
              </button>
            )}
          </div>
        </div>

        <h1 className="m-0 mb-2 text-[1.8rem] font-extrabold text-[#eef5f7] [text-wrap:balance]">
          Simulador Drone Viriato
        </h1>
        <p className="m-0 mb-5 text-[#9cb3be]">
          Aprende a programar o <strong className="text-[#eef5f7]">DJI Mini 5 Pro</strong> em 3D
          passo a passo. Escolhe o teu nível de ensino para começar:
        </p>

        <div
          role="radiogroup"
          aria-label="Nível de ensino"
          className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3 mb-6"
        >
          {NIVEIS_ENSINO.map((nivel) => {
            const ativo = nivel.id === nivelSelecionado;
            const etiquetaModo =
              nivel.modo === 'blocos'
                ? 'Só Blocos'
                : nivel.modo === 'blocos-python'
                ? 'Blocos + Python'
                : 'Só Python';
            return (
              <button
                key={nivel.id}
                type="button"
                role="radio"
                aria-checked={ativo}
                onClick={() => aoEscolherNivel(nivel.id)}
                className={`text-left cursor-pointer px-4 py-3.5 rounded-xl transition-colors ${
                  ativo
                    ? 'border-2 border-[#f57b20] bg-[#f57b20]/12'
                    : 'border border-[#273844] bg-[#1a262e] hover:border-[#00a3ad]/60'
                }`}
              >
                <div className="flex justify-between items-center gap-2 mb-1.5">
                  <strong className="text-[1.05rem] text-[#eef5f7]">{nivel.nome}</strong>
                  <span className="text-[0.75rem] font-semibold text-[#79c4a3] whitespace-nowrap shrink-0">
                    {etiquetaModo}
                  </span>
                </div>
                <div className="text-[0.85rem] text-[#9cb3be]">{nivel.descricao}</div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3">
          <span className="text-[0.85rem] text-[#9cb3be]">
            4 missões progressivas e modo Voo Livre no cenário de treino
          </span>
          <button
            type="button"
            onClick={aoIniciar}
            className="inline-flex items-center gap-2 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-[10px] px-6 py-3 text-base font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Play size={18} fill="#0c1216" /> Entrar no Simulador
          </button>
        </div>
      </section>
    </main>
  );
}
