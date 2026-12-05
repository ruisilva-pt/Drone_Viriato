import React, { useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  Printer,
  Star,
  Trophy,
  Upload,
  X,
} from 'lucide-react';
import { Missao } from '../missoes';
import {
  calcularResumoProgresso,
  EstadoProgresso,
  exportarProgressoCSV,
  exportarProgressoJSON,
  importarProgressoCSV,
  importarProgressoJSON,
  MEDALHAS_VIRIATO,
  obterNivelPorId,
} from '../progresso';
import { DefinicoesProfessor, RegistoAlunoTurma } from '../professor';
import {
  DadosImpressaoA4,
  PreVisualizacaoImpressaoA4,
  TipoDocumentoA4,
} from './DocumentosImpressaoA4';

interface ModalProgressoMedalhasProps {
  aberto: boolean;
  progresso: EstadoProgresso;
  missaoAtual: Missao;
  codigoAtual: string;
  definicoesProfessor: DefinicoesProfessor;
  turma: RegistoAlunoTurma[];
  aoFechar: () => void;
  aoImportarProgresso: (novo: EstadoProgresso) => void;
  aoImprimirDocumento: (dados: DadosImpressaoA4) => void;
}

type AbaAluno = 'medalhas' | 'fichas-a4';

function descarregarFicheiro(nome: string, conteudo: string, tipoMime: string) {
  const blob = new Blob([conteudo], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}

export function ModalProgressoMedalhas({
  aberto,
  progresso,
  missaoAtual,
  codigoAtual,
  definicoesProfessor,
  turma,
  aoFechar,
  aoImportarProgresso,
  aoImprimirDocumento,
}: ModalProgressoMedalhasProps) {
  const [aba, setAba] = useState<AbaAluno>('medalhas');
  const [tipoDoc, setTipoDoc] = useState<TipoDocumentoA4>('ficha-missao');
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const inputImportRef = useRef<HTMLInputElement | null>(null);

  if (!aberto) return null;

  const resumo = calcularResumoProgresso(progresso);
  const nivel = obterNivelPorId(progresso.nivelId);
  const idsDesbloqueadas = new Set(resumo.medalhasDesbloqueadas.map((m) => m.id));

  const aoSelecionarImportacao = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const texto = await f.text();
      const atualizado = f.name.toLowerCase().endsWith('.csv')
        ? importarProgressoCSV(texto, progresso)
        : importarProgressoJSON(texto, progresso);
      aoImportarProgresso(atualizado);
      setMensagem({ tipo: 'ok', texto: `Progresso importado de "${f.name}" com sucesso.` });
    } catch (err) {
      setMensagem({
        tipo: 'erro',
        texto: err instanceof Error ? err.message : 'Erro ao importar ficheiro.',
      });
    }
    e.target.value = '';
  };

  const dadosDoc: DadosImpressaoA4 = {
    tipo: tipoDoc,
    missao: missaoAtual,
    progresso,
    definicoes: definicoesProfessor,
    turma,
    codigoAtual,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-progresso-aluno"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="bg-[#131c22] border border-[#273844] rounded-2xl max-w-[940px] w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#273844]">
          <div className="flex items-center gap-2.5">
            <Trophy size={22} color="#FECA1D" />
            <div>
              <h2 id="titulo-progresso-aluno" className="m-0 text-[1.1rem] font-bold text-[#eef5f7]">
                Progresso, XP, Medalhas e Fichas A4
              </h2>
              <div className="text-[0.8rem] text-[#9cb3be] tabular-nums">
                {progresso.consentimentoNome && progresso.nomeAluno
                  ? `${progresso.nomeAluno} (${progresso.codigoAluno})`
                  : progresso.codigoAluno}{' '}
                · {nivel.nome} · {resumo.patente.titulo}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#0c1216] border border-[#273844] rounded-lg">
              <button
                type="button"
                onClick={() => setAba('medalhas')}
                className={`px-3 py-1.5 text-[0.8rem] font-semibold rounded-md border-0 cursor-pointer transition-colors ${
                  aba === 'medalhas'
                    ? 'bg-[#007680] text-white'
                    : 'bg-transparent text-[#9cb3be] hover:text-[#eef5f7]'
                }`}
              >
                XP e Medalhas
              </button>
              <button
                type="button"
                onClick={() => setAba('fichas-a4')}
                className={`px-3 py-1.5 text-[0.8rem] font-semibold rounded-md border-0 cursor-pointer transition-colors ${
                  aba === 'fichas-a4'
                    ? 'bg-[#007680] text-white'
                    : 'bg-transparent text-[#9cb3be] hover:text-[#eef5f7]'
                }`}
              >
                Fichas A4, Manual e Certificado
              </button>
            </div>

            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar janela de progresso"
              className="bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#9cb3be] hover:text-[#eef5f7] border border-[#273844] rounded-lg p-1.5 cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Corpo */}
        <div className="p-5 overflow-y-auto space-y-4">
          {aba === 'medalhas' ? (
            <>
              {/* Barra de XP e Métricas */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 tabular-nums">
                <div className="md:col-span-2 bg-[#1a262e] border border-[#273844] rounded-xl p-3.5">
                  <div className="flex items-center justify-between text-[0.82rem] mb-1">
                    <span className="text-[#9cb3be]">Patente atual</span>
                    <strong className="text-[#feca1d]">{progresso.xp} XP</strong>
                  </div>
                  <div className="text-[1.05rem] font-bold text-[#eef5f7] mb-2">
                    {resumo.patente.titulo}
                  </div>
                  <div className="w-full h-2.5 bg-[#0c1216] rounded-full overflow-hidden border border-[#273844]">
                    <div
                      className="h-full bg-[#00a3ad] transition-all duration-300"
                      style={{ width: `${resumo.patente.percentagem}%` }}
                    />
                  </div>
                  <div className="text-[0.75rem] text-[#9cb3be] mt-1">
                    {resumo.patente.proximoXp
                      ? `${resumo.patente.proximoXp - progresso.xp} XP para a próxima patente (${resumo.patente.percentagem}%)`
                      : 'Patente máxima alcançada!'}
                  </div>
                </div>

                <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3.5 flex flex-col justify-center">
                  <span className="text-[0.8rem] text-[#9cb3be]">Missões concluídas</span>
                  <strong className="text-[1.45rem] text-[#79c4a3]">
                    {resumo.missoesConcluidas} / {resumo.totalMissoes}
                  </strong>
                  <span className="text-[0.75rem] text-[#9cb3be]">Fases 1, 3 e 4</span>
                </div>

                <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3.5 flex flex-col justify-center">
                  <span className="text-[0.8rem] text-[#9cb3be]">Estrelas e Medalhas</span>
                  <strong className="text-[1.45rem] text-[#feca1d] inline-flex items-center gap-1.5">
                    {resumo.estrelasTotais} <Star size={18} fill="#feca1d" color="#feca1d" /> ·{' '}
                    {resumo.medalhasDesbloqueadas.length}/{MEDALHAS_VIRIATO.length}
                  </strong>
                  <span className="text-[0.75rem] text-[#9cb3be]">
                    Máximo: {resumo.estrelasMaximas} estrelas
                  </span>
                </div>
              </div>

              {/* Exportação e Importação JSON / CSV */}
              <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-[0.84rem] text-[#c7d6de]">
                  Guarda ou transfere o teu progresso entre computadores em{' '}
                  <strong className="text-[#eef5f7]">JSON</strong> ou{' '}
                  <strong className="text-[#eef5f7]">CSV</strong>.
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      descarregarFicheiro(
                        `progresso-${progresso.codigoAluno}.json`,
                        exportarProgressoJSON(progresso),
                        'application/json;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 bg-[#0c1216] hover:border-[#00a3ad]/70 text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold cursor-pointer"
                  >
                    <Download size={14} color="#00a3ad" /> Exportar JSON
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      descarregarFicheiro(
                        `progresso-${progresso.codigoAluno}.csv`,
                        exportarProgressoCSV(progresso),
                        'text/csv;charset=utf-8'
                      )
                    }
                    className="inline-flex items-center gap-1.5 bg-[#0c1216] hover:border-[#79c4a3]/70 text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold cursor-pointer"
                  >
                    <FileSpreadsheet size={14} color="#79c4a3" /> Exportar CSV
                  </button>

                  <input
                    ref={inputImportRef}
                    type="file"
                    accept=".json,.csv"
                    onChange={aoSelecionarImportacao}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => inputImportRef.current?.click()}
                    className="inline-flex items-center gap-1.5 bg-[#007680] hover:bg-[#00a3ad] text-white border-0 rounded-lg px-3 py-1.5 text-[0.8rem] font-bold cursor-pointer"
                  >
                    <Upload size={14} /> Importar JSON/CSV
                  </button>
                </div>
              </div>

              {mensagem && (
                <div
                  role="status"
                  className={`rounded-lg px-3.5 py-2 text-[0.82rem] border ${
                    mensagem.tipo === 'ok'
                      ? 'bg-[#79c4a3]/15 border-[#79c4a3] text-[#eef5f7]'
                      : 'bg-[#ef4444]/15 border-[#ef4444] text-[#fecaca]'
                  }`}
                >
                  {mensagem.texto}
                </div>
              )}

              {/* Grelha de Medalhas */}
              <div>
                <h3 className="m-0 mb-2.5 text-[0.95rem] font-bold text-[#eef5f7]">
                  Quadro de Medalhas Viriato
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {MEDALHAS_VIRIATO.map((med) => {
                    const ganha = idsDesbloqueadas.has(med.id);
                    return (
                      <div
                        key={med.id}
                        className={`rounded-xl border p-3 transition-colors ${
                          ganha
                            ? 'bg-[#1a262e] border-[#79c4a3]/70'
                            : 'bg-[#0f161b] border-[#273844] opacity-75'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            {ganha ? (
                              <Award size={18} color={med.cor} className="shrink-0" />
                            ) : (
                              <Lock size={16} color="#64748b" className="shrink-0" />
                            )}
                            <strong className="text-[0.88rem] text-[#eef5f7]">{med.titulo}</strong>
                          </div>
                          <span
                            className={`text-[0.72rem] font-semibold ${
                              ganha ? 'text-[#79c4a3]' : 'text-[#9cb3be]'
                            }`}
                          >
                            {ganha ? 'Conquistada' : 'Bloqueada'}
                          </span>
                        </div>
                        <p className="m-0 mb-1 text-[0.78rem] text-[#c7d6de]">{med.descricao}</p>
                        <div className="text-[0.72rem] text-[#9cb3be]">Critério: {med.criterio}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {/* Seletores das Fichas A4 para o aluno */}
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'ficha-missao', label: 'Ficha da Missão Atual', icon: FileText },
                    { id: 'fichas-nivel', label: `Fichas do Nível (${nivel.nome})`, icon: Printer },
                    { id: 'manual-18', label: 'Manual (18 Secções)', icon: BookOpen },
                    { id: 'certificado', label: 'Certificado do Aluno', icon: Award },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const ativo = tipoDoc === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTipoDoc(item.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.82rem] font-semibold border cursor-pointer transition-colors ${
                        ativo
                          ? 'bg-[#007680] border-[#00a3ad] text-white'
                          : 'bg-[#1a262e] border-[#273844] text-[#eef5f7] hover:border-[#00a3ad]/60'
                      }`}
                    >
                      <Icon size={15} /> {item.label}
                    </button>
                  );
                })}
              </div>

              <PreVisualizacaoImpressaoA4 dados={dadosDoc} aoImprimir={aoImprimirDocumento} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
