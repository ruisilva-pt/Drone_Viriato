// Gestão do código anónimo do aluno, nível, código guardado, XP, medalhas, exportação e importação

import { MISSOES_FASE_1 } from './missoes';

const CHAVE_STORAGE = 'viriato_drone_progresso_v1';

const ANIMAIS_CODIGO = [
  'Coruja',
  'Falcão',
  'Lince',
  'Águia',
  'Lobo',
  'Raposa',
  'Garça',
  'Golfinho',
  'Andorinha',
  'Cegonha',
];

export type ModoEditor = 'blocos' | 'blocos-python' | 'python';

export interface NivelEnsino {
  id: string;
  nome: string;
  modo: ModoEditor;
  descricao: string;
}

export interface ProgressoMissao {
  estrelas?: number;
  tentativas?: number;
  concluida?: boolean;
  codigoPython?: string;
  estadoBlocos?: Record<string, unknown>;
  estadoBlocosPre?: Record<string, unknown>;
}

export interface EstadoProgresso {
  codigoAluno: string;
  nomeAluno?: string;
  consentimentoNome?: boolean;
  turma?: string;
  nivelId: string;
  xp: number;
  somAtivo: boolean;
  escalaTexto: number;
  missoes: Record<string, ProgressoMissao>;
}

export interface MedalhaViriato {
  id: string;
  titulo: string;
  descricao: string;
  criterio: string;
  cor: string;
  verificar: (progresso: EstadoProgresso) => boolean;
}

export interface PatentePiloto {
  titulo: string;
  minXp: number;
  proximoXp: number | null;
  percentagem: number;
}

export interface ResumoProgresso {
  missoesConcluidas: number;
  totalMissoes: number;
  estrelasTotais: number;
  estrelasMaximas: number;
  medalhasDesbloqueadas: MedalhaViriato[];
  patente: PatentePiloto;
}

export const NIVEIS_ENSINO: NivelEnsino[] = [
  {
    id: 'pre-escolar',
    nome: 'Pré-escolar',
    modo: 'blocos',
    descricao: 'Blocos grandes com figuras e setas para quem ainda não sabe ler.',
  },
  {
    id: '1-ciclo',
    nome: '1.º Ciclo',
    modo: 'blocos',
    descricao: 'Blocos ao estilo do Scratch para os primeiros voos.',
  },
  {
    id: '2-ciclo',
    nome: '2.º Ciclo',
    modo: 'blocos',
    descricao: 'Blocos com ciclos e sensores do drone.',
  },
  {
    id: '3-ciclo',
    nome: '3.º Ciclo',
    modo: 'blocos-python',
    descricao: 'Monta blocos e vê o código Python a aparecer em direto.',
  },
  {
    id: 'secundario',
    nome: 'Secundário',
    modo: 'python',
    descricao: 'Programação direta em Python com controlo total.',
  },
  {
    id: 'superior',
    nome: 'Ensino Superior',
    modo: 'python',
    descricao: 'Programação avançada em Python e algoritmos de voo.',
  },
];

const PATENTES_XP: Array<{ titulo: string; minXp: number }> = [
  { titulo: 'Cadete Viriato', minXp: 0 },
  { titulo: 'Explorador Aéreo', minXp: 250 },
  { titulo: 'Piloto Júnior', minXp: 650 },
  { titulo: 'Piloto de Visão e Térmica', minXp: 1300 },
  { titulo: 'Comandante do Rossio', minXp: 2200 },
  { titulo: 'Instrutor Mestre Viriato', minXp: 3100 },
];

export function calcularPatenteXp(xp: number): PatentePiloto {
  let atual = PATENTES_XP[0];
  let proxima: { titulo: string; minXp: number } | null = PATENTES_XP[1];
  for (let i = 0; i < PATENTES_XP.length; i++) {
    if (xp >= PATENTES_XP[i].minXp) {
      atual = PATENTES_XP[i];
      proxima = PATENTES_XP[i + 1] || null;
    }
  }
  if (!proxima) {
    return { titulo: atual.titulo, minXp: atual.minXp, proximoXp: null, percentagem: 100 };
  }
  const intervalo = Math.max(1, proxima.minXp - atual.minXp);
  const pct = Math.max(0, Math.min(100, Math.round(((xp - atual.minXp) / intervalo) * 100)));
  return {
    titulo: atual.titulo,
    minXp: atual.minXp,
    proximoXp: proxima.minXp,
    percentagem: pct,
  };
}

const concluida = (p: EstadoProgresso, id: string) => Boolean(p.missoes[id]?.concluida);
const contarIntervalo = (p: EstadoProgresso, inicio: number, fim: number) => {
  let c = 0;
  for (let n = inicio; n <= fim; n++) {
    if (concluida(p, `missao-${n}`)) c += 1;
  }
  return c;
};

export const MEDALHAS_VIRIATO: MedalhaViriato[] = [
  {
    id: 'primeiro-voo',
    titulo: 'Asas Viriato',
    descricao: 'Descolaste e aterraste em segurança na primeira missão.',
    criterio: 'Concluir a Missão 1',
    cor: '#79c4a3',
    verificar: (p) => concluida(p, 'missao-1'),
  },
  {
    id: 'arquiteto-ciclos',
    titulo: 'Arquiteto de Ciclos',
    descricao: 'Dominaste as repetições para desenhar o quadrado perfeito.',
    criterio: 'Concluir a Missão 3',
    cor: '#00a3ad',
    verificar: (p) => concluida(p, 'missao-3'),
  },
  {
    id: 'mestre-treino',
    titulo: 'Mestre da Pista de Treino',
    descricao: 'Completaste toda a Fase 1 (Missões 1 a 4).',
    criterio: 'Concluir as Missões 1 a 4',
    cor: '#feca1d',
    verificar: (p) => contarIntervalo(p, 1, 4) === 4,
  },
  {
    id: 'olho-aguia',
    titulo: 'Olho de Águia',
    descricao: 'Inspecionaste marcadores, veículos e obstáculos por visão.',
    criterio: 'Concluir as Missões 5, 6 e 7',
    cor: '#38bdf8',
    verificar: (p) => contarIntervalo(p, 5, 7) === 3,
  },
  {
    id: 'detetive-termico',
    titulo: 'Detetive Térmico',
    descricao: 'Localizaste focos de calor e pessoas com a câmara térmica.',
    criterio: 'Concluir pelo menos 3 missões térmicas (8 a 11)',
    cor: '#f57b20',
    verificar: (p) => contarIntervalo(p, 8, 11) >= 3,
  },
  {
    id: 'caca-falsos-alarmes',
    titulo: 'Guardião da Verdade',
    descricao: 'Distinguiste reflexos metálicos frios de perigos reais.',
    criterio: 'Concluir a Missão 12 ou a Missão 13',
    cor: '#94a3b8',
    verificar: (p) => concluida(p, 'missao-12') || concluida(p, 'missao-13'),
  },
  {
    id: 'operacao-noturna',
    titulo: 'Comandante Noturno',
    descricao: 'Concluíste com êxito a operação completa sob nevoeiro noturno.',
    criterio: 'Concluir a Missão 18',
    cor: '#a78bfa',
    verificar: (p) => concluida(p, 'missao-18'),
  },
  {
    id: 'guardiao-rossio',
    titulo: 'Guardião do Rossio de Viseu',
    descricao: 'Completaste as 4 missões históricas no Rossio sem colisões graves.',
    criterio: 'Concluir as Missões 19 a 22',
    cor: '#22c55e',
    verificar: (p) => contarIntervalo(p, 19, 22) === 4,
  },
  {
    id: 'maestro-enxame',
    titulo: 'Maestro do Enxame LOD',
    descricao: 'Coreografaste um espetáculo noturno com enxame de drones.',
    criterio: 'Concluir a Missão 23',
    cor: '#c084fc',
    verificar: (p) => concluida(p, 'missao-23'),
  },
  {
    id: 'constelacao-30',
    titulo: 'Constelação de Estrelas',
    descricao: 'Acumulaste pelo menos 30 estrelas em missões oficiais.',
    criterio: 'Obter 30 estrelas no total',
    cor: '#feca1d',
    verificar: (p) =>
      Object.values(p.missoes).reduce((acc, m) => acc + (m.estrelas || 0), 0) >= 30,
  },
  {
    id: 'excelencia-viriato',
    titulo: 'Piloto de Excelência Viriato',
    descricao: 'Concluíste todas as 23 missões do Simulador Drone Viriato!',
    criterio: 'Concluir todas as 23 missões',
    cor: '#f57b20',
    verificar: (p) => contarIntervalo(p, 1, 23) === 23,
  },
];

export function avaliarMedalhas(progresso: EstadoProgresso): MedalhaViriato[] {
  return MEDALHAS_VIRIATO.filter((m) => m.verificar(progresso));
}

export function calcularResumoProgresso(progresso: EstadoProgresso): ResumoProgresso {
  const missoesOficiais = MISSOES_FASE_1.filter((m) => !m.modoLivre);
  const missoesConcluidas = missoesOficiais.filter(
    (m) => Boolean(progresso.missoes[m.id]?.concluida)
  ).length;
  const estrelasTotais = missoesOficiais.reduce(
    (acc, m) => acc + (progresso.missoes[m.id]?.estrelas || 0),
    0
  );
  return {
    missoesConcluidas,
    totalMissoes: missoesOficiais.length,
    estrelasTotais,
    estrelasMaximas: missoesOficiais.length * 3,
    medalhasDesbloqueadas: avaliarMedalhas(progresso),
    patente: calcularPatenteXp(progresso.xp || 0),
  };
}

function gerarCodigoAluno(): string {
  const animal = ANIMAIS_CODIGO[Math.floor(Math.random() * ANIMAIS_CODIGO.length)];
  const numero = Math.floor(10 + Math.random() * 89);
  return `${animal}-${numero}`;
}

export function obterEstadoInicial(): EstadoProgresso {
  try {
    const bruto = localStorage.getItem(CHAVE_STORAGE);
    if (bruto) {
      const dados = JSON.parse(bruto) as Partial<EstadoProgresso>;
      if (dados && dados.codigoAluno) {
        return {
          codigoAluno: dados.codigoAluno,
          nomeAluno:
            dados.consentimentoNome && typeof dados.nomeAluno === 'string' && dados.nomeAluno.trim()
              ? dados.nomeAluno.trim().slice(0, 40)
              : undefined,
          consentimentoNome: Boolean(dados.consentimentoNome && dados.nomeAluno?.trim()),
          turma: typeof dados.turma === 'string' ? dados.turma.trim().slice(0, 30) : undefined,
          nivelId: dados.nivelId || '2-ciclo',
          xp: typeof dados.xp === 'number' ? dados.xp : 0,
          somAtivo: typeof dados.somAtivo === 'boolean' ? dados.somAtivo : true,
          escalaTexto: typeof dados.escalaTexto === 'number' ? dados.escalaTexto : 1,
          missoes: dados.missoes || {},
        };
      }
    }
  } catch {
    // Ignora erros de leitura do localStorage
  }

  const novo: EstadoProgresso = {
    codigoAluno: gerarCodigoAluno(),
    nivelId: '2-ciclo',
    xp: 0,
    somAtivo: true,
    escalaTexto: 1,
    missoes: {},
  };
  guardarEstado(novo);
  return novo;
}

export function guardarEstado(estado: EstadoProgresso): void {
  try {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(estado));
  } catch {
    // Ignora caso o armazenamento esteja cheio ou bloqueado
  }
}

export function obterNivelPorId(nivelId: string): NivelEnsino {
  return NIVEIS_ENSINO.find((n) => n.id === nivelId) || NIVEIS_ENSINO[2];
}

function escaparCsv(valor: unknown): string {
  const s = String(valor ?? '');
  if (/[;"\n\r,]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportarProgressoJSON(progresso: EstadoProgresso): string {
  const resumo = calcularResumoProgresso(progresso);
  return JSON.stringify(
    {
      formato: 'simulador-drone-viriato-progresso',
      versao: 5,
      exportadoEm: new Date().toISOString(),
      progresso,
      resumo: {
        patente: resumo.patente.titulo,
        missoesConcluidas: resumo.missoesConcluidas,
        totalMissoes: resumo.totalMissoes,
        estrelasTotais: resumo.estrelasTotais,
        medalhas: resumo.medalhasDesbloqueadas.map((m) => m.id),
      },
    },
    null,
    2
  );
}

export function exportarProgressoCSV(progresso: EstadoProgresso): string {
  const cabecalho = [
    'codigoAluno',
    'nomeAluno',
    'turma',
    'nivelId',
    'xp',
    'missaoId',
    'numero',
    'titulo',
    'concluida',
    'estrelas',
    'tentativas',
  ].join(';');

  const nome = progresso.consentimentoNome && progresso.nomeAluno ? progresso.nomeAluno : '';
  const linhas = MISSOES_FASE_1.filter((m) => !m.modoLivre).map((m) => {
    const reg = progresso.missoes[m.id] || {};
    return [
      escaparCsv(progresso.codigoAluno),
      escaparCsv(nome),
      escaparCsv(progresso.turma || ''),
      escaparCsv(progresso.nivelId),
      escaparCsv(progresso.xp),
      escaparCsv(m.id),
      escaparCsv(m.numero),
      escaparCsv(m.titulo),
      escaparCsv(reg.concluida ? 'Sim' : 'Não'),
      escaparCsv(reg.estrelas || 0),
      escaparCsv(reg.tentativas || 0),
    ].join(';');
  });

  return '\uFEFF' + [cabecalho, ...linhas].join('\n');
}

export function parsearLinhaCsv(linha: string, separador: string): string[] {
  const resultado: string[] = [];
  let atual = '';
  let emAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const ch = linha[i];
    if (ch === '"') {
      if (emAspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else {
        emAspas = !emAspas;
      }
    } else if (ch === separador && !emAspas) {
      resultado.push(atual.trim());
      atual = '';
    } else {
      atual += ch;
    }
  }
  resultado.push(atual.trim());
  return resultado;
}

export function importarProgressoJSON(texto: string, atual: EstadoProgresso): EstadoProgresso {
  const dados = JSON.parse(texto) as {
    progresso?: Partial<EstadoProgresso>;
    codigoAluno?: string;
    nivelId?: string;
    xp?: number;
    missoes?: Record<string, ProgressoMissao>;
    nomeAluno?: string;
    consentimentoNome?: boolean;
    turma?: string;
  };
  const origem = dados.progresso && typeof dados.progresso === 'object' ? dados.progresso : dados;
  if (!origem || typeof origem !== 'object' || (!origem.missoes && typeof origem.xp !== 'number')) {
    throw new Error('Ficheiro JSON de progresso inválido.');
  }

  return {
    ...atual,
    codigoAluno:
      typeof origem.codigoAluno === 'string' && origem.codigoAluno.trim()
        ? origem.codigoAluno.trim().slice(0, 40)
        : atual.codigoAluno,
    nomeAluno:
      origem.consentimentoNome && typeof origem.nomeAluno === 'string' && origem.nomeAluno.trim()
        ? origem.nomeAluno.trim().slice(0, 40)
        : atual.nomeAluno,
    consentimentoNome:
      typeof origem.consentimentoNome === 'boolean'
        ? origem.consentimentoNome
        : atual.consentimentoNome,
    turma: typeof origem.turma === 'string' ? origem.turma.trim().slice(0, 30) : atual.turma,
    nivelId:
      typeof origem.nivelId === 'string' && NIVEIS_ENSINO.some((n) => n.id === origem.nivelId)
        ? origem.nivelId
        : atual.nivelId,
    xp: typeof origem.xp === 'number' && origem.xp >= 0 ? Math.round(origem.xp) : atual.xp,
    missoes: origem.missoes && typeof origem.missoes === 'object' ? origem.missoes : atual.missoes,
  };
}

export function importarProgressoCSV(texto: string, atual: EstadoProgresso): EstadoProgresso {
  const limpo = texto.replace(/^\uFEFF/, '').trim();
  const linhas = limpo.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (linhas.length < 2) {
    throw new Error('Ficheiro CSV vazio ou sem registos.');
  }
  const sep = linhas[0].includes(';') ? ';' : ',';
  const cab = parsearLinhaCsv(linhas[0], sep).map((c) => c.toLowerCase());
  const idx = (nome: string) => cab.indexOf(nome.toLowerCase());

  const missoes: Record<string, ProgressoMissao> = { ...atual.missoes };
  let codigo = atual.codigoAluno;
  let nomeAluno = atual.nomeAluno;
  let consentimentoNome = atual.consentimentoNome;
  let turma = atual.turma;
  let nivelId = atual.nivelId;
  let xp = atual.xp;

  for (let i = 1; i < linhas.length; i++) {
    const cols = parsearLinhaCsv(linhas[i], sep);
    const get = (k: string) => {
      const pos = idx(k);
      return pos >= 0 ? cols[pos] || '' : '';
    };
    if (get('codigoAluno')) codigo = get('codigoAluno');
    if (get('nomeAluno')) {
      nomeAluno = get('nomeAluno');
      consentimentoNome = true;
    }
    if (get('turma')) turma = get('turma');
    if (get('nivelId') && NIVEIS_ENSINO.some((n) => n.id === get('nivelId'))) {
      nivelId = get('nivelId');
    }
    const xpVal = Number(get('xp'));
    if (Number.isFinite(xpVal) && xpVal >= 0) xp = xpVal;

    const mId = get('missaoId');
    if (mId) {
      const concl = /^(sim|true|1|yes)$/i.test(get('concluida'));
      const estr = Math.max(0, Math.min(3, Number(get('estrelas')) || 0));
      const tent = Math.max(0, Number(get('tentativas')) || 0);
      missoes[mId] = {
        ...(missoes[mId] || {}),
        concluida: concl,
        estrelas: estr,
        tentativas: tent,
      };
    }
  }

  return {
    ...atual,
    codigoAluno: codigo,
    nomeAluno,
    consentimentoNome,
    turma,
    nivelId,
    xp,
    missoes,
  };
}
