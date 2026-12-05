import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  GraduationCap,
  KeyRound,
  Lock,
  Play,
  Printer,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { Missao, MISSOES_FASE_1 } from '../missoes';
import { EstadoProgresso, NIVEIS_ENSINO, obterNivelPorId } from '../progresso';
import {
  alterarPinProfessor,
  calcularEstatisticasTurma,
  calcularHashCodigo,
  definirPrimeiroPinProfessor,
  DefinicoesProfessor,
  exportarTurmaCSV,
  exportarTurmaJSON,
  guardarDefinicoesProfessor,
  guardarTurma,
  importarTurmaFicheiro,
  limparTestesSolucoes,
  obterEstadoPinServidor,
  obterRelatoriosRecebidos,
  RegistoAlunoTurma,
  RelatorioRecebido,
  ResultadoTesteSolucao,
  sincronizarAlunoNaTurma,
  verificarPinProfessor,
} from '../professor';
import { SOLUCOES_PROFESSOR } from '../solucoesProfessor';
import {
  DadosImpressaoA4,
  PreVisualizacaoImpressaoA4,
  TipoDocumentoA4,
} from './DocumentosImpressaoA4';

interface ModalModoProfessorProps {
  aberto: boolean;
  desbloqueado: boolean;
  missaoAtual: Missao;
  progresso: EstadoProgresso;
  codigoAtual: string;
  definicoes: DefinicoesProfessor;
  turma: RegistoAlunoTurma[];
  testesSolucoes: Record<string, ResultadoTesteSolucao>;
  aTestarSolucaoId: string | null;
  progressoTesteLote: { atual: number; total: number } | null;
  tokenProfessor: string | null;
  aoDesbloquear: (token?: string) => void;
  aoBloquear: () => void;
  aoFechar: () => void;
  aoAtualizarDefinicoes: (novas: DefinicoesProfessor) => void;
  aoAtualizarTurma: (nova: RegistoAlunoTurma[]) => void;
  aoTestarSolucao: (missaoId: string, codigo: string) => Promise<void>;
  aoTestarTodasSolucoes: () => Promise<void>;
  aoCarregarSolucaoNo3D: (missaoId: string, codigo: string) => void;
  aoLimparTestes: () => void;
  aoReporProgressoAluno: () => void;
  aoImprimirDocumento: (dados: DadosImpressaoA4) => void;
}

type AbaProfessor = 'turma' | 'solucoes' | 'impressao' | 'definicoes';

function descarregarFicheiro(nome: string, conteudo: string, tipoMime: string) {
  const blob = new Blob([conteudo], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}

export function ModalModoProfessor({
  aberto,
  desbloqueado,
  missaoAtual,
  progresso,
  codigoAtual,
  definicoes,
  turma,
  testesSolucoes,
  aTestarSolucaoId,
  progressoTesteLote,
  tokenProfessor,
  aoDesbloquear,
  aoBloquear,
  aoFechar,
  aoAtualizarDefinicoes,
  aoAtualizarTurma,
  aoTestarSolucao,
  aoTestarTodasSolucoes,
  aoCarregarSolucaoNo3D,
  aoLimparTestes,
  aoReporProgressoAluno,
  aoImprimirDocumento,
}: ModalModoProfessorProps) {
  const [aba, setAba] = useState<AbaProfessor>('turma');
  const [pinInput, setPinInput] = useState('');
  const [primeiroPinInput, setPrimeiroPinInput] = useState('');
  const [confirmarPrimeiroPinInput, setConfirmarPrimeiroPinInput] = useState('');
  const [estadoPinServidor, setEstadoPinServidor] = useState<
    'a-verificar' | 'definido' | 'nao-definido'
  >('a-verificar');
  const [erroPin, setErroPin] = useState('');
  const [aValidarPin, setAValidarPin] = useState(false);

  // Turma & Relatórios
  const [avisoTurma, setAvisoTurma] = useState<string | null>(null);
  const [relatorios, setRelatorios] = useState<RelatorioRecebido[]>([]);
  const inputImportTurmaRef = useRef<HTMLInputElement | null>(null);

  // Soluções
  const [copiadaId, setCopiadaId] = useState<string | null>(null);
  const [solucaoExpandida, setSolucaoExpandida] = useState<string | null>('missao-1');

  // Impressão
  const [tipoDoc, setTipoDoc] = useState<TipoDocumentoA4>('ficha-missao');
  const [nivelImpressao, setNivelImpressao] = useState<string>(progresso.nivelId);

  // Definições
  const [formDefs, setFormDefs] = useState<DefinicoesProfessor>(definicoes);
  const [pinAtualInput, setPinAtualInput] = useState('');
  const [novoPinInput, setNovoPinInput] = useState('');
  const [confirmaPinInput, setConfirmaPinInput] = useState('');
  const [msgDefs, setMsgDefs] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  useEffect(() => {
    setFormDefs(definicoes);
  }, [definicoes]);

  useEffect(() => {
    setNivelImpressao(progresso.nivelId);
  }, [progresso.nivelId]);

  useEffect(() => {
    if (!aberto || desbloqueado) {
      setErroPin('');
      setPinInput('');
      setPrimeiroPinInput('');
      setConfirmarPrimeiroPinInput('');
      return;
    }

    let cancelado = false;
    setEstadoPinServidor('a-verificar');
    void obterEstadoPinServidor().then((estado) => {
      if (cancelado) return;
      if (estado) {
        setEstadoPinServidor(estado.pinConfigurado ? 'definido' : 'nao-definido');
      } else {
        setEstadoPinServidor(definicoes.pinHash ? 'definido' : 'nao-definido');
      }
    });

    return () => {
      cancelado = true;
    };
  }, [aberto, desbloqueado, definicoes.pinHash]);

  useEffect(() => {
    if (aberto && desbloqueado && aba === 'turma') {
      void obterRelatoriosRecebidos(tokenProfessor).then(setRelatorios);
    }
  }, [aberto, desbloqueado, aba, tokenProfessor]);

  if (!aberto) return null;

  const precisaDefinirPrimeiroPin =
    !definicoes.pinHash && estadoPinServidor === 'nao-definido';
  const aVerificarEstadoPin =
    !definicoes.pinHash && estadoPinServidor === 'a-verificar';

  const submeterPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAValidarPin(true);
    setErroPin('');
    try {
      const res = await verificarPinProfessor(pinInput);
      if (res.valido) {
        setPinInput('');
        aoDesbloquear(res.token);
      } else if (res.semPinDefinido) {
        setEstadoPinServidor('nao-definido');
        setErroPin('Ainda não existe PIN definido. Define um novo PIN para continuar.');
      } else {
        setErroPin(res.erro || 'PIN incorreto.');
      }
    } finally {
      setAValidarPin(false);
    }
  };

  const submeterPrimeiroPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (primeiroPinInput !== confirmarPrimeiroPinInput) {
      setErroPin('A confirmação do novo PIN não coincide.');
      return;
    }
    setAValidarPin(true);
    setErroPin('');
    try {
      const res = await definirPrimeiroPinProfessor(primeiroPinInput);
      if (res.ok) {
        if (res.defsAtualizadas) {
          aoAtualizarDefinicoes(res.defsAtualizadas);
        }
        setPrimeiroPinInput('');
        setConfirmarPrimeiroPinInput('');
        setEstadoPinServidor('definido');
        aoDesbloquear(res.token);
      } else {
        setErroPin(res.erro || 'Não foi possível definir o PIN.');
      }
    } finally {
      setAValidarPin(false);
    }
  };

  const aoImportarTurma = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const ficheiros = e.target.files;
    if (!ficheiros || ficheiros.length === 0) return;
    try {
      let lista = [...turma];
      for (const f of Array.from(ficheiros)) {
        const texto = await f.text();
        lista = importarTurmaFicheiro(f.name, texto, lista, progresso);
      }
      aoAtualizarTurma(lista);
      setAvisoTurma(`Importação concluída (${lista.length} aluno(s) na turma).`);
    } catch (err) {
      setAvisoTurma(
        err instanceof Error ? err.message : 'Não foi possível importar o ficheiro JSON/CSV.'
      );
    }
    e.target.value = '';
  };

  const statsTurma = calcularEstatisticasTurma(turma);
  const totalSolucoes = SOLUCOES_PROFESSOR.length;
  const solucoesAprovadas = SOLUCOES_PROFESSOR.filter((s) => {
    const r = testesSolucoes[s.missaoId];
    return r?.testada && r.aprovada && r.hashCodigo === calcularHashCodigo(s.codigoPython);
  }).length;

  const dadosImpressao: DadosImpressaoA4 = {
    tipo: tipoDoc,
    missao: missaoAtual,
    progresso: { ...progresso, nivelId: nivelImpressao },
    definicoes,
    turma,
    codigoAtual,
  };

  const guardarDefinicoes = (e: React.FormEvent) => {
    e.preventDefault();
    const atualizadas: DefinicoesProfessor = {
      ...definicoes,
      nomeEscola: formDefs.nomeEscola.trim() || definicoes.nomeEscola,
      nomeTurma: formDefs.nomeTurma.trim() || definicoes.nomeTurma,
      nomeProfessor: formDefs.nomeProfessor.trim() || definicoes.nomeProfessor,
      anoLetivo: formDefs.anoLetivo.trim() || definicoes.anoLetivo,
    };
    guardarDefinicoesProfessor(atualizadas);
    aoAtualizarDefinicoes(atualizadas);
    setMsgDefs({ tipo: 'ok', texto: 'Definições da escola e turma guardadas.' });
  };

  const submeterNovoPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (novoPinInput !== confirmaPinInput) {
      setMsgDefs({ tipo: 'erro', texto: 'A confirmação do novo PIN não coincide.' });
      return;
    }
    const res = await alterarPinProfessor(pinAtualInput, novoPinInput, tokenProfessor);
    if (res.ok) {
      if (res.defsAtualizadas) {
        aoAtualizarDefinicoes(res.defsAtualizadas);
      }
      setPinAtualInput('');
      setNovoPinInput('');
      setConfirmaPinInput('');
      setMsgDefs({ tipo: 'ok', texto: 'PIN do Modo Professor alterado com segurança.' });
    } else {
      setMsgDefs({ tipo: 'erro', texto: res.erro || 'Não foi possível alterar o PIN.' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modo-professor"
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      {!desbloqueado ? (
        <div className="bg-[#131c22] border border-[#273844] rounded-2xl max-w-[440px] w-full p-5 shadow-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-[#273844] pb-3 mb-4">
            <div className="flex items-center gap-2.5">
              {precisaDefinirPrimeiroPin ? (
                <KeyRound size={20} color="#FECA1D" />
              ) : (
                <Lock size={20} color="#FECA1D" />
              )}
              <div>
                <h2 id="titulo-modo-professor" className="m-0 text-[1.05rem] font-bold text-[#eef5f7]">
                  {precisaDefinirPrimeiroPin
                    ? 'Modo Professor — Definir PIN Inicial'
                    : 'Modo Professor — Acesso por PIN'}
                </h2>
                <p className="m-0 text-[0.78rem] text-[#9cb3be]">
                  {precisaDefinirPrimeiroPin
                    ? 'Primeira abertura: define um PIN privado de 4 a 10 dígitos numéricos.'
                    : 'Área reservada a docentes (Turma, Soluções, Impressão e Definições)'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar acesso professor"
              className="bg-[#1a262e] text-[#9cb3be] hover:text-[#eef5f7] border border-[#273844] rounded-lg p-1.5 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {aVerificarEstadoPin ? (
            <div className="py-6 text-center text-[0.86rem] text-[#9cb3be]">
              A verificar configuração de acesso do Modo Professor...
            </div>
          ) : precisaDefinirPrimeiroPin ? (
            <form onSubmit={submeterPrimeiroPin} className="space-y-3">
              <div className="text-[0.78rem] text-[#c7d6de] bg-[#1a262e] border border-[#273844] rounded-lg px-3 py-2">
                Ainda não existe nenhum PIN definido para este painel. Escolhe um PIN novo que só o(a) docente conheça.
              </div>

              <label className="block">
                <span className="text-[0.84rem] font-semibold text-[#eef5f7] block mb-1">
                  Novo PIN (4 a 10 dígitos)
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={primeiroPinInput}
                  onChange={(e) => {
                    setPrimeiroPinInput(e.target.value);
                    setErroPin('');
                  }}
                  placeholder="••••"
                  className="w-full bg-[#0c1216] border border-[#273844] focus:border-[#00a3ad] rounded-lg px-3.5 py-2.5 text-[1rem] text-[#eef5f7] tracking-[0.25em] outline-none"
                />
              </label>

              <label className="block">
                <span className="text-[0.84rem] font-semibold text-[#eef5f7] block mb-1">
                  Confirmar novo PIN
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  value={confirmarPrimeiroPinInput}
                  onChange={(e) => {
                    setConfirmarPrimeiroPinInput(e.target.value);
                    setErroPin('');
                  }}
                  placeholder="••••"
                  className="w-full bg-[#0c1216] border border-[#273844] focus:border-[#00a3ad] rounded-lg px-3.5 py-2.5 text-[1rem] text-[#eef5f7] tracking-[0.25em] outline-none"
                />
              </label>

              {erroPin && (
                <div role="alert" className="text-[0.82rem] text-[#ef4444]">
                  {erroPin}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={aoFechar}
                  className="bg-[#1a262e] text-[#eef5f7] border border-[#273844] rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={aValidarPin}
                  className="inline-flex items-center gap-1.5 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-lg px-4 py-2 text-[0.82rem] font-extrabold cursor-pointer"
                >
                  <ShieldCheck size={14} /> {aValidarPin ? 'A guardar...' : 'Definir PIN e Entrar'}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={submeterPin} className="space-y-3">
              <label className="block">
                <span className="text-[0.84rem] font-semibold text-[#eef5f7] block mb-1">
                  Introduz o PIN do professor
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setErroPin('');
                  }}
                  placeholder="••••"
                  className="w-full bg-[#0c1216] border border-[#273844] focus:border-[#00a3ad] rounded-lg px-3.5 py-2.5 text-[1rem] text-[#eef5f7] tracking-[0.25em] outline-none"
                />
              </label>

              {erroPin && (
                <div role="alert" className="text-[0.82rem] text-[#ef4444]">
                  {erroPin}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={aoFechar}
                  className="bg-[#1a262e] text-[#eef5f7] border border-[#273844] rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={aValidarPin}
                  className="inline-flex items-center gap-1.5 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-lg px-4 py-2 text-[0.82rem] font-extrabold cursor-pointer"
                >
                  <Unlock size={14} /> {aValidarPin ? 'A verificar...' : 'Desbloquear'}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="bg-[#131c22] border border-[#273844] rounded-2xl max-w-[1060px] w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
          {/* Cabeçalho do Modo Professor */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#273844]">
            <div className="flex items-center gap-2.5">
              <GraduationCap size={23} color="#79C4A3" />
              <div>
                <h2 id="titulo-modo-professor" className="m-0 text-[1.08rem] font-bold text-[#eef5f7]">
                  Modo Professor · {definicoes.nomeTurma}
                </h2>
                <div className="text-[0.78rem] text-[#9cb3be]">
                  {definicoes.nomeEscola} · {definicoes.nomeProfessor} · {definicoes.anoLetivo}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#0c1216] border border-[#273844] rounded-lg">
                {(
                  [
                    { id: 'turma', label: 'Turma', icon: Users },
                    { id: 'solucoes', label: 'Soluções', icon: FlaskConical },
                    { id: 'impressao', label: 'Impressão', icon: Printer },
                    { id: 'definicoes', label: 'Definições', icon: Settings },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setAba(t.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold rounded-md border-0 cursor-pointer transition-colors ${
                        aba === t.id
                          ? 'bg-[#007680] text-white'
                          : 'bg-transparent text-[#9cb3be] hover:text-[#eef5f7]'
                      }`}
                    >
                      <Icon size={14} /> {t.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={aoBloquear}
                title="Bloquear Modo Professor"
                className="inline-flex items-center gap-1 bg-[#1a262e] hover:border-[#f57b20]/60 text-[#feca1d] border border-[#273844] rounded-lg px-2.5 py-1.5 text-[0.78rem] font-semibold cursor-pointer"
              >
                <Lock size={13} /> Bloquear
              </button>

              <button
                type="button"
                onClick={aoFechar}
                aria-label="Fechar Modo Professor"
                className="bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#9cb3be] hover:text-[#eef5f7] border border-[#273844] rounded-lg p-1.5 cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Conteúdo dos Separadores */}
          <div className="p-5 overflow-y-auto space-y-4">
            {/* SEPARADOR 1: TURMA */}
            {aba === 'turma' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
                  <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3">
                    <div className="text-[0.76rem] text-[#9cb3be]">Alunos na turma</div>
                    <strong className="text-[1.4rem] text-[#eef5f7]">{statsTurma.totalAlunos}</strong>
                  </div>
                  <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3">
                    <div className="text-[0.76rem] text-[#9cb3be]">Média de XP</div>
                    <strong className="text-[1.4rem] text-[#00a3ad]">{statsTurma.mediaXp} XP</strong>
                  </div>
                  <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3">
                    <div className="text-[0.76rem] text-[#9cb3be]">Conclusão média</div>
                    <strong className="text-[1.4rem] text-[#79c4a3]">
                      {statsTurma.mediaConclusaoPct}%
                    </strong>
                  </div>
                  <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3">
                    <div className="text-[0.76rem] text-[#9cb3be]">Estrelas / Medalhas</div>
                    <strong className="text-[1.4rem] text-[#feca1d]">
                      {statsTurma.totalEstrelas}★ / {statsTurma.totalMedalhas}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1a262e] border border-[#273844] rounded-xl p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const nova = sincronizarAlunoNaTurma(progresso);
                        aoAtualizarTurma(nova);
                        setAvisoTurma('Aluno atual sincronizado na lista da turma.');
                      }}
                      className="inline-flex items-center gap-1.5 bg-[#007680] hover:bg-[#00a3ad] text-white border-0 rounded-lg px-3 py-1.5 text-[0.8rem] font-bold cursor-pointer"
                    >
                      <RefreshCw size={14} /> Sincronizar Aluno Atual
                    </button>

                    <input
                      ref={inputImportTurmaRef}
                      type="file"
                      multiple
                      accept=".json,.csv"
                      onChange={aoImportarTurma}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => inputImportTurmaRef.current?.click()}
                      className="inline-flex items-center gap-1.5 bg-[#0c1216] hover:border-[#00a3ad]/70 text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold cursor-pointer"
                    >
                      <Upload size={14} color="#00a3ad" /> Importar Alunos/Turma (JSON/CSV)
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        descarregarFicheiro(
                          `turma-${definicoes.nomeTurma.replace(/\s+/g, '-')}.json`,
                          exportarTurmaJSON(turma, definicoes),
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
                          `turma-${definicoes.nomeTurma.replace(/\s+/g, '-')}.csv`,
                          exportarTurmaCSV(turma),
                          'text/csv;charset=utf-8'
                        )
                      }
                      className="inline-flex items-center gap-1.5 bg-[#0c1216] hover:border-[#79c4a3]/70 text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-1.5 text-[0.8rem] font-semibold cursor-pointer"
                    >
                      <FileSpreadsheet size={14} color="#79c4a3" /> Exportar CSV
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        aoImprimirDocumento({
                          tipo: 'relatorio-turma',
                          missao: missaoAtual,
                          progresso,
                          definicoes,
                          turma,
                          codigoAtual,
                        })
                      }
                      className="inline-flex items-center gap-1.5 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-lg px-3 py-1.5 text-[0.8rem] font-extrabold cursor-pointer"
                    >
                      <Printer size={14} /> Imprimir Relatório A4
                    </button>
                  </div>
                </div>

                {avisoTurma && (
                  <div
                    role="status"
                    className="bg-[#79c4a3]/15 border border-[#79c4a3] rounded-lg px-3 py-2 text-[0.82rem] text-[#eef5f7]"
                  >
                    {avisoTurma}
                  </div>
                )}

                {/* Tabela de Alunos */}
                <div className="border border-[#273844] rounded-xl overflow-x-auto bg-[#0f161b]">
                  <table className="w-full border-collapse text-[0.82rem] tabular-nums">
                    <thead>
                      <tr className="bg-[#1a262e] text-left text-[#9cb3be]">
                        <th className="px-3 py-2 border-b border-[#273844]">Aluno / Código</th>
                        <th className="px-3 py-2 border-b border-[#273844]">Nível</th>
                        <th className="px-3 py-2 border-b border-[#273844] text-right">XP</th>
                        <th className="px-3 py-2 border-b border-[#273844] text-right">Missões</th>
                        <th className="px-3 py-2 border-b border-[#273844] text-right">Estrelas</th>
                        <th className="px-3 py-2 border-b border-[#273844] text-right">Medalhas</th>
                        <th className="px-3 py-2 border-b border-[#273844] text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {turma.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-3 py-5 text-center text-[#9cb3be]">
                            Nenhum aluno registado ainda. Usa "Sincronizar Aluno Atual" ou importa
                            ficheiros JSON/CSV dos alunos.
                          </td>
                        </tr>
                      ) : (
                        turma.map((a) => (
                          <tr key={a.codigoAluno} className="border-b border-[#273844]/60 last:border-b-0">
                            <td className="px-3 py-2">
                              <strong className="text-[#eef5f7]">
                                {a.nomeAluno ? `${a.nomeAluno} (${a.codigoAluno})` : a.codigoAluno}
                              </strong>
                            </td>
                            <td className="px-3 py-2 text-[#c7d6de]">
                              {obterNivelPorId(a.nivelId).nome}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-[#00a3ad]">
                              {a.xp}
                            </td>
                            <td className="px-3 py-2 text-right text-[#eef5f7]">
                              {a.missoesConcluidas}/{statsTurma.totalMissoes}
                            </td>
                            <td className="px-3 py-2 text-right text-[#feca1d]">
                              {a.estrelasTotal}★
                            </td>
                            <td className="px-3 py-2 text-right text-[#79c4a3]">
                              {a.medalhas?.length || 0}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  const nova = turma.filter((x) => x.codigoAluno !== a.codigoAluno);
                                  guardarTurma(nova);
                                  aoAtualizarTurma(nova);
                                }}
                                aria-label={`Remover ${a.codigoAluno}`}
                                className="bg-transparent border-0 text-[#ef4444] hover:opacity-80 cursor-pointer p-1"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Problemas Reportados */}
                <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3.5">
                  <h3 className="m-0 mb-2 text-[0.9rem] font-bold text-[#eef5f7]">
                    Problemas Reportados pelos Alunos ({relatorios.length})
                  </h3>
                  {relatorios.length === 0 ? (
                    <p className="m-0 text-[0.8rem] text-[#9cb3be]">
                      Ainda não foram recebidos relatórios nesta sessão.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[160px] overflow-y-auto">
                      {relatorios.map((r) => (
                        <div
                          key={r.id}
                          className="bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.8rem]"
                        >
                          <div className="flex justify-between text-[#feca1d] font-semibold">
                            <span>
                              {r.id} · {r.tipo} ({r.missaoId})
                            </span>
                            <span className="text-[#9cb3be] font-normal">
                              {r.identificacao} · {new Date(r.recebidoEm).toLocaleString('pt-PT')}
                            </span>
                          </div>
                          <p className="m-0 mt-1 text-[#eef5f7]">{r.descricao}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SEPARADOR 2: SOLUÇÕES (SÓ APARECEM COMO TESTADAS SE TIVEREM MESMO SIDO TESTADAS) */}
            {aba === 'solucoes' && (
              <div className="space-y-3">
                <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[0.9rem] font-bold text-[#eef5f7] tabular-nums">
                      Verificação Real das Soluções: {solucoesAprovadas} / {totalSolucoes} testadas e
                      aprovadas
                    </div>
                    <div className="text-[0.78rem] text-[#9cb3be]">
                      Nenhuma solução surge como testada sem execução real no motor do simulador e
                      confirmação de conclusão da missão.
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={Boolean(aTestarSolucaoId || progressoTesteLote)}
                      onClick={aoTestarTodasSolucoes}
                      className="inline-flex items-center gap-1.5 bg-[#f57b20] hover:bg-[#ff8d38] disabled:opacity-50 text-[#0c1216] border-0 rounded-lg px-3.5 py-2 text-[0.8rem] font-extrabold cursor-pointer"
                    >
                      <FlaskConical size={15} />{' '}
                      {progressoTesteLote
                        ? `A testar ${progressoTesteLote.atual}/${progressoTesteLote.total}...`
                        : 'Testar Todas as 23 Soluções'}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(aTestarSolucaoId || progressoTesteLote)}
                      onClick={() => {
                        limparTestesSolucoes();
                        aoLimparTestes();
                      }}
                      className="inline-flex items-center gap-1 bg-[#0c1216] text-[#9cb3be] hover:text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-2 text-[0.8rem] font-semibold cursor-pointer"
                    >
                      <Trash2 size={14} /> Limpar Testes
                    </button>
                  </div>
                </div>

                {progressoTesteLote && (
                  <div className="bg-[#0f161b] border border-[#273844] rounded-lg p-3">
                    <div className="flex justify-between text-[0.78rem] text-[#eef5f7] mb-1 tabular-nums">
                      <span>Execução real automática em curso...</span>
                      <span>
                        {progressoTesteLote.atual} / {progressoTesteLote.total}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-[#1a262e] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#f57b20] transition-all duration-200"
                        style={{
                          width: `${Math.round(
                            (progressoTesteLote.atual / Math.max(1, progressoTesteLote.total)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {SOLUCOES_PROFESSOR.map((sol) => {
                    const missao = MISSOES_FASE_1.find((m) => m.id === sol.missaoId);
                    if (!missao) return null;
                    const reg = testesSolucoes[sol.missaoId];
                    const hashAtual = calcularHashCodigo(sol.codigoPython);
                    const testadaValida = Boolean(reg && reg.testada && reg.hashCodigo === hashAtual);
                    const aprovada = Boolean(testadaValida && reg?.aprovada);
                    const falhou = Boolean(testadaValida && !reg?.aprovada);
                    const aTestarEsta = aTestarSolucaoId === sol.missaoId;
                    const aberta = solucaoExpandida === sol.missaoId;

                    return (
                      <div
                        key={sol.missaoId}
                        className="bg-[#1a262e] border border-[#273844] rounded-xl overflow-hidden"
                      >
                        <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSolucaoExpandida(aberta ? null : sol.missaoId)}
                            className="text-left bg-transparent border-0 p-0 cursor-pointer flex items-center gap-2.5"
                          >
                            <span className="text-[0.78rem] font-bold text-[#9cb3be] tabular-nums">
                              Fase {missao.fase || 1} · M{missao.numero}
                            </span>
                            <strong className="text-[0.88rem] text-[#eef5f7]">{missao.titulo}</strong>
                            {aprovada ? (
                              <span className="inline-flex items-center gap-1 text-[0.74rem] font-bold text-[#79c4a3]">
                                <CheckCircle2 size={14} /> Testada e aprovada ({reg.estrelas}★ ·{' '}
                                {(reg.duracaoMs / 1000).toFixed(1)}s)
                              </span>
                            ) : falhou ? (
                              <span className="inline-flex items-center gap-1 text-[0.74rem] font-bold text-[#ef4444]">
                                <AlertCircle size={14} /> Falhou no teste ({reg.erro || 'incompleta'})
                              </span>
                            ) : (
                              <span className="text-[0.74rem] text-[#9cb3be]">Não testada</span>
                            )}
                          </button>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(aTestarSolucaoId || progressoTesteLote)}
                              onClick={() => void aoTestarSolucao(sol.missaoId, sol.codigoPython)}
                              className="inline-flex items-center gap-1 bg-[#007680] hover:bg-[#00a3ad] disabled:opacity-50 text-white border-0 rounded-md px-2.5 py-1 text-[0.75rem] font-bold cursor-pointer"
                            >
                              <FlaskConical size={13} />{' '}
                              {aTestarEsta ? 'A testar...' : 'Testar (Motor Real)'}
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(aTestarSolucaoId || progressoTesteLote)}
                              onClick={() => aoCarregarSolucaoNo3D(sol.missaoId, sol.codigoPython)}
                              className="inline-flex items-center gap-1 bg-[#0c1216] hover:border-[#f57b20]/70 text-[#feca1d] border border-[#273844] rounded-md px-2.5 py-1 text-[0.75rem] font-semibold cursor-pointer"
                            >
                              <Play size={13} /> Voar no 3D
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await navigator.clipboard.writeText(sol.codigoPython);
                                setCopiadaId(sol.missaoId);
                                window.setTimeout(() => setCopiadaId(null), 1800);
                              }}
                              className="inline-flex items-center gap-1 bg-[#0c1216] text-[#eef5f7] border border-[#273844] rounded-md px-2.5 py-1 text-[0.75rem] cursor-pointer"
                            >
                              <ClipboardCopy size={13} />{' '}
                              {copiadaId === sol.missaoId ? 'Copiada' : 'Copiar'}
                            </button>
                          </div>
                        </div>

                        {aberta && (
                          <div className="px-3.5 pb-3 pt-1 border-t border-[#273844]/70 bg-[#0f161b] space-y-2">
                            <p className="m-0 text-[0.78rem] text-[#9cb3be]">
                              {sol.notasPedagogicas}
                            </p>
                            <pre className="m-0 bg-[#0b1116] border border-[#273844] rounded-lg p-2.5 font-mono-code text-[0.78rem] text-[#79c4a3] overflow-x-auto">
                              {sol.codigoPython.trim()}
                            </pre>
                            {testadaValida && reg && (
                              <div className="text-[0.72rem] text-[#9cb3be] tabular-nums">
                                Último teste real: {new Date(reg.testadaEm).toLocaleString('pt-PT')} ·
                                Motor: {reg.motor}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SEPARADOR 3: IMPRESSÃO A4 */}
            {aba === 'impressao' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'ficha-missao', label: 'Ficha da Missão Atual', icon: FileText },
                        { id: 'fichas-nivel', label: 'Fichas do Nível (Aluno)', icon: Printer },
                        { id: 'manual-18', label: 'Manual (18 Secções)', icon: BookOpen },
                        { id: 'certificado', label: 'Certificado', icon: Award },
                        { id: 'relatorio-turma', label: 'Relatório da Turma', icon: Users },
                      ] as const
                    ).map((doc) => {
                      const Icon = doc.icon;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setTipoDoc(doc.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[0.8rem] font-semibold border cursor-pointer transition-colors ${
                            tipoDoc === doc.id
                              ? 'bg-[#007680] border-[#00a3ad] text-white'
                              : 'bg-[#1a262e] border-[#273844] text-[#eef5f7] hover:border-[#00a3ad]/60'
                          }`}
                        >
                          <Icon size={14} /> {doc.label}
                        </button>
                      );
                    })}
                  </div>

                  {tipoDoc === 'fichas-nivel' && (
                    <select
                      aria-label="Selecionar nível para fichas A4"
                      value={nivelImpressao}
                      onChange={(e) => setNivelImpressao(e.target.value)}
                      className="bg-[#0c1216] text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1.5 text-[0.8rem] cursor-pointer"
                    >
                      {NIVEIS_ENSINO.map((n) => (
                        <option key={n.id} value={n.id}>
                          Nível: {n.nome}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <PreVisualizacaoImpressaoA4
                  dados={dadosImpressao}
                  aoImprimir={aoImprimirDocumento}
                />
              </div>
            )}

            {/* SEPARADOR 4: DEFINIÇÕES */}
            {aba === 'definicoes' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <form
                  onSubmit={guardarDefinicoes}
                  className="bg-[#1a262e] border border-[#273844] rounded-xl p-4 space-y-3"
                >
                  <h3 className="m-0 text-[0.95rem] font-bold text-[#eef5f7]">
                    Identificação da Escola e Turma (Cabeçalhos A4)
                  </h3>
                  <label className="block">
                    <span className="text-[0.8rem] text-[#9cb3be] block mb-1">Nome da escola</span>
                    <input
                      type="text"
                      value={formDefs.nomeEscola}
                      onChange={(e) => setFormDefs({ ...formDefs, nomeEscola: e.target.value })}
                      className="w-full bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.86rem] text-[#eef5f7]"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block">
                      <span className="text-[0.8rem] text-[#9cb3be] block mb-1">Turma</span>
                      <input
                        type="text"
                        value={formDefs.nomeTurma}
                        onChange={(e) => setFormDefs({ ...formDefs, nomeTurma: e.target.value })}
                        className="w-full bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.86rem] text-[#eef5f7]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[0.8rem] text-[#9cb3be] block mb-1">Ano letivo</span>
                      <input
                        type="text"
                        value={formDefs.anoLetivo}
                        onChange={(e) => setFormDefs({ ...formDefs, anoLetivo: e.target.value })}
                        className="w-full bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.86rem] text-[#eef5f7]"
                      />
                    </label>
                  </div>
                  <label className="block">
                    <span className="text-[0.8rem] text-[#9cb3be] block mb-1">
                      Nome do(a) professor(a)
                    </span>
                    <input
                      type="text"
                      value={formDefs.nomeProfessor}
                      onChange={(e) => setFormDefs({ ...formDefs, nomeProfessor: e.target.value })}
                      className="w-full bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.86rem] text-[#eef5f7]"
                    />
                  </label>
                  <button
                    type="submit"
                    className="bg-[#007680] hover:bg-[#00a3ad] text-white border-0 rounded-lg px-4 py-2 text-[0.82rem] font-bold cursor-pointer"
                  >
                    Guardar Definições
                  </button>
                </form>

                <div className="space-y-4">
                  <form
                    onSubmit={submeterNovoPin}
                    className="bg-[#1a262e] border border-[#273844] rounded-xl p-4 space-y-2.5"
                  >
                    <h3 className="m-0 text-[0.95rem] font-bold text-[#eef5f7] inline-flex items-center gap-1.5">
                      <KeyRound size={16} color="#FECA1D" /> Alterar PIN do Modo Professor
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        placeholder="PIN atual"
                        value={pinAtualInput}
                        onChange={(e) => setPinAtualInput(e.target.value)}
                        className="bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.84rem] text-[#eef5f7]"
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        placeholder="Novo PIN (4-10 dígitos)"
                        value={novoPinInput}
                        onChange={(e) => setNovoPinInput(e.target.value)}
                        className="bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.84rem] text-[#eef5f7]"
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        placeholder="Confirmar PIN"
                        value={confirmaPinInput}
                        onChange={(e) => setConfirmaPinInput(e.target.value)}
                        className="bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.84rem] text-[#eef5f7]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-lg px-4 py-2 text-[0.82rem] font-extrabold cursor-pointer"
                    >
                      <ShieldCheck size={14} /> Atualizar PIN
                    </button>
                  </form>

                  <div className="bg-[#1a262e] border border-[#273844] rounded-xl p-4 space-y-2.5">
                    <h3 className="m-0 text-[0.95rem] font-bold text-[#eef5f7]">
                      Manutenção e Reinício de Sessão
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          limparTestesSolucoes();
                          aoLimparTestes();
                          setMsgDefs({
                            tipo: 'ok',
                            texto: 'Registo de testes das soluções reiniciado.',
                          });
                        }}
                        className="bg-[#0c1216] text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-1.5 text-[0.8rem] cursor-pointer"
                      >
                        Limpar testes das soluções
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          guardarTurma([]);
                          aoAtualizarTurma([]);
                          setMsgDefs({ tipo: 'ok', texto: 'Lista da turma limpa.' });
                        }}
                        className="bg-[#0c1216] text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-1.5 text-[0.8rem] cursor-pointer"
                      >
                        Limpar turma
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          aoReporProgressoAluno();
                          setMsgDefs({
                            tipo: 'ok',
                            texto: 'XP, estrelas e medalhas do aluno atual repostos para 0.',
                          });
                        }}
                        className="bg-[#ef4444]/15 text-[#fecaca] border border-[#ef4444]/40 rounded-lg px-3 py-1.5 text-[0.8rem] cursor-pointer"
                      >
                        Repor progresso do aluno atual
                      </button>
                    </div>
                  </div>

                  {msgDefs && (
                    <div
                      role="status"
                      className={`rounded-lg px-3 py-2 text-[0.82rem] border ${
                        msgDefs.tipo === 'ok'
                          ? 'bg-[#79c4a3]/15 border-[#79c4a3] text-[#eef5f7]'
                          : 'bg-[#ef4444]/15 border-[#ef4444] text-[#fecaca]'
                      }`}
                    >
                      {msgDefs.texto}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
