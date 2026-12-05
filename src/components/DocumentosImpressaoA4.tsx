import React from 'react';
import { Printer } from 'lucide-react';
import { LogoViriato } from './LogoViriato';
import { Missao, MISSOES_FASE_1 } from '../missoes';
import { SECOES_MANUAL_VIRIATO } from '../manualViriato';
import {
  calcularResumoProgresso,
  EstadoProgresso,
  MEDALHAS_VIRIATO,
  obterNivelPorId,
} from '../progresso';
import {
  calcularEstatisticasTurma,
  DefinicoesProfessor,
  RegistoAlunoTurma,
} from '../professor';

export type TipoDocumentoA4 =
  | 'ficha-missao'
  | 'fichas-nivel'
  | 'manual-18'
  | 'certificado'
  | 'relatorio-turma';

export interface DadosImpressaoA4 {
  tipo: TipoDocumentoA4;
  missao: Missao;
  progresso: EstadoProgresso;
  definicoes: DefinicoesProfessor;
  turma: RegistoAlunoTurma[];
  codigoAtual?: string;
}

function CabecalhoA4({
  titulo,
  subtitulo,
  definicoes,
}: {
  titulo: string;
  subtitulo: string;
  definicoes: DefinicoesProfessor;
}) {
  const dataHoje = new Date().toLocaleDateString('pt-PT');
  return (
    <header className="flex items-start justify-between gap-4 border-b-2 border-[#007680] pb-3 mb-4">
      <div className="flex items-center gap-3">
        <LogoViriato tamanho={46} />
        <div className="border-l border-slate-300 pl-3">
          <div className="text-[11px] font-semibold text-[#007680]">{definicoes.nomeEscola}</div>
          <h1 className="m-0 text-[18px] font-extrabold text-slate-900 leading-tight">{titulo}</h1>
          <div className="text-[12px] text-slate-600">{subtitulo}</div>
        </div>
      </div>
      <div className="text-right text-[11px] text-slate-600 tabular-nums shrink-0">
        <div>
          <strong>Turma:</strong> {definicoes.nomeTurma}
        </div>
        <div>
          <strong>Ano Letivo:</strong> {definicoes.anoLetivo}
        </div>
        <div>
          <strong>Data:</strong> {dataHoje}
        </div>
      </div>
    </header>
  );
}

function RodapeA4({ definicoes }: { definicoes: DefinicoesProfessor }) {
  return (
    <footer className="mt-6 pt-2 border-t border-slate-300 flex items-center justify-between text-[10px] text-slate-500">
      <span>
        Simulador Drone Viriato · DJI Mini 5 Pro · Elaborado por Rui Silva
      </span>
      <span>
        {definicoes.nomeEscola} · {definicoes.nomeProfessor}
      </span>
    </footer>
  );
}

export function FolhaImpressaoA4({ dados }: { dados: DadosImpressaoA4 }) {
  const { tipo, missao, progresso, definicoes, turma, codigoAtual } = dados;
  const nivel = obterNivelPorId(progresso.nivelId);
  const resumo = calcularResumoProgresso(progresso);
  const nomeAluno =
    progresso.consentimentoNome && progresso.nomeAluno
      ? `${progresso.nomeAluno} (${progresso.codigoAluno})`
      : progresso.codigoAluno;

  if (tipo === 'ficha-missao') {
    const regMissao = progresso.missoes[missao.id] || {};
    return (
      <article className="bg-white text-slate-900 p-6 font-sans text-[12.5px] leading-relaxed">
        <CabecalhoA4
          titulo={`Ficha de Trabalho — ${missao.modoLivre ? 'Voo Livre' : `Missão ${missao.numero}: ${missao.titulo}`}`}
          subtitulo={`Nível: ${nivel.nome} · Cenário: ${missao.cenario} · Fase ${missao.fase || 1}`}
          definicoes={definicoes}
        />

        <div className="grid grid-cols-3 gap-2 border border-slate-300 rounded-lg p-2.5 mb-4 bg-slate-50 text-[11.5px]">
          <div>
            <strong>Aluno / Código:</strong> {nomeAluno}
          </div>
          <div>
            <strong>Nível:</strong> {nivel.nome}
          </div>
          <div>
            <strong>Estrelas obtidas:</strong> {regMissao.estrelas || 0} / 3
          </div>
        </div>

        <section className="mb-4 evitar-quebra">
          <h2 className="text-[14px] font-bold text-[#007680] mb-1">1. Objetivo da Missão</h2>
          <p className="m-0 border border-slate-200 rounded-lg p-3 bg-white">{missao.objetivo}</p>
        </section>

        <section className="mb-4 evitar-quebra">
          <h2 className="text-[14px] font-bold text-[#007680] mb-1.5">2. Lista de Verificação de Tarefas</h2>
          {missao.tarefas.length === 0 ? (
            <p className="m-0 text-slate-600">
              Missão de exploração livre: regista abaixo as manobras e experiências realizadas.
            </p>
          ) : (
            <ul className="list-none p-0 m-0 space-y-1.5">
              {missao.tarefas.map((t, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2 border border-slate-200 rounded px-3 py-1.5"
                >
                  <span className="inline-block w-4 h-4 border-2 border-slate-500 rounded-sm shrink-0" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mb-4 evitar-quebra">
          <h2 className="text-[14px] font-bold text-[#007680] mb-1.5">3. Pistas e Orientação Técnica</h2>
          <ul className="list-disc pl-5 m-0 space-y-1 text-slate-700">
            {missao.dicas.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </section>

        <section className="mb-4 evitar-quebra">
          <h2 className="text-[14px] font-bold text-[#007680] mb-1.5">
            4. Plano de Algoritmo / Código ({nivel.modo === 'blocos' ? 'Blocos' : 'Python'})
          </h2>
          <div className="border border-slate-300 rounded-lg p-3 min-h-[150px] bg-slate-50 font-mono text-[11px] whitespace-pre-wrap text-slate-800">
            {(codigoAtual || missao.codigoInicialPython || '').trim() ||
              '# Escreve ou desenha aqui a sequência de comandos do drone:'}
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 border border-slate-300 rounded-lg p-3 text-[11.5px] evitar-quebra">
          <div>
            <strong>Autoavaliação do Aluno:</strong>
            <div className="mt-1 space-y-1 text-slate-700">
              <div>[ ] Planeamento claro · [ ] Sem colisões · [ ] Testado</div>
            </div>
          </div>
          <div>
            <strong>Rubrica / Observações do Professor:</strong>
            <div className="mt-4 border-b border-dashed border-slate-400" />
          </div>
        </section>

        <RodapeA4 definicoes={definicoes} />
      </article>
    );
  }

  if (tipo === 'fichas-nivel') {
    const missoesOficiais = MISSOES_FASE_1.filter((m) => !m.modoLivre);
    const instrucaoNivel =
      nivel.id === 'pre-escolar'
        ? 'Observa as figuras e setas grandes de cada cartão. Pinta ou marca as estrelas quando o drone cumprir cada voo!'
        : nivel.id === '1-ciclo' || nivel.id === '2-ciclo'
        ? 'Monta os blocos pela ordem certa, testa no simulador 3D e regista o número de estrelas obtidas.'
        : nivel.id === '3-ciclo'
        ? 'Constrói a solução em blocos e analisa o código Python gerado em direto em cada missão.'
        : 'Escreve algoritmos modulares em Python, otimizando coordenadas, sensores térmicos, visão e enxames.';

    return (
      <article className="bg-white text-slate-900 p-6 font-sans text-[12px] leading-snug">
        <CabecalhoA4
          titulo={`Caderno de Fichas do Aluno — ${nivel.nome}`}
          subtitulo={`${nivel.descricao} · Aluno: ${nomeAluno}`}
          definicoes={definicoes}
        />

        <div className="border border-[#007680]/40 bg-[#007680]/5 rounded-lg p-3 mb-4">
          <strong className="text-[#007680]">Instruções para o nível {nivel.nome}:</strong>{' '}
          {instrucaoNivel}
        </div>

        <div className="grid grid-cols-1 gap-3">
          {missoesOficiais.map((m) => {
            const prog = progresso.missoes[m.id];
            return (
              <div
                key={m.id}
                className="border border-slate-300 rounded-lg p-3 evitar-quebra bg-white"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1.5 mb-2">
                  <strong className="text-[13px] text-slate-900">
                    Fase {m.fase || 1} · Missão {m.numero}: {m.titulo}
                  </strong>
                  <span className="text-[11px] font-semibold text-[#007680] tabular-nums">
                    Estado: {prog?.concluida ? `Concluída (${prog.estrelas || 0}★)` : '[ ] Por concluir'}
                  </span>
                </div>
                <p className="m-0 mb-2 text-slate-700">{m.objetivo}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <ul className="list-none p-0 m-0 space-y-1 text-[11px]">
                    {m.tarefas.map((t, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <span className="inline-block w-3.5 h-3.5 border border-slate-500 rounded-sm mt-0.5 shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="border border-dashed border-slate-300 rounded p-2 text-[10.5px] text-slate-600 bg-slate-50">
                    <strong>Notas / Comandos-chave ({nivel.modo === 'blocos' ? 'Blocos' : 'Python'}):</strong>
                    <div className="mt-1 font-mono whitespace-pre-wrap">
                      {nivel.id === 'pre-escolar'
                        ? 'Setas: Descolar · Frente · Lados · Aterrar'
                        : m.dicas[0]}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <RodapeA4 definicoes={definicoes} />
      </article>
    );
  }

  if (tipo === 'manual-18') {
    return (
      <article className="bg-white text-slate-900 p-6 font-sans text-[12px] leading-relaxed">
        <CabecalhoA4
          titulo="Manual Oficial do Simulador Drone Viriato (18 Secções)"
          subtitulo="Guia completo para alunos e docentes — Programação, Visão, Térmica, Rossio de Viseu e Enxames"
          definicoes={definicoes}
        />

        <div className="border border-slate-300 rounded-lg p-3 mb-5 bg-slate-50 evitar-quebra">
          <h2 className="text-[13px] font-bold text-[#007680] m-0 mb-2">Índice das 18 Secções</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            {SECOES_MANUAL_VIRIATO.map((s) => (
              <div key={s.numero} className="tabular-nums">
                <strong>{String(s.numero).padStart(2, '0')}.</strong> {s.titulo}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {SECOES_MANUAL_VIRIATO.map((sec) => (
            <section
              key={sec.numero}
              className="border border-slate-300 rounded-lg p-3 evitar-quebra bg-white"
            >
              <div className="flex items-baseline justify-between gap-2 border-b border-slate-200 pb-1 mb-1.5">
                <h3 className="m-0 text-[13.5px] font-bold text-[#007680]">
                  Secção {sec.numero}. {sec.titulo}
                </h3>
                <span className="text-[10.5px] text-slate-500">{sec.resumo}</span>
              </div>
              {sec.conteudo.map((p, idx) => (
                <p key={idx} className="m-0 mb-1.5 text-slate-800 last:mb-0">
                  {p}
                </p>
              ))}
              {sec.comandos && sec.comandos.length > 0 && (
                <div className="mt-2 bg-slate-100 border border-slate-200 rounded px-2.5 py-1.5 font-mono text-[10.5px] text-slate-900">
                  <strong>Comandos principais:</strong> {sec.comandos.join('  ·  ')}
                </div>
              )}
            </section>
          ))}
        </div>

        <RodapeA4 definicoes={definicoes} />
      </article>
    );
  }

  if (tipo === 'certificado') {
    const dataHoje = new Date().toLocaleDateString('pt-PT');
    const alunoDestaque =
      progresso.consentimentoNome && progresso.nomeAluno
        ? progresso.nomeAluno
        : `Piloto ${progresso.codigoAluno}`;

    return (
      <article className="bg-white text-slate-900 p-6 font-sans">
        <div className="border-4 border-[#007680] rounded-xl p-7 relative bg-white">
          <div className="border-2 border-[#f57b20]/60 rounded-lg p-6 text-center">
            <div className="flex justify-center mb-4">
              <LogoViriato tamanho={64} />
            </div>

            <div className="text-[12px] font-semibold tracking-wider text-[#007680] uppercase mb-1">
              {definicoes.nomeEscola}
            </div>
            <h1 className="m-0 text-[28px] font-extrabold text-slate-900 mb-2">
              Certificado de Mérito e Piloto Viriato
            </h1>
            <p className="m-0 text-[13px] text-slate-600 mb-5">
              Certifica-se que o(a) aluno(a) concluiu com dedicação o percurso formativo no
              Simulador Drone Viriato (DJI Mini 5 Pro):
            </p>

            <div className="text-[24px] font-extrabold text-[#007680] border-b-2 border-[#feca1d] inline-block px-8 pb-1 mb-2">
              {alunoDestaque}
            </div>
            <div className="text-[12px] text-slate-500 mb-5 tabular-nums">
              Código: {progresso.codigoAluno} · Turma: {progresso.turma || definicoes.nomeTurma} ·
              Nível: {nivel.nome}
            </div>

            <div className="grid grid-cols-4 gap-3 max-w-[620px] mx-auto mb-5 text-center tabular-nums">
              <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
                <div className="text-[10.5px] text-slate-500">Patente</div>
                <strong className="text-[12.5px] text-slate-900">{resumo.patente.titulo}</strong>
              </div>
              <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
                <div className="text-[10.5px] text-slate-500">Experiência</div>
                <strong className="text-[14px] text-[#007680]">{progresso.xp} XP</strong>
              </div>
              <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
                <div className="text-[10.5px] text-slate-500">Missões</div>
                <strong className="text-[14px] text-slate-900">
                  {resumo.missoesConcluidas} / {resumo.totalMissoes}
                </strong>
              </div>
              <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
                <div className="text-[10.5px] text-slate-500">Estrelas / Medalhas</div>
                <strong className="text-[14px] text-[#f57b20]">
                  {resumo.estrelasTotais}★ · {resumo.medalhasDesbloqueadas.length}
                </strong>
              </div>
            </div>

            {resumo.medalhasDesbloqueadas.length > 0 && (
              <div className="max-w-[620px] mx-auto mb-6 text-left border border-slate-200 rounded-lg p-3 bg-slate-50">
                <div className="text-[11px] font-bold text-slate-700 mb-1">
                  Medalhas Conquistadas ({resumo.medalhasDesbloqueadas.length}/{MEDALHAS_VIRIATO.length}):
                </div>
                <div className="text-[11.5px] text-slate-700">
                  {resumo.medalhasDesbloqueadas.map((m) => m.titulo).join(' · ')}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-8 max-w-[560px] mx-auto mt-8 pt-4 text-[11.5px] text-slate-600">
              <div>
                <div className="border-t border-slate-400 pt-1.5">
                  <strong>{definicoes.nomeProfessor}</strong>
                  <div>Docente Responsável</div>
                </div>
              </div>
              <div>
                <div className="border-t border-slate-400 pt-1.5">
                  <strong>Viseu, {dataHoje}</strong>
                  <div>Ano Letivo {definicoes.anoLetivo}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    );
  }

  // Relatório da Turma
  const stats = calcularEstatisticasTurma(turma);
  return (
    <article className="bg-white text-slate-900 p-6 font-sans text-[12px] leading-snug">
      <CabecalhoA4
        titulo={`Relatório Pedagógico da Turma — ${definicoes.nomeTurma}`}
        subtitulo={`Docente: ${definicoes.nomeProfessor} · Consolidação de XP, Missões e Medalhas`}
        definicoes={definicoes}
      />

      <div className="grid grid-cols-4 gap-3 mb-5 text-center tabular-nums evitar-quebra">
        <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
          <div className="text-[10.5px] text-slate-500">Total de Alunos</div>
          <strong className="text-[18px] text-slate-900">{stats.totalAlunos}</strong>
        </div>
        <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
          <div className="text-[10.5px] text-slate-500">Média de XP</div>
          <strong className="text-[18px] text-[#007680]">{stats.mediaXp} XP</strong>
        </div>
        <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
          <div className="text-[10.5px] text-slate-500">Taxa de Conclusão</div>
          <strong className="text-[18px] text-slate-900">{stats.mediaConclusaoPct}%</strong>
        </div>
        <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50">
          <div className="text-[10.5px] text-slate-500">Estrelas / Medalhas</div>
          <strong className="text-[18px] text-[#f57b20]">
            {stats.totalEstrelas}★ / {stats.totalMedalhas}
          </strong>
        </div>
      </div>

      <section className="mb-4">
        <h2 className="text-[14px] font-bold text-[#007680] mb-2">Registo Individual dos Alunos</h2>
        {turma.length === 0 ? (
          <p className="text-slate-600 border border-slate-200 rounded-lg p-3">
            Sem registos de alunos na turma. Importa ficheiros JSON/CSV ou sincroniza o aluno atual.
          </p>
        ) : (
          <table className="w-full border-collapse text-[11px] tabular-nums">
            <thead>
              <tr className="bg-slate-100 text-left">
                <th className="border border-slate-300 px-2 py-1.5">Código / Nome</th>
                <th className="border border-slate-300 px-2 py-1.5">Nível</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">XP</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">Missões</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">Estrelas</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">Medalhas</th>
              </tr>
            </thead>
            <tbody>
              {turma.map((a) => (
                <tr key={a.codigoAluno}>
                  <td className="border border-slate-300 px-2 py-1.5">
                    <strong>{a.nomeAluno ? `${a.nomeAluno} (${a.codigoAluno})` : a.codigoAluno}</strong>
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5">
                    {obterNivelPorId(a.nivelId).nome}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{a.xp}</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">
                    {a.missoesConcluidas}/{stats.totalMissoes}
                  </td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">{a.estrelasTotal}★</td>
                  <td className="border border-slate-300 px-2 py-1.5 text-right">
                    {a.medalhas?.length || 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <RodapeA4 definicoes={definicoes} />
    </article>
  );
}

export function PreVisualizacaoImpressaoA4({
  dados,
  aoImprimir,
}: {
  dados: DadosImpressaoA4;
  aoImprimir: (dados: DadosImpressaoA4) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1a262e] border border-[#273844] rounded-xl p-3">
        <div className="text-[0.84rem] text-[#c7d6de]">
          Pré-visualização em formato <strong className="text-[#eef5f7]">A4</strong> com logótipo oficial Viriato.
        </div>
        <button
          type="button"
          onClick={() => aoImprimir(dados)}
          className="inline-flex items-center gap-1.5 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-lg px-4 py-2 text-[0.84rem] font-extrabold cursor-pointer whitespace-nowrap"
        >
          <Printer size={16} /> Imprimir A4 / Guardar PDF
        </button>
      </div>

      <div className="bg-slate-200 p-3 rounded-xl max-h-[54vh] overflow-y-auto border border-[#273844]">
        <div className="max-w-[794px] mx-auto shadow-lg rounded overflow-hidden">
          <FolhaImpressaoA4 dados={dados} />
        </div>
      </div>
    </div>
  );
}
