// Gestão do Modo Professor: PIN, Turma, Soluções testadas (apenas após teste real), Relatórios e Definições

import { MISSOES_FASE_1 } from './missoes';
import {
  avaliarMedalhas,
  calcularResumoProgresso,
  EstadoProgresso,
  importarProgressoCSV,
  importarProgressoJSON,
  NIVEIS_ENSINO,
  parsearLinhaCsv,
  ProgressoMissao,
} from './progresso';

const CHAVE_DEFINICOES = 'viriato_prof_definicoes_v1';
const CHAVE_TURMA = 'viriato_prof_turma_v1';
const CHAVE_TESTES_SOLUCOES = 'viriato_prof_solucoes_testadas_v1';
const CHAVE_RELATORIOS_LOCAL = 'viriato_relatorios_professor_v1';

export interface DefinicoesProfessor {
  nomeEscola: string;
  nomeTurma: string;
  nomeProfessor: string;
  anoLetivo: string;
  pinHash?: string;
}

export interface RegistoAlunoTurma {
  codigoAluno: string;
  nomeAluno?: string;
  turma: string;
  nivelId: string;
  xp: number;
  estrelasTotal: number;
  missoesConcluidas: number;
  medalhas: string[];
  atualizadoEm: string;
  missoes?: Record<string, ProgressoMissao>;
}

export interface ResultadoTesteSolucao {
  missaoId: string;
  testada: true;
  aprovada: boolean;
  estrelas: number;
  duracaoMs: number;
  motor: string;
  testadaEm: string;
  hashCodigo: string;
  erro?: string;
}

export interface RelatorioRecebido {
  id: string;
  tipo: string;
  descricao: string;
  missaoId: string;
  nivelId: string;
  identificacao: string;
  recebidoEm: string;
}

export function calcularHashCodigo(texto: string): string {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export async function calcularSha256Hex(texto: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(texto);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `fnv:${calcularHashCodigo(texto)}`;
}

export function obterDefinicoesProfessor(): DefinicoesProfessor {
  const padrao: DefinicoesProfessor = {
    nomeEscola: 'Escola Secundária Viriato — Viseu',
    nomeTurma: 'Turma Viriato A',
    nomeProfessor: 'Prof. Rui Silva',
    anoLetivo: '2026/2027',
  };
  try {
    const bruto = localStorage.getItem(CHAVE_DEFINICOES);
    if (!bruto) return padrao;
    const dados = JSON.parse(bruto) as Partial<DefinicoesProfessor>;
    return {
      nomeEscola: typeof dados.nomeEscola === 'string' && dados.nomeEscola.trim() ? dados.nomeEscola : padrao.nomeEscola,
      nomeTurma: typeof dados.nomeTurma === 'string' && dados.nomeTurma.trim() ? dados.nomeTurma : padrao.nomeTurma,
      nomeProfessor:
        typeof dados.nomeProfessor === 'string' && dados.nomeProfessor.trim()
          ? dados.nomeProfessor
          : padrao.nomeProfessor,
      anoLetivo: typeof dados.anoLetivo === 'string' && dados.anoLetivo.trim() ? dados.anoLetivo : padrao.anoLetivo,
      pinHash: typeof dados.pinHash === 'string' ? dados.pinHash : undefined,
    };
  } catch {
    return padrao;
  }
}

export function guardarDefinicoesProfessor(defs: DefinicoesProfessor): void {
  try {
    localStorage.setItem(CHAVE_DEFINICOES, JSON.stringify(defs));
  } catch {
    // Ignorar falha de localStorage
  }
}

export async function obterEstadoPinServidor(): Promise<{
  pinConfigurado: boolean;
  origem: 'env' | 'definido' | 'nenhum';
} | null> {
  try {
    const resp = await fetch('/api/professor/estado-pin');
    if (!resp.ok) return null;
    const dados = (await resp.json()) as {
      pinConfigurado?: boolean;
      origem?: 'env' | 'definido' | 'nenhum';
    };
    return {
      pinConfigurado: Boolean(dados.pinConfigurado),
      origem: dados.origem || 'nenhum',
    };
  } catch {
    return null;
  }
}

export async function definirPrimeiroPinProfessor(novoPin: string): Promise<{
  ok: boolean;
  erro?: string;
  token?: string;
  defsAtualizadas?: DefinicoesProfessor;
}> {
  const limpo = novoPin.trim();
  if (!/^\d{4,10}$/.test(limpo)) {
    return { ok: false, erro: 'O novo PIN deve ter entre 4 e 10 dígitos numéricos.' };
  }

  let token: string | undefined;
  try {
    const resp = await fetch('/api/professor/definir-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ novoPin: limpo }),
    });
    if (resp.status === 409) {
      return { ok: false, erro: 'Já existe um PIN configurado. Introduz o PIN atual.' };
    }
    if (resp.ok) {
      const dados = (await resp.json()) as { token?: string };
      token = dados.token;
    }
  } catch {
    // Continua com hash local se o servidor estiver offline
  }

  const defs = obterDefinicoesProfessor();
  const pinHash = await calcularSha256Hex(`viriato-pin:${limpo}`);
  const defsAtualizadas: DefinicoesProfessor = { ...defs, pinHash };
  guardarDefinicoesProfessor(defsAtualizadas);
  return { ok: true, token, defsAtualizadas };
}

export async function verificarPinProfessor(pin: string): Promise<{
  valido: boolean;
  erro?: string;
  token?: string;
  semPinDefinido?: boolean;
}> {
  const limpo = pin.trim();
  if (!limpo) return { valido: false, erro: 'Introduz o PIN de professor.' };

  const defs = obterDefinicoesProfessor();

  try {
    const resp = await fetch('/api/professor/verificar-pin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: limpo }),
    });

    if (resp.status === 401) {
      return { valido: false, erro: 'PIN incorreto.' };
    }

    if (resp.ok) {
      const dados = (await resp.json()) as {
        valido?: boolean;
        token?: string;
        semPinDefinido?: boolean;
      };
      if (dados.valido) {
        if (!defs.pinHash) {
          const pinHash = await calcularSha256Hex(`viriato-pin:${limpo}`);
          guardarDefinicoesProfessor({ ...defs, pinHash });
        }
        return { valido: true, token: dados.token };
      }

      if (dados.semPinDefinido) {
        if (defs.pinHash) {
          const hashInserido = await calcularSha256Hex(`viriato-pin:${limpo}`);
          if (hashInserido === defs.pinHash) {
            // Sincronizar o PIN previamente escolhido pelo docente após reinício do servidor
            try {
              const reclamar = await fetch('/api/professor/definir-pin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ novoPin: limpo }),
              });
              if (reclamar.ok) {
                const d = (await reclamar.json()) as { token?: string };
                return { valido: true, token: d.token };
              }
            } catch {
              // Ignora erro de sincronização
            }
            return { valido: true };
          }
          return { valido: false, erro: 'PIN incorreto.' };
        }
        return {
          valido: false,
          semPinDefinido: true,
          erro: 'Ainda não foi definido nenhum PIN para o Modo Professor.',
        };
      }
      return { valido: false, erro: 'PIN incorreto.' };
    }
  } catch {
    // Fallback offline usando apenas o hash previamente definido pelo professor
  }

  if (defs.pinHash) {
    const hashInserido = await calcularSha256Hex(`viriato-pin:${limpo}`);
    if (hashInserido === defs.pinHash) {
      return { valido: true };
    }
    return { valido: false, erro: 'PIN incorreto.' };
  }

  return {
    valido: false,
    semPinDefinido: true,
    erro: 'Ainda não foi definido nenhum PIN para o Modo Professor.',
  };
}

export async function alterarPinProfessor(
  pinAtual: string,
  novoPin: string,
  token?: string | null
): Promise<{ ok: boolean; erro?: string; defsAtualizadas?: DefinicoesProfessor }> {
  const limpoNovo = novoPin.trim();
  if (!/^\d{4,10}$/.test(limpoNovo)) {
    return { ok: false, erro: 'O novo PIN deve ter entre 4 e 10 dígitos numéricos.' };
  }

  const verif = await verificarPinProfessor(pinAtual);
  if (!verif.valido) {
    return { ok: false, erro: verif.erro || 'PIN atual incorreto.' };
  }

  const tokenUso = token || verif.token;
  try {
    const resp = await fetch('/api/professor/alterar-pin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(tokenUso ? { Authorization: `Bearer ${tokenUso}` } : {}),
      },
      body: JSON.stringify({ pinAtual: pinAtual.trim(), novoPin: limpoNovo }),
    });
    if (!resp.ok && resp.status !== 404) {
      const dados = (await resp.json().catch(() => ({}))) as { erro?: string };
      return { ok: false, erro: dados.erro || 'Não foi possível atualizar o PIN no servidor.' };
    }
  } catch {
    // Atualiza localmente se offline
  }

  const defs = obterDefinicoesProfessor();
  const pinHash = await calcularSha256Hex(`viriato-pin:${limpoNovo}`);
  const defsAtualizadas: DefinicoesProfessor = { ...defs, pinHash };
  guardarDefinicoesProfessor(defsAtualizadas);
  return { ok: true, defsAtualizadas };
}

export function obterTurma(): RegistoAlunoTurma[] {
  try {
    const bruto = localStorage.getItem(CHAVE_TURMA);
    if (!bruto) return [];
    const lista = JSON.parse(bruto);
    return Array.isArray(lista) ? (lista as RegistoAlunoTurma[]) : [];
  } catch {
    return [];
  }
}

export function guardarTurma(turma: RegistoAlunoTurma[]): void {
  try {
    localStorage.setItem(CHAVE_TURMA, JSON.stringify(turma));
  } catch {
    // Ignorar erro de localStorage
  }
}

export function progressoParaRegistoTurma(
  progresso: EstadoProgresso,
  turmaPadrao: string
): RegistoAlunoTurma {
  const resumo = calcularResumoProgresso(progresso);
  return {
    codigoAluno: progresso.codigoAluno,
    nomeAluno:
      progresso.consentimentoNome && progresso.nomeAluno ? progresso.nomeAluno : undefined,
    turma: progresso.turma || turmaPadrao,
    nivelId: progresso.nivelId,
    xp: progresso.xp || 0,
    estrelasTotal: resumo.estrelasTotais,
    missoesConcluidas: resumo.missoesConcluidas,
    medalhas: resumo.medalhasDesbloqueadas.map((m) => m.id),
    atualizadoEm: new Date().toISOString(),
    missoes: progresso.missoes,
  };
}

export function sincronizarAlunoNaTurma(progresso: EstadoProgresso): RegistoAlunoTurma[] {
  const defs = obterDefinicoesProfessor();
  const reg = progressoParaRegistoTurma(progresso, defs.nomeTurma);
  const lista = obterTurma();
  const idx = lista.findIndex((a) => a.codigoAluno === reg.codigoAluno);
  const nova = [...lista];
  if (idx >= 0) {
    nova[idx] = reg;
  } else {
    nova.unshift(reg);
  }
  guardarTurma(nova);
  return nova;
}

export function exportarTurmaJSON(turma: RegistoAlunoTurma[], defs: DefinicoesProfessor): string {
  return JSON.stringify(
    {
      formato: 'simulador-drone-viriato-turma',
      versao: 5,
      exportadoEm: new Date().toISOString(),
      definicoes: {
        nomeEscola: defs.nomeEscola,
        nomeTurma: defs.nomeTurma,
        nomeProfessor: defs.nomeProfessor,
        anoLetivo: defs.anoLetivo,
      },
      alunos: turma,
    },
    null,
    2
  );
}

function escaparCsv(valor: unknown): string {
  const s = String(valor ?? '');
  if (/[;"\n\r,]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportarTurmaCSV(turma: RegistoAlunoTurma[]): string {
  const cabecalho = [
    'codigoAluno',
    'nomeAluno',
    'turma',
    'nivelId',
    'xp',
    'missoesConcluidas',
    'estrelasTotal',
    'medalhas',
    'atualizadoEm',
  ].join(';');

  const linhas = turma.map((a) =>
    [
      escaparCsv(a.codigoAluno),
      escaparCsv(a.nomeAluno || ''),
      escaparCsv(a.turma),
      escaparCsv(a.nivelId),
      escaparCsv(a.xp),
      escaparCsv(a.missoesConcluidas),
      escaparCsv(a.estrelasTotal),
      escaparCsv(a.medalhas.join(', ')),
      escaparCsv(a.atualizadoEm),
    ].join(';')
  );

  return '\uFEFF' + [cabecalho, ...linhas].join('\n');
}

export function importarTurmaFicheiro(
  nomeFicheiro: string,
  conteudo: string,
  turmaAtual: RegistoAlunoTurma[],
  progressoBase: EstadoProgresso
): RegistoAlunoTurma[] {
  const defs = obterDefinicoesProfessor();
  const mapa = new Map<string, RegistoAlunoTurma>();
  turmaAtual.forEach((a) => mapa.set(a.codigoAluno, a));

  if (nomeFicheiro.toLowerCase().endsWith('.json')) {
    const dados = JSON.parse(conteudo) as {
      formato?: string;
      alunos?: RegistoAlunoTurma[];
      progresso?: EstadoProgresso;
    };

    if (Array.isArray(dados.alunos)) {
      for (const a of dados.alunos) {
        if (!a || !a.codigoAluno) continue;
        mapa.set(a.codigoAluno, {
          codigoAluno: String(a.codigoAluno),
          nomeAluno: typeof a.nomeAluno === 'string' && a.nomeAluno ? a.nomeAluno : undefined,
          turma: typeof a.turma === 'string' && a.turma ? a.turma : defs.nomeTurma,
          nivelId: typeof a.nivelId === 'string' ? a.nivelId : '2-ciclo',
          xp: Number(a.xp) || 0,
          estrelasTotal: Number(a.estrelasTotal) || 0,
          missoesConcluidas: Number(a.missoesConcluidas) || 0,
          medalhas: Array.isArray(a.medalhas) ? a.medalhas : [],
          atualizadoEm: a.atualizadoEm || new Date().toISOString(),
          missoes: a.missoes,
        });
      }
      const res = Array.from(mapa.values());
      guardarTurma(res);
      return res;
    }

    // Ficheiro JSON individual exportado por um aluno
    const progAluno = importarProgressoJSON(conteudo, {
      ...progressoBase,
      codigoAluno: 'Aluno',
      nomeAluno: undefined,
      consentimentoNome: false,
      missoes: {},
      xp: 0,
    });
    const reg = progressoParaRegistoTurma(progAluno, defs.nomeTurma);
    mapa.set(reg.codigoAluno, reg);
    const res = Array.from(mapa.values());
    guardarTurma(res);
    return res;
  }

  // CSV: suporta tanto CSV de turma como CSV individual de aluno
  const limpo = conteudo.replace(/^\uFEFF/, '').trim();
  const linhas = limpo.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (linhas.length < 2) throw new Error('Ficheiro CSV inválido ou vazio.');

  const sep = linhas[0].includes(';') ? ';' : ',';
  const cab = parsearLinhaCsv(linhas[0], sep).map((c) => c.toLowerCase());

  if (cab.includes('missaoid')) {
    const progAluno = importarProgressoCSV(conteudo, {
      ...progressoBase,
      codigoAluno: 'Aluno',
      nomeAluno: undefined,
      consentimentoNome: false,
      missoes: {},
      xp: 0,
    });
    const reg = progressoParaRegistoTurma(progAluno, defs.nomeTurma);
    mapa.set(reg.codigoAluno, reg);
  } else {
    const idx = (k: string) => cab.indexOf(k.toLowerCase());
    for (let i = 1; i < linhas.length; i++) {
      const cols = parsearLinhaCsv(linhas[i], sep);
      const get = (k: string) => {
        const p = idx(k);
        return p >= 0 ? cols[p] || '' : '';
      };
      const codigo = get('codigoAluno');
      if (!codigo) continue;
      const nivelRaw = get('nivelId');
      const nivelValido = NIVEIS_ENSINO.some((n) => n.id === nivelRaw) ? nivelRaw : '2-ciclo';
      const medalhasRaw = get('medalhas')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      mapa.set(codigo, {
        codigoAluno: codigo,
        nomeAluno: get('nomeAluno') || undefined,
        turma: get('turma') || defs.nomeTurma,
        nivelId: nivelValido,
        xp: Math.max(0, Number(get('xp')) || 0),
        missoesConcluidas: Math.max(0, Number(get('missoesConcluidas')) || 0),
        estrelasTotal: Math.max(0, Number(get('estrelasTotal')) || 0),
        medalhas: medalhasRaw,
        atualizadoEm: get('atualizadoEm') || new Date().toISOString(),
      });
    }
  }

  const res = Array.from(mapa.values());
  guardarTurma(res);
  return res;
}

export function obterTestesSolucoes(): Record<string, ResultadoTesteSolucao> {
  try {
    const bruto = localStorage.getItem(CHAVE_TESTES_SOLUCOES);
    if (!bruto) return {};
    const dados = JSON.parse(bruto) as Record<string, ResultadoTesteSolucao>;
    return dados && typeof dados === 'object' ? dados : {};
  } catch {
    return {};
  }
}

export function guardarTesteSolucao(resultado: ResultadoTesteSolucao): Record<string, ResultadoTesteSolucao> {
  const atual = obterTestesSolucoes();
  const proximo = { ...atual, [resultado.missaoId]: resultado };
  try {
    localStorage.setItem(CHAVE_TESTES_SOLUCOES, JSON.stringify(proximo));
  } catch {
    // Ignorar falha de localStorage
  }
  return proximo;
}

export function limparTestesSolucoes(): void {
  try {
    localStorage.removeItem(CHAVE_TESTES_SOLUCOES);
  } catch {
    // Ignorar falha de localStorage
  }
}

export async function obterRelatoriosRecebidos(token?: string | null): Promise<RelatorioRecebido[]> {
  const mapa = new Map<string, RelatorioRecebido>();
  try {
    const locais = JSON.parse(localStorage.getItem(CHAVE_RELATORIOS_LOCAL) || '[]') as RelatorioRecebido[];
    if (Array.isArray(locais)) {
      locais.forEach((r) => {
        if (r && r.id) mapa.set(r.id, r);
      });
    }
  } catch {
    // Ignorar falha local
  }

  try {
    const resp = await fetch('/api/professor/relatorios', {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (resp.ok) {
      const dados = (await resp.json()) as { relatorios?: RelatorioRecebido[] };
      if (Array.isArray(dados.relatorios)) {
        dados.relatorios.forEach((r) => {
          if (r && r.id) mapa.set(r.id, r);
        });
      }
    }
  } catch {
    // Ignorar se offline
  }

  return Array.from(mapa.values()).sort((a, b) =>
    (b.recebidoEm || '').localeCompare(a.recebidoEm || '')
  );
}

export function calcularEstatisticasTurma(turma: RegistoAlunoTurma[]) {
  const totalAlunos = turma.length;
  const totalMissoes = MISSOES_FASE_1.filter((m) => !m.modoLivre).length;
  if (totalAlunos === 0) {
    return {
      totalAlunos: 0,
      mediaXp: 0,
      mediaConclusaoPct: 0,
      totalEstrelas: 0,
      totalMedalhas: 0,
      totalMissoes,
    };
  }
  const somaXp = turma.reduce((acc, a) => acc + (a.xp || 0), 0);
  const somaConcl = turma.reduce((acc, a) => acc + (a.missoesConcluidas || 0), 0);
  const totalEstrelas = turma.reduce((acc, a) => acc + (a.estrelasTotal || 0), 0);
  const totalMedalhas = turma.reduce((acc, a) => acc + (a.medalhas?.length || 0), 0);
  return {
    totalAlunos,
    mediaXp: Math.round(somaXp / totalAlunos),
    mediaConclusaoPct: Math.round((somaConcl / (totalAlunos * totalMissoes)) * 100),
    totalEstrelas,
    totalMedalhas,
    totalMissoes,
  };
}

export { avaliarMedalhas };
