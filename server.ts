import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  aplicarRegraCodigoMinimo,
  extrairLinhasPropriasCodigo,
  filtrarDadosPessoais,
  filtrarSolucao,
  responderComRegrasLocais,
  temCodigoProprioSuficiente,
} from './src/tutor/filtrosArgos.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORTA = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const MODELO_PRINCIPAL = 'gemini-4-hydrogen';
const MODELO_LEVE = 'gemini-3.1-flash-lite';

const INSTRUCAO_SISTEMA_ARGOS = `És o Argos, o tutor educativo inteligente do Simulador Drone Viriato (Escola Secundária Viriato, Viseu).
Regras obrigatórias:
1. Responde SEMPRE em Português de Portugal (pt-PT) natural, claro, encorajador e respeitoso.
2. Adapta a linguagem ao nível de ensino do aluno:
   - "pre-escolar": frases muito curtas, simples e visuais (fala das setas coloridas, figuras e passos de 1 em 1).
   - "1-ciclo" e "2-ciclo": linguagem acessível, explica blocos e conceitos com exemplos concretos.
   - "3-ciclo", "secundario" e "superior": usa termos de Python, coordenadas (x, y, z), ciclos e sensores quando adequado.
3. NUNCA entregues a solução completa nem escrevas o programa inteiro pronto a copiar para resolver a missão.
4. Usa pistas graduais conforme o grau pedido pelo aluno:
   - Grau 1 (Orientação): faz uma pergunta orientadora ou explica a ideia geral sem dar comandos específicos.
   - Grau 2 (Comandos/Blocos): indica quais os comandos ou blocos úteis (ex.: descolar, frente, ciclo for, aterrar) sem montar a sequência inteira.
   - Grau 3 (Passo guiado): ajuda a corrigir o passo exato onde o aluno está bloqueado ou mostra um micro-exemplo parcial de 1-2 linhas, deixando sempre trabalho ao aluno.
5. Funções disponíveis na API do Drone Viriato: descolar(altura), aterrar(), frente(m), tras(m), esquerda(m), direita(m), subir(m), descer(m), rodar_dir(graus), rodar_esq(graus), ir_para(x, y, z), velocidade(v), esperar(s), led(cor), inclinar(graus), zoom(fator), foto(), distancia(direcao), camara_termica(ativa), inspecionar(), alerta(tipo, mensagem), detetar_objetos(raio), detetar_cor(cor), temperatura_alvo(), tipo_detetado(), contar_objetos(tipo), enxame_iniciar(qtd), enxame_formacao(nome, altura, escala), enxame_cor(cor), enxame_mover(dx, dy, dz), enxame_aterrar().
6. Nunca peças nem repitas dados pessoais (nomes completos, moradas, contactos, NIF).
7. REGRA OBRIGATÓRIA SOBRE O CÓDIGO DO ALUNO: Só podes referir o código do aluno se o contexto indicar explicitamente que o aluno tem mais de uma linha própria de código escrita no editor. Caso contrário (editor vazio, só comentários ou apenas 1 linha), pede sempre ao aluno que escreva a primeira instrução no editor e NUNCA digas que já tem código no editor.
8. NUNCA cites nomes de pessoas reais, empresas ou marcas comerciais (nem fabricantes de drones ou tecnologia), nem recordes mundiais/históricos. Quando precisares de exemplos humanos, usa sempre formas genéricas ("uma pilota", "um piloto") e alterna o género ao longo das explicações.
9. Mantém as respostas concisas (máximo 4 a 6 frases curtas).`;

interface TurnoHistorico {
  papel: 'aluno' | 'argos';
  texto: string;
}

interface RelatorioProfessor {
  id: string;
  tipo: string;
  descricao: string;
  missaoId: string;
  nivelId: string;
  identificacao: string;
  recebidoEm: string;
}

const relatoriosEmMemoria: RelatorioProfessor[] = [];
let pinProfessorHashServidor: string | null = null;
const sessoesProfessor = new Set<string>();

function obterPinAmbiente(): string | null {
  const bruto = (process.env.PROFESSOR_PIN || '').trim();
  return bruto.length > 0 ? bruto : null;
}

function criarHashScryptPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pin, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verificarHashScryptPin(pin: string, armazenado: string): boolean {
  const partes = armazenado.split(':');
  if (partes.length !== 2) return false;
  const [salt, hashEsperadoHex] = partes;
  const hashCalculado = crypto.scryptSync(pin, salt, 64);
  const hashEsperado = Buffer.from(hashEsperadoHex, 'hex');
  if (hashCalculado.length !== hashEsperado.length) return false;
  return crypto.timingSafeEqual(hashCalculado, hashEsperado);
}

function emitirTokenProfessor(): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessoesProfessor.add(token);
  if (sessoesProfessor.size > 50) {
    const primeiro = sessoesProfessor.values().next().value;
    if (primeiro) sessoesProfessor.delete(primeiro);
  }
  return token;
}

function validarBearerProfessor(req: Request): boolean {
  const cab = req.headers.authorization;
  if (!cab || !cab.startsWith('Bearer ')) return false;
  const token = cab.slice('Bearer '.length).trim();
  return token.length > 0 && sessoesProfessor.has(token);
}

function criarClienteGemini(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function erroRecuperavelGemini(erro: unknown): boolean {
  const msg = erro instanceof Error ? erro.message : String(erro);
  return /429|500|502|503|504|overloaded|unavailable|resource_exhausted|timeout|network|fetch/i.test(
    msg
  );
}

function esperarMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function gerarComModelo(
  ai: GoogleGenAI,
  modelo: string,
  conteudoPrompt: string
): Promise<string> {
  const config: Record<string, unknown> = {
    systemInstruction: INSTRUCAO_SISTEMA_ARGOS,
  };
  if (modelo === MODELO_PRINCIPAL) {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  } else if (modelo === MODELO_LEVE) {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
  }

  const resposta = await ai.models.generateContent({
    model: modelo,
    contents: conteudoPrompt,
    config,
  });

  const texto = resposta.text?.trim();
  if (!texto) {
    throw new Error('RESPOSTA_VAZIA');
  }
  return texto;
}

async function iniciarServidor() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/saude', (_req: Request, res: Response) => {
    res.json({ ok: true, servidor: 'Argos-Viriato' });
  });

  app.post('/api/argos', async (req: Request, res: Response) => {
    const corpo = req.body as Record<string, unknown> | undefined;
    if (!corpo || typeof corpo !== 'object') {
      res.status(400).json({ erro: 'Pedido inválido.' });
      return;
    }

    const mensagemBruta = typeof corpo.mensagem === 'string' ? corpo.mensagem.slice(0, 1500) : '';
    const missaoId = typeof corpo.missaoId === 'string' ? corpo.missaoId.slice(0, 40) : 'missao-1';
    const missaoTitulo =
      typeof corpo.missaoTitulo === 'string' ? corpo.missaoTitulo.slice(0, 100) : '';
    const missaoObjetivo =
      typeof corpo.missaoObjetivo === 'string' ? corpo.missaoObjetivo.slice(0, 300) : '';
    const nivelId = typeof corpo.nivelId === 'string' ? corpo.nivelId.slice(0, 30) : '2-ciclo';
    const codigoAtualBruto =
      typeof corpo.codigoAtual === 'string' ? corpo.codigoAtual.slice(0, 2500) : '';
    const grauBruto = Number(corpo.grauPista);
    const grauPista: 1 | 2 | 3 = grauBruto === 2 ? 2 : grauBruto === 3 ? 3 : 1;
    const estadoTarefas = Array.isArray(corpo.estadoTarefas)
      ? corpo.estadoTarefas.slice(0, 6).map(Boolean)
      : [];

    if (!mensagemBruta.trim()) {
      res.status(400).json({ erro: 'A mensagem não pode estar vazia.' });
      return;
    }

    // Filtro defensivo no servidor para garantir que nenhum dado pessoal chega ao modelo
    const msgFiltrada = filtrarDadosPessoais(mensagemBruta);
    const codigoFiltrado = filtrarDadosPessoais(codigoAtualBruto);
    const dadosFiltrados = Array.from(
      new Set([...msgFiltrada.dadosRemovidos, ...codigoFiltrado.dadosRemovidos])
    );

    const historicoBruto = Array.isArray(corpo.historico) ? corpo.historico.slice(-6) : [];
    const historicoLimpo: TurnoHistorico[] = historicoBruto
      .filter(
        (item): item is { papel?: unknown; texto?: unknown } =>
          Boolean(item) && typeof item === 'object'
      )
      .map((item): TurnoHistorico => ({
        papel: item.papel === 'argos' ? 'argos' : 'aluno',
        texto: filtrarDadosPessoais(
          typeof item.texto === 'string' ? item.texto.slice(0, 500) : ''
        ).textoLimpo,
      }))
      .filter((t) => t.texto.length > 0);

    const blocoHistorico =
      historicoLimpo.length > 0
        ? `Conversa recente:\n${historicoLimpo
            .map((t) => `${t.papel === 'aluno' ? 'Aluno' : 'Argos'}: ${t.texto}`)
            .join('\n')}\n\n`
        : '';

    const linhasProprias = extrairLinhasPropriasCodigo(codigoFiltrado.textoLimpo);
    const temCodigoSuficiente = temCodigoProprioSuficiente(codigoFiltrado.textoLimpo);

    const blocoCodigoAluno = temCodigoSuficiente
      ? `- Estado do código do aluno: PREENCHIDO (${linhasProprias.length} linhas próprias)\n- Código/blocos atuais do aluno:\n${codigoFiltrado.textoLimpo}`
      : `- Estado do código do aluno: SEM_CODIGO_PROPRIO_SUFICIENTE (o aluno ainda não escreveu mais de uma linha própria no editor; pede ao aluno que escreva a primeira instrução e NUNCA digas que já tem código no editor).`;

    const promptCompleto = `Contexto do Simulador:
- Nível de ensino: ${nivelId}
- Missão ativa: ${missaoId}${missaoTitulo ? ` (${missaoTitulo})` : ''}
- Objetivo da missão: ${missaoObjetivo || 'Exploração livre'}
- Tarefas concluídas: ${estadoTarefas.length > 0 ? estadoTarefas.map((v, i) => `T${i + 1}:${v ? 'Sim' : 'Não'}`).join(', ') : 'N/A'}
- Grau de pista pedido: Grau ${grauPista}
${blocoCodigoAluno}

${blocoHistorico}Pergunta atual do aluno: ${msgFiltrada.textoLimpo}`;

    const ai = criarClienteGemini();
    let textoBruto = '';
    let origem: 'gemini-principal' | 'gemini-leve' | 'regras-locais' = 'regras-locais';
    let modeloUsado = 'regras-locais';
    let fallbackUsado = false;

    if (ai) {
      // Tentativa 1 e 2 no modelo principal (com backoff se sobrecarregado)
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        try {
          textoBruto = await gerarComModelo(ai, MODELO_PRINCIPAL, promptCompleto);
          origem = 'gemini-principal';
          modeloUsado = MODELO_PRINCIPAL;
          break;
        } catch (err) {
          if (tentativa === 0 && erroRecuperavelGemini(err)) {
            await esperarMs(650);
            continue;
          }
          break;
        }
      }

      // Alternativa: modelo Gemini mais leve se o principal falhar
      if (!textoBruto) {
        try {
          textoBruto = await gerarComModelo(ai, MODELO_LEVE, promptCompleto);
          origem = 'gemini-leve';
          modeloUsado = MODELO_LEVE;
          fallbackUsado = true;
        } catch {
          textoBruto = '';
        }
      }
    }

    // Se tudo falhar (ou sem chave configurada), responde com regras locais
    if (!textoBruto) {
      const respostaLocal = responderComRegrasLocais({
        pergunta: msgFiltrada.textoLimpo,
        missaoId,
        nivelId,
        grauPista,
        codigoAtual: codigoFiltrado.textoLimpo,
        estadoTarefas,
      });
      res.json({
        resposta: respostaLocal,
        origem: 'regras-locais',
        modelo: 'regras-locais',
        fallbackUsado: true,
        solucaoFiltrada: false,
        dadosFiltrados,
      });
      return;
    }

    // Filtro anti-solução + validação de referências + regra de código mínimo antes de devolver ao aluno
    const { respostaSegura, bloqueadaSolucao } = filtrarSolucao(textoBruto, missaoId, grauPista);
    const respostaFinal = aplicarRegraCodigoMinimo(
      respostaSegura,
      codigoFiltrado.textoLimpo,
      missaoId,
      grauPista
    );

    res.json({
      resposta: respostaFinal,
      origem,
      modelo: modeloUsado,
      fallbackUsado,
      solucaoFiltrada: bloqueadaSolucao,
      dadosFiltrados,
    });
  });

  app.post('/api/reportar', (req: Request, res: Response) => {
    const corpo = req.body as Record<string, unknown> | undefined;
    if (!corpo || typeof corpo !== 'object') {
      res.status(400).json({ erro: 'Relatório inválido.' });
      return;
    }

    const tipo = typeof corpo.tipo === 'string' ? corpo.tipo.slice(0, 60) : 'Outro problema';
    const descricaoBruta =
      typeof corpo.descricao === 'string' ? corpo.descricao.trim().slice(0, 1500) : '';
    const missaoId = typeof corpo.missaoId === 'string' ? corpo.missaoId.slice(0, 40) : 'desconhecida';
    const nivelId = typeof corpo.nivelId === 'string' ? corpo.nivelId.slice(0, 30) : 'desconhecido';
    const identificacao =
      typeof corpo.identificacao === 'string' && corpo.identificacao.trim()
        ? corpo.identificacao.trim().slice(0, 60)
        : 'Anónimo';

    if (!descricaoBruta) {
      res.status(400).json({ erro: 'Descreve o problema antes de enviar.' });
      return;
    }

    const descLimpa = filtrarDadosPessoais(descricaoBruta);
    const id = `REL-${Date.now().toString(36).toUpperCase()}`;
    const recebidoEm = new Date().toISOString();

    const registo: RelatorioProfessor = {
      id,
      tipo,
      descricao: descLimpa.textoLimpo,
      missaoId,
      nivelId,
      identificacao,
      recebidoEm,
    };

    relatoriosEmMemoria.push(registo);
    if (relatoriosEmMemoria.length > 100) {
      relatoriosEmMemoria.shift();
    }

    res.json({
      ok: true,
      id,
      recebidoEm,
      dadosFiltrados: descLimpa.dadosRemovidos,
    });
  });

  app.get('/api/professor/estado-pin', (_req: Request, res: Response) => {
    const pinAmbiente = obterPinAmbiente();
    const origem = pinAmbiente ? 'env' : pinProfessorHashServidor ? 'definido' : 'nenhum';
    res.json({
      pinConfigurado: origem !== 'nenhum',
      origem,
    });
  });

  app.post('/api/professor/definir-pin', (req: Request, res: Response) => {
    if (obterPinAmbiente() || pinProfessorHashServidor) {
      res.status(409).json({ ok: false, erro: 'O PIN do Modo Professor já está definido.' });
      return;
    }
    const corpo = req.body as Record<string, unknown> | undefined;
    const novoPin = typeof corpo?.novoPin === 'string' ? corpo.novoPin.trim() : '';
    if (!/^\d{4,10}$/.test(novoPin)) {
      res.status(400).json({ ok: false, erro: 'O novo PIN deve ter entre 4 e 10 dígitos numéricos.' });
      return;
    }
    pinProfessorHashServidor = criarHashScryptPin(novoPin);
    const token = emitirTokenProfessor();
    res.json({ ok: true, token });
  });

  app.post('/api/professor/verificar-pin', (req: Request, res: Response) => {
    const corpo = req.body as Record<string, unknown> | undefined;
    const pinRecebido = typeof corpo?.pin === 'string' ? corpo.pin.trim() : '';
    if (!pinRecebido || pinRecebido.length > 32) {
      res.status(400).json({ valido: false });
      return;
    }

    const pinAmbiente = obterPinAmbiente();
    if (pinAmbiente) {
      const hashA = crypto.createHash('sha256').update(pinRecebido).digest();
      const hashB = crypto.createHash('sha256').update(pinAmbiente).digest();
      const valido = crypto.timingSafeEqual(hashA, hashB);
      if (!valido) {
        res.status(401).json({ valido: false });
        return;
      }
      res.json({ valido: true, token: emitirTokenProfessor() });
      return;
    }

    if (pinProfessorHashServidor) {
      const valido = verificarHashScryptPin(pinRecebido, pinProfessorHashServidor);
      if (!valido) {
        res.status(401).json({ valido: false });
        return;
      }
      res.json({ valido: true, token: emitirTokenProfessor() });
      return;
    }

    res.json({ valido: false, semPinDefinido: true });
  });

  app.post('/api/professor/alterar-pin', (req: Request, res: Response) => {
    if (obterPinAmbiente()) {
      res.status(400).json({
        ok: false,
        erro: 'O PIN do servidor está fixado por variável de ambiente.',
      });
      return;
    }
    if (pinProfessorHashServidor && !validarBearerProfessor(req)) {
      res.status(401).json({ ok: false, erro: 'Sessão de professor não autorizada.' });
      return;
    }
    const corpo = req.body as Record<string, unknown> | undefined;
    const pinAtual = typeof corpo?.pinAtual === 'string' ? corpo.pinAtual.trim() : '';
    const novoPin = typeof corpo?.novoPin === 'string' ? corpo.novoPin.trim() : '';

    if (pinProfessorHashServidor && !verificarHashScryptPin(pinAtual, pinProfessorHashServidor)) {
      res.status(401).json({ ok: false, erro: 'PIN atual incorreto.' });
      return;
    }
    if (!/^\d{4,10}$/.test(novoPin)) {
      res.status(400).json({ ok: false, erro: 'O novo PIN deve ter entre 4 e 10 dígitos numéricos.' });
      return;
    }
    pinProfessorHashServidor = criarHashScryptPin(novoPin);
    res.json({ ok: true });
  });

  app.get('/api/professor/relatorios', (req: Request, res: Response) => {
    if (!validarBearerProfessor(req)) {
      res.status(401).json({ erro: 'Autenticação de professor necessária.' });
      return;
    }
    res.json({ relatorios: [...relatoriosEmMemoria].reverse() });
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build não encontrado.');
      }
    });
  }

  app.listen(PORTA, '0.0.0.0', () => {
    console.log(`Simulador Drone Viriato + Tutor Argos a correr em http://0.0.0.0:${PORTA}`);
  });
}

iniciarServidor().catch((erro) => {
  console.error('Erro ao iniciar servidor:', erro);
  process.exit(1);
});
