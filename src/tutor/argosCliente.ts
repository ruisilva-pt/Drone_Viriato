import {
  aplicarRegraCodigoMinimo,
  filtrarDadosPessoais,
  filtrarSolucao,
  responderComRegrasLocais,
} from './filtrosArgos';

export type OrigemRespostaArgos = 'gemini-principal' | 'gemini-leve' | 'regras-locais';

export interface PedidoArgos {
  mensagem: string;
  missaoId: string;
  missaoTitulo: string;
  missaoObjetivo: string;
  nivelId: string;
  grauPista: 1 | 2 | 3;
  codigoAtual: string;
  estadoTarefas: boolean[];
  historico: Array<{ papel: 'aluno' | 'argos'; texto: string }>;
}

export interface RespostaArgos {
  resposta: string;
  origem: OrigemRespostaArgos;
  modelo: string;
  fallbackUsado: boolean;
  solucaoFiltrada: boolean;
  dadosFiltrados: string[];
}

export interface PedidoRelatorioProfessor {
  tipo: string;
  descricao: string;
  missaoId: string;
  nivelId: string;
  identificacao: string;
  codigoSnippet?: string;
}

export interface RespostaRelatorioProfessor {
  ok: boolean;
  id: string;
  recebidoEm: string;
  dadosFiltrados: string[];
  guardadoLocalmente?: boolean;
}

const CHAVE_RELATORIOS_LOCAL = 'viriato_relatorios_professor_v1';

export async function perguntarAoArgos(pedido: PedidoArgos): Promise<RespostaArgos> {
  // 1. Filtrar dados pessoais no navegador ANTES de enviar para o servidor
  const msgLimpa = filtrarDadosPessoais(pedido.mensagem);
  const codigoLimpo = filtrarDadosPessoais(pedido.codigoAtual);
  const dadosFiltradosLocal = Array.from(
    new Set([...msgLimpa.dadosRemovidos, ...codigoLimpo.dadosRemovidos])
  );

  const historicoLimpo = pedido.historico.slice(-6).map((t) => ({
    papel: t.papel,
    texto: filtrarDadosPessoais(t.texto).textoLimpo,
  }));

  const controlador = new AbortController();
  const timeoutId = window.setTimeout(() => controlador.abort(), 16000);

  try {
    const resp = await fetch('/api/argos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controlador.signal,
      body: JSON.stringify({
        mensagem: msgLimpa.textoLimpo,
        missaoId: pedido.missaoId,
        missaoTitulo: pedido.missaoTitulo,
        missaoObjetivo: pedido.missaoObjetivo,
        nivelId: pedido.nivelId,
        grauPista: pedido.grauPista,
        codigoAtual: codigoLimpo.textoLimpo,
        estadoTarefas: pedido.estadoTarefas,
        historico: historicoLimpo,
      }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP_${resp.status}`);
    }

    const dados = (await resp.json()) as Partial<RespostaArgos>;
    const textoServidor = typeof dados.resposta === 'string' ? dados.resposta : '';
    const { respostaSegura, bloqueadaSolucao } = filtrarSolucao(
      textoServidor,
      pedido.missaoId,
      pedido.grauPista
    );
    const respostaValidada = aplicarRegraCodigoMinimo(
      respostaSegura,
      codigoLimpo.textoLimpo,
      pedido.missaoId,
      pedido.grauPista
    );

    return {
      resposta: respostaValidada,
      origem: dados.origem || 'gemini-principal',
      modelo: dados.modelo || 'gemini-4-hydrogen',
      fallbackUsado: Boolean(dados.fallbackUsado),
      solucaoFiltrada: Boolean(dados.solucaoFiltrada) || bloqueadaSolucao,
      dadosFiltrados: Array.from(
        new Set([...dadosFiltradosLocal, ...(dados.dadosFiltrados || [])])
      ),
    };
  } catch {
    // Fallback local no navegador caso o servidor esteja inacessível
    const respostaLocal = aplicarRegraCodigoMinimo(
      responderComRegrasLocais({
        pergunta: msgLimpa.textoLimpo,
        missaoId: pedido.missaoId,
        nivelId: pedido.nivelId,
        grauPista: pedido.grauPista,
        codigoAtual: codigoLimpo.textoLimpo,
        estadoTarefas: pedido.estadoTarefas,
      }),
      codigoLimpo.textoLimpo,
      pedido.missaoId,
      pedido.grauPista
    );

    return {
      resposta: respostaLocal,
      origem: 'regras-locais',
      modelo: 'regras-locais',
      fallbackUsado: true,
      solucaoFiltrada: false,
      dadosFiltrados: dadosFiltradosLocal,
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function enviarRelatorioProfessor(
  relatorio: PedidoRelatorioProfessor
): Promise<RespostaRelatorioProfessor> {
  const descLimpa = filtrarDadosPessoais(relatorio.descricao);
  const codigoLimpo = filtrarDadosPessoais(relatorio.codigoSnippet || '');
  const dadosFiltrados = Array.from(
    new Set([...descLimpa.dadosRemovidos, ...codigoLimpo.dadosRemovidos])
  );

  try {
    const resp = await fetch('/api/reportar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...relatorio,
        descricao: descLimpa.textoLimpo,
        codigoSnippet: codigoLimpo.textoLimpo,
      }),
    });

    if (resp.ok) {
      const dados = (await resp.json()) as RespostaRelatorioProfessor;
      guardarRelatorioLocal({
        id: dados.id,
        ...relatorio,
        descricao: descLimpa.textoLimpo,
        recebidoEm: dados.recebidoEm,
      });
      return {
        ...dados,
        dadosFiltrados: Array.from(new Set([...dadosFiltrados, ...(dados.dadosFiltrados || [])])),
      };
    }
  } catch {
    // Continua para cópia local abaixo
  }

  const idLocal = `LOC-${Date.now().toString(36).toUpperCase()}`;
  const recebidoEm = new Date().toISOString();
  guardarRelatorioLocal({
    id: idLocal,
    ...relatorio,
    descricao: descLimpa.textoLimpo,
    recebidoEm,
  });

  return {
    ok: true,
    id: idLocal,
    recebidoEm,
    dadosFiltrados,
    guardadoLocalmente: true,
  };
}

function guardarRelatorioLocal(item: Record<string, unknown>): void {
  try {
    const atual = JSON.parse(localStorage.getItem(CHAVE_RELATORIOS_LOCAL) || '[]') as unknown[];
    const lista = Array.isArray(atual) ? atual.slice(-19) : [];
    lista.push(item);
    localStorage.setItem(CHAVE_RELATORIOS_LOCAL, JSON.stringify(lista));
  } catch {
    // Ignora falha de localStorage
  }
}
