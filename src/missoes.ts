import { DroneSimulado } from './drone';
import { ConfigObjetoMissao, ObjetosMissao } from './mundo';

function distancia3D(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number }
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function distancia2D(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export interface EstadoVerificacao {
  _celebrada?: boolean;
  [chave: string]: unknown;
}

export interface ResultadoVerificacao {
  concluidas: boolean[];
  terminada: boolean;
  estrelas: number;
}

export interface InfoEnxameVerificacao {
  quantidade: number;
  formacoesExecutadas: string[];
  coresUsadas: string[];
  ativo: boolean;
}

export interface Missao {
  id: string;
  numero: number;
  fase?: 1 | 3 | 4;
  titulo: string;
  cenario: string;
  modoLivre?: boolean;
  objetivo: string;
  tarefas: string[];
  dicas: string[];
  codigoInicialPython: string;
  blocosIniciais: Record<string, unknown>;
  objetos: ConfigObjetoMissao;
  criarEstadoVerificacao: () => EstadoVerificacao;
  verificar: (
    drone: DroneSimulado,
    objetos: ObjetosMissao,
    estado: EstadoVerificacao,
    comandosExecutados: number,
    aoApanharEstrela?: () => void,
    enxame?: InfoEnxameVerificacao
  ) => ResultadoVerificacao;
}

export const MISSOES_FASE_1: Missao[] = [
  // ==========================================
  // FASE 1 — MISSÕES 1 A 4
  // ==========================================
  {
    id: 'missao-1',
    numero: 1,
    fase: 1,
    titulo: 'Primeiro Voo',
    cenario: 'treino',
    objetivo: 'Descola até 2 metros de altura, avança 4 metros até à plataforma verde e aterra.',
    tarefas: [
      'Descolar até pelo menos 2 metros de altura',
      'Avançar até à plataforma verde em (0, 4)',
      'Aterrar em segurança sobre o alvo',
    ],
    dicas: [
      'Usa o bloco ou comando descolar(2) para ganhar altitude.',
      'Depois usa frente(4) para chegar ao centro do alvo verde.',
      'Termina sempre o voo com aterrar().',
    ],
    codigoInicialPython: 'descolar(2)\nfrente(4)\naterrar()\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 2 },
            next: {
              block: {
                type: 'viriato_frente',
                fields: { DIST: 4 },
                next: { block: { type: 'viriato_aterrar' } },
              },
            },
          },
        ],
      },
    },
    objetos: {
      alvos: [{ x: 0, y: 4, cor: 0x79c4a3 }],
      linhasGuia: [[{ x: 0, y: 0, z: 0.05 }, { x: 0, y: 4, z: 0.05 }]],
    },
    criarEstadoVerificacao() {
      return { descolou: false, chegouAlvo: false, aterrouNoAlvo: false };
    },
    verificar(drone, _objetos, estado, comandosExecutados) {
      if (drone.pos.z >= 1.75) estado.descolou = true;
      const distAlvo = distancia2D(drone.pos, { x: 0, y: 4 });
      if (estado.descolou && distAlvo < 0.85) estado.chegouAlvo = true;
      if (estado.chegouAlvo && !drone.emVoo && drone.pos.z < 0.1 && distAlvo < 0.85) {
        estado.aterrouNoAlvo = true;
      }

      const concluidas = [
        Boolean(estado.descolou),
        Boolean(estado.chegouAlvo),
        Boolean(estado.aterrouNoAlvo),
      ];
      const terminada = concluidas.every(Boolean);
      let estrelas = 0;
      if (terminada) {
        estrelas = distAlvo < 0.35 && comandosExecutados <= 5 ? 3 : distAlvo < 0.65 ? 2 : 1;
      }
      return { concluidas, terminada, estrelas };
    },
  },

  {
    id: 'missao-2',
    numero: 2,
    fase: 1,
    titulo: 'Caça às Estrelas',
    cenario: 'treino',
    objetivo: 'Recolhe as 3 estrelas douradas no campo de treino e aterra no final.',
    tarefas: [
      'Recolher a 1.ª estrela em (0, 3, 2)',
      'Recolher a 2.ª estrela em (3, 3, 2)',
      'Recolher a 3.ª estrela em (3, 6, 3) e aterrar',
    ],
    dicas: [
      'Descola para 2 metros e avança 3 metros para apanhar a primeira estrela.',
      'Vira à direita 90° (ou usa direita(3)) para alcançar a segunda estrela.',
      'Sobe mais 1 metro e avança até (3, 6, 3) antes de aterrar.',
    ],
    codigoInicialPython: 'descolar(2)\nfrente(3)\ndireita(3)\n# Continua até à 3.ª estrela e aterra!\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 2 },
            next: {
              block: {
                type: 'viriato_frente',
                fields: { DIST: 3 },
              },
            },
          },
        ],
      },
    },
    objetos: {
      estrelas: [
        { x: 0, y: 3, z: 2 },
        { x: 3, y: 3, z: 2 },
        { x: 3, y: 6, z: 3 },
      ],
    },
    criarEstadoVerificacao() {
      return { recolhidas: [false, false, false], aterrou: false };
    },
    verificar(drone, objetos, estado, comandosExecutados, aoApanharEstrela) {
      const recolhidas = estado.recolhidas as boolean[];
      objetos.estrelas.forEach((est, i) => {
        if (!est.userData.recolhida && distancia3D(drone.pos, est.userData.posSim) < 0.9) {
          est.userData.recolhida = true;
          est.visible = false;
          recolhidas[i] = true;
          aoApanharEstrela?.();
        }
      });

      const todasEstrelas = recolhidas.every(Boolean);
      if (todasEstrelas && !drone.emVoo && drone.pos.z < 0.1) {
        estado.aterrou = true;
      }

      const concluidas = [recolhidas[0], recolhidas[1], recolhidas[2] && Boolean(estado.aterrou)];
      const terminada = concluidas.every(Boolean);
      let estrelas = 0;
      if (terminada) {
        estrelas = comandosExecutados <= 8 ? 3 : comandosExecutados <= 12 ? 2 : 1;
      }
      return { concluidas, terminada, estrelas };
    },
  },

  {
    id: 'missao-3',
    numero: 3,
    fase: 1,
    titulo: 'O Quadrado Perfeito',
    cenario: 'treino',
    objetivo:
      'Desenha no ar um quadrado com 4 metros de lado passando pelas 3 estrelas e regressa à base.',
    tarefas: [
      'Descolar a 2 m e passar pelos vértices do quadrado',
      'Regressar à pista de partida em (0, 0)',
      'Aterrar na pista inicial',
    ],
    dicas: [
      'Um quadrado tem 4 lados iguais e 4 rotações de 90° à direita.',
      'Podes usar um ciclo (repetir 4 vezes / for i in range(4):) para poupar comandos.',
      'Dentro do ciclo faz: frente(4) seguido de rodar_dir(90).',
    ],
    codigoInicialPython: 'descolar(2)\nfor i in range(4):\n    frente(4)\n    rodar_dir(90)\naterrar()\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 2 },
          },
        ],
      },
    },
    objetos: {
      estrelas: [
        { x: 0, y: 4, z: 2 },
        { x: 4, y: 4, z: 2 },
        { x: 4, y: 0, z: 2 },
      ],
      alvos: [{ x: 0, y: 0, cor: 0xfeca1d }],
      linhasGuia: [
        [
          { x: 0, y: 0, z: 2 },
          { x: 0, y: 4, z: 2 },
          { x: 4, y: 4, z: 2 },
          { x: 4, y: 0, z: 2 },
          { x: 0, y: 0, z: 2 },
        ],
      ],
    },
    criarEstadoVerificacao() {
      return { vertices: 0, regressou: false, aterrou: false };
    },
    verificar(drone, objetos, estado, _comandosExecutados, aoApanharEstrela) {
      objetos.estrelas.forEach((est) => {
        if (!est.userData.recolhida && distancia3D(drone.pos, est.userData.posSim) < 0.9) {
          est.userData.recolhida = true;
          est.visible = false;
          estado.vertices = Number(estado.vertices || 0) + 1;
          aoApanharEstrela?.();
        }
      });

      const distBase = distancia2D(drone.pos, { x: 0, y: 0 });
      if (estado.vertices === 3 && distBase < 0.85 && drone.pos.z >= 1.2) {
        estado.regressou = true;
      }
      if (estado.regressou && !drone.emVoo && drone.pos.z < 0.1 && distBase < 0.85) {
        estado.aterrou = true;
      }

      const concluidas = [
        estado.vertices === 3,
        Boolean(estado.regressou),
        Boolean(estado.aterrou),
      ];
      const terminada = concluidas.every(Boolean);
      let estrelas = 0;
      if (terminada) {
        estrelas = distBase < 0.35 ? 3 : distBase < 0.6 ? 2 : 1;
      }
      return { concluidas, terminada, estrelas };
    },
  },

  {
    id: 'missao-4',
    numero: 4,
    fase: 1,
    titulo: 'Slalom entre Arcos',
    cenario: 'treino',
    objetivo: 'Atravessa os 3 arcos em ziguezague e aterra na zona verde final.',
    tarefas: [
      'Atravessar o 1.º arco em (-2, 3, 2)',
      'Atravessar o 2.º arco em (2, 6, 2.5) e o 3.º em (-2, 9, 2)',
      'Aterrar na meta verde em (0, 11)',
    ],
    dicas: [
      'Podes usar ir_para(x, y, z) ou combinar esquerda/direita/subir/frente.',
      'Aproxima-te pelo centro de cada arco para este ficar verde.',
      'Depois do terceiro arco, alinha com (0, 11) e executa aterrar().',
    ],
    codigoInicialPython: 'descolar(2)\n# Atravessa os arcos e aterra em (0, 11)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 2 },
          },
        ],
      },
    },
    objetos: {
      arcos: [
        { x: -2, y: 3, z: 2, rotacaoRad: 0 },
        { x: 2, y: 6, z: 2.5, rotacaoRad: 0 },
        { x: -2, y: 9, z: 2, rotacaoRad: 0 },
      ],
      alvos: [{ x: 0, y: 11, cor: 0x79c4a3 }],
    },
    criarEstadoVerificacao() {
      return { arcos: [false, false, false], aterrouMeta: false };
    },
    verificar(drone, objetos, estado, comandosExecutados, aoApanharEstrela) {
      const arcos = estado.arcos as boolean[];
      objetos.arcos.forEach((arco, i) => {
        if (!arco.atravessado && distancia3D(drone.pos, arco.posSim) < 0.85) {
          arco.atravessado = true;
          arcos[i] = true;
          arco.aro.material.color.setHex(0x79c4a3);
          arco.aro.material.emissive.setHex(0x79c4a3);
          aoApanharEstrela?.();
        }
      });

      const todosArcos = arcos.every(Boolean);
      const distMeta = distancia2D(drone.pos, { x: 0, y: 11 });
      if (todosArcos && !drone.emVoo && drone.pos.z < 0.1 && distMeta < 0.9) {
        estado.aterrouMeta = true;
      }

      const concluidas = [arcos[0], arcos[1] && arcos[2], Boolean(estado.aterrouMeta)];
      const terminada = concluidas.every(Boolean);
      let estrelas = 0;
      if (terminada) {
        estrelas = distMeta < 0.4 && comandosExecutados <= 10 ? 3 : 2;
      }
      return { concluidas, terminada, estrelas };
    },
  },

  // ==========================================
  // FASE 3 — MISSÕES 5 A 18 (VISÃO, TÉRMICA E ALERTAS)
  // ==========================================
  {
    id: 'missao-5',
    numero: 5,
    fase: 3,
    titulo: 'Patrulha de Cores',
    cenario: 'visao',
    objetivo:
      'Usa a visão do drone para localizar e inspecionar o marcador vermelho (0, 4) e o marcador verde (3, 4).',
    tarefas: [
      'Aproximar e inspecionar o marcador vermelho em (0, 4)',
      'Aproximar e inspecionar o marcador verde em (3, 4)',
      'Aterrar em segurança no final',
    ],
    dicas: [
      'Inclina a câmara para baixo com inclinar(-35) para ver os marcadores no chão.',
      'Aproxima-te de cada marcador e executa inspecionar() (ou detetar_cor("vermelho")).',
      'Depois de inspecionar os dois marcadores, aterra com aterrar().',
    ],
    codigoInicialPython:
      'descolar(2)\ninclinar(-35)\nfrente(3)\ninspecionar()\n# Vai até ao marcador verde e inspeciona!\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 2 },
            next: {
              block: {
                type: 'viriato_inclinar',
                fields: { GRAUS: -35 },
              },
            },
          },
        ],
      },
    },
    objetos: {
      visao: [
        { tipo: 'marcador', etiqueta: 'Marcador Vermelho', x: 0, y: 4, cor: 'vermelho', temperatura: 21 },
        { tipo: 'marcador', etiqueta: 'Marcador Verde', x: 3, y: 4, cor: 'verde', temperatura: 21 },
      ],
    },
    criarEstadoVerificacao() {
      return { aterrou: false };
    },
    verificar(drone, objetos, estado) {
      const m0 = Boolean(objetos.visao[0]?.inspetado);
      const m1 = Boolean(objetos.visao[1]?.inspetado);
      if (m0 && m1 && !drone.emVoo && drone.pos.z < 0.1) estado.aterrou = true;
      const concluidas = [m0, m1, Boolean(estado.aterrou)];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-6',
    numero: 6,
    fase: 3,
    titulo: 'Contagem Aérea de Veículos',
    cenario: 'visao',
    objetivo:
      'Sobrevoa o parque de veículos, inspeciona os 2 veículos estacionados e capta uma fotografia aérea.',
    tarefas: [
      'Inspecionar o 1.º veículo em (-2, 4)',
      'Inspecionar o 2.º veículo em (2, 5)',
      'Captar uma fotografia aérea com foto()',
    ],
    dicas: [
      'Podes usar contar_objetos("veiculo") para confirmar quantos estão visíveis.',
      'Aproxima-te de (-2, 4) e (2, 5) com a câmara inclinada (-30°) e usa inspecionar().',
      'Não te esqueças de chamar foto() para registar o parque.',
    ],
    codigoInicialPython:
      'descolar(2.5)\ninclinar(-30)\nprint("Veículos:", contar_objetos("veiculo"))\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2.5 } }],
      },
    },
    objetos: {
      visao: [
        { tipo: 'veiculo', etiqueta: 'Viatura 1', x: -2, y: 4, cor: 'azul', temperatura: 31 },
        { tipo: 'veiculo', etiqueta: 'Viatura 2', x: 2, y: 5, cor: 'amarelo', temperatura: 34 },
      ],
    },
    criarEstadoVerificacao() {
      return {};
    },
    verificar(drone, objetos) {
      const v0 = Boolean(objetos.visao[0]?.inspetado);
      const v1 = Boolean(objetos.visao[1]?.inspetado);
      const foto = drone.fotosCaptadas >= 1;
      const concluidas = [v0, v1, foto];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-7',
    numero: 7,
    fase: 3,
    titulo: 'Desvio de Obstáculos por Visão',
    cenario: 'visao',
    objetivo:
      'Deteta a torre de obstáculo em (0, 4), emite um alerta de obstáculo, contorna-a em segurança e aterra na meta (0, 8).',
    tarefas: [
      'Inspecionar ou emitir alerta do obstáculo em (0, 4)',
      'Contornar o obstáculo sem colidir até passar y > 5',
      'Aterrar na meta verde em (0, 8)',
    ],
    dicas: [
      'Usa tipo_detetado() ou distancia("frente") antes de avançares a direito.',
      'Se encontrares o obstáculo em (0, 4), dispara alerta("obstaculo", "Torre no trajeto") e desvia para a direita ou esquerda.',
      'Volta à linha central e aterra em (0, 8).',
    ],
    codigoInicialPython:
      'descolar(2)\nfrente(2)\nprint("Detetado:", tipo_detetado())\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2 } }],
      },
    },
    objetos: {
      visao: [
        { tipo: 'obstaculo', etiqueta: 'Torre Laranja', x: 0, y: 4, cor: 'laranja', temperatura: 20 },
      ],
      alvos: [{ x: 0, y: 8, cor: 0x79c4a3 }],
    },
    criarEstadoVerificacao() {
      return { contornou: false, aterrou: false };
    },
    verificar(drone, objetos, estado) {
      const obs = objetos.visao[0];
      if (obs && distancia2D(drone.pos, obs.posSim) < 0.7 && drone.pos.z < 2.6) {
        drone.colidiu = true;
      }
      const detetou = Boolean(obs?.inspetado || obs?.alertado || drone.alertasEmitidos.length > 0);
      if (drone.pos.y >= 5.2 && !drone.colidiu) estado.contornou = true;
      const distMeta = distancia2D(drone.pos, { x: 0, y: 8 });
      if (estado.contornou && !drone.emVoo && drone.pos.z < 0.1 && distMeta < 0.95) {
        estado.aterrou = true;
      }
      const concluidas = [detetou, Boolean(estado.contornou), Boolean(estado.aterrou)];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? (drone.colidiu ? 2 : 3) : 0 };
    },
  },

  {
    id: 'missao-8',
    numero: 8,
    fase: 3,
    titulo: 'Primeira Câmara Térmica',
    cenario: 'termica',
    objetivo:
      'Liga a câmara térmica, aproxima-te do foco de calor em (2, 5) e mede a temperatura com inspecionar().',
    tarefas: [
      'Ativar a câmara térmica (camara_termica(True))',
      'Aproximar do foco de calor em (2, 5)',
      'Inspecionar e registar temperatura elevada',
    ],
    dicas: [
      'Chama camara_termica(True) para ver a paleta térmica na câmara de bordo.',
      'Voa até próximo de (2, 5) e inclina a câmara (-30°).',
      'Executa inspecionar() ou print(temperatura_alvo()).',
    ],
    codigoInicialPython:
      'descolar(2.5)\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 2.5 },
            next: { block: { type: 'viriato_termica', fields: { ATIVA: 'TRUE' } } },
          },
        ],
      },
    },
    objetos: {
      visao: [
        { tipo: 'foco_calor', etiqueta: 'Foco de Calor', x: 2, y: 5, cor: 'laranja', temperatura: 92 },
      ],
    },
    criarEstadoVerificacao() {
      return { termicaLigada: false, perto: false };
    },
    verificar(drone, objetos, estado) {
      if (drone.modoTermico) estado.termicaLigada = true;
      const foco = objetos.visao[0];
      if (foco && distancia2D(drone.pos, foco.posSim) < 2.2) estado.perto = true;
      const inspecionado = Boolean(foco?.inspetado);
      const concluidas = [Boolean(estado.termicaLigada), Boolean(estado.perto), inspecionado];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-9',
    numero: 9,
    fase: 3,
    titulo: 'Alerta de Incêndio',
    cenario: 'termica',
    objetivo:
      'Ativa a câmara térmica, confirma o incêndio em (-3, 5), dispara alerta("incendio") com sirene e tira fotografia.',
    tarefas: [
      'Ligar a câmara térmica e inspecionar o incêndio em (-3, 5)',
      'Emitir alerta("incendio", "Foco ativo")',
      'Captar fotografia aérea de prova',
    ],
    dicas: [
      'Usa camara_termica(True) e aproxima-te de (-3, 5).',
      'Depois de inspecionar(), chama alerta("incendio", "Incêndio confirmado").',
      'Termina com foto() para documentar a ocorrência.',
    ],
    codigoInicialPython:
      'descolar(2.5)\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2.5 } }],
      },
    },
    objetos: {
      visao: [
        { tipo: 'incendio', etiqueta: 'Incêndio Florestal', x: -3, y: 5, cor: 'vermelho', temperatura: 98 },
      ],
    },
    criarEstadoVerificacao() {
      return { termica: false };
    },
    verificar(drone, objetos, estado) {
      if (drone.modoTermico) estado.termica = true;
      const inc = objetos.visao[0];
      const inspec = Boolean(estado.termica && inc?.inspetado);
      const alertou = Boolean(inc?.alertado && drone.alertasEmitidos.some((a) => !a.falsoAlarme));
      const foto = drone.fotosCaptadas >= 1;
      const concluidas = [inspec, alertou, foto];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-10',
    numero: 10,
    fase: 3,
    titulo: 'Resgate na Neblina',
    cenario: 'nevoeiro',
    objetivo:
      'Há nevoeiro denso! Ativa a câmara térmica para localizar a pessoa perdida em (3, 7) e envia um alerta de resgate.',
    tarefas: [
      'Ativar a câmara térmica para ver através da neblina',
      'Inspecionar a pessoa perdida em (3, 7)',
      'Emitir alerta("pessoa", "Pessoa localizada na neblina")',
    ],
    dicas: [
      'A câmara térmica penetra o nevoeiro e mostra o calor humano (~37°C).',
      'Voa até junto de (3, 7), faz inspecionar() e depois alerta("pessoa", "Resgate necessário").',
    ],
    codigoInicialPython:
      'descolar(3)\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 3 } }],
      },
    },
    objetos: {
      nevoeiro: true,
      visao: [
        { tipo: 'pessoa', etiqueta: 'Caminhante Perdido', x: 3, y: 7, cor: 'laranja', temperatura: 37 },
      ],
    },
    criarEstadoVerificacao() {
      return { termica: false };
    },
    verificar(drone, objetos, estado) {
      if (drone.modoTermico) estado.termica = true;
      const pessoa = objetos.visao[0];
      const concluidas = [
        Boolean(estado.termica),
        Boolean(pessoa?.inspetado),
        Boolean(pessoa?.alertado),
      ];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-11',
    numero: 11,
    fase: 3,
    titulo: 'Operação Noturna (2 Pessoas)',
    cenario: 'noite',
    objetivo:
      'Durante a noite, liga o LED amarelo para sinalizar o drone, usa a câmara térmica e localiza as 2 pessoas perdidas.',
    tarefas: [
      'Ligar o LED de sinalização e a câmara térmica',
      'Localizar e inspecionar a 1.ª pessoa em (-3, 4)',
      'Localizar, inspecionar e alertar a 2.ª pessoa em (4, 7)',
    ],
    dicas: [
      'Usa led("#feca1d") e camara_termica(True).',
      'Visita (-3, 4) e (4, 7), executa inspecionar() em cada uma e alerta("pessoa").',
    ],
    codigoInicialPython:
      'descolar(3)\nled("#feca1d")\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 3 } }],
      },
    },
    objetos: {
      noite: true,
      visao: [
        { tipo: 'pessoa', etiqueta: 'Pessoa A', x: -3, y: 4, cor: 'laranja', temperatura: 36.8 },
        { tipo: 'pessoa', etiqueta: 'Pessoa B', x: 4, y: 7, cor: 'vermelho', temperatura: 37.2 },
      ],
    },
    criarEstadoVerificacao() {
      return { termica: false };
    },
    verificar(drone, objetos, estado) {
      if (drone.modoTermico) estado.termica = true;
      const p0 = objetos.visao[0];
      const p1 = objetos.visao[1];
      const concluidas = [
        Boolean(estado.termica),
        Boolean(p0?.inspetado),
        Boolean(p1?.inspetado && (p0?.alertado || p1?.alertado)),
      ];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-12',
    numero: 12,
    fase: 3,
    titulo: 'Caçador de Falsos Alarmes',
    cenario: 'termica',
    objetivo:
      'Um objeto brilhante em (0, 5) deu sinal visual suspeito. Usa a câmara térmica para verificar a temperatura e regista o falso alarme!',
    tarefas: [
      'Ativar a câmara térmica e inspecionar o objeto em (0, 5)',
      'Confirmar temperatura fria (< 25°C)',
      'Emitir alerta("falso_alarme", "Chapa metálica fria")',
    ],
    dicas: [
      'Uma chapa metálica brilha ao sol mas está fria (~16°C) na câmara térmica.',
      'Chama alerta("falso_alarme", "Reflexo metálico sem calor") — repara na janela cinzenta de aviso grave!',
    ],
    codigoInicialPython:
      'descolar(2.5)\ncamara_termica(True)\ninclinar(-30)\nfrente(4)\ninspecionar()\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2.5 } }],
      },
    },
    objetos: {
      visao: [
        {
          tipo: 'falso_alarme',
          etiqueta: 'Chapa Metálica Refletora',
          x: 0,
          y: 5,
          cor: 'cinzento',
          temperatura: 16.5,
          falsoAlarme: true,
        },
      ],
    },
    criarEstadoVerificacao() {
      return { termica: false };
    },
    verificar(drone, objetos, estado) {
      if (drone.modoTermico) estado.termica = true;
      const alvo = objetos.visao[0];
      const falsoRegistado = drone.alertasEmitidos.some(
        (a) => a.falsoAlarme && a.tipo.toLowerCase().includes('falso')
      );
      const concluidas = [
        Boolean(estado.termica),
        Boolean(alvo?.inspetado),
        falsoRegistado,
      ];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-13',
    numero: 13,
    fase: 3,
    titulo: 'Vigilância Florestal Dupla',
    cenario: 'termica',
    objetivo:
      'Há dois pontos suspeitos: (-3, 5) e (3, 5). Usa temperatura_alvo() para distinguir o incêndio real do falso alarme!',
    tarefas: [
      'Inspecionar os 2 pontos com câmara térmica ativa',
      'Emitir alerta("incendio") no ponto quente (> 60°C)',
      'Emitir alerta("falso_alarme") no ponto frio (< 25°C)',
    ],
    dicas: [
      'Usa if temperatura_alvo() > 50: alerta("incendio") else: alerta("falso_alarme").',
      'Os dois pontos ficam em (-3, 5) e (3, 5).',
    ],
    codigoInicialPython:
      'descolar(3)\ncamara_termica(True)\ninclinar(-30)\n# Verifica (-3, 5) e (3, 5) com temperatura_alvo()\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 3 } }],
      },
    },
    objetos: {
      visao: [
        {
          tipo: 'falso_alarme',
          etiqueta: 'Painel Solar Frio',
          x: -3,
          y: 5,
          cor: 'cinzento',
          temperatura: 18,
          falsoAlarme: true,
        },
        {
          tipo: 'incendio',
          etiqueta: 'Foco Florestal',
          x: 3,
          y: 5,
          cor: 'vermelho',
          temperatura: 95,
        },
      ],
    },
    criarEstadoVerificacao() {
      return { termica: false };
    },
    verificar(drone, objetos, estado) {
      if (drone.modoTermico) estado.termica = true;
      const f = objetos.visao[0];
      const i = objetos.visao[1];
      const ambosInsp = Boolean(estado.termica && f?.inspetado && i?.inspetado);
      const alertouIncendio = drone.alertasEmitidos.some(
        (a) => !a.falsoAlarme && a.tipo.toLowerCase().includes('incend')
      );
      const alertouFalso = drone.alertasEmitidos.some(
        (a) => a.falsoAlarme && a.tipo.toLowerCase().includes('falso')
      );
      const concluidas = [ambosInsp, alertouIncendio, alertouFalso];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-14',
    numero: 14,
    fase: 3,
    titulo: 'Proteção Animal na Pista',
    cenario: 'termica',
    objetivo:
      'Um animal selvagem (38,5°C) entrou na zona de voo em (0, 5). Deteta-o com a câmara, emite o alerta e contorna-o até (0, 9).',
    tarefas: [
      'Inspecionar o animal em (0, 5)',
      'Emitir alerta("animal", "Animal na pista")',
      'Contornar em segurança e aterrar em (0, 9)',
    ],
    dicas: [
      'Para em (0, 3), inspeciona o animal e emite alerta("animal").',
      'Desvia 2.5 m para o lado, avança e regressa a (0, 9) para aterrar.',
    ],
    codigoInicialPython: 'descolar(2)\ncamara_termica(True)\ninclinar(-25)\nfrente(3)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2 } }],
      },
    },
    objetos: {
      visao: [
        { tipo: 'animal', etiqueta: 'Corço na Pista', x: 0, y: 5, cor: 'laranja', temperatura: 38.5 },
      ],
      alvos: [{ x: 0, y: 9, cor: 0x79c4a3 }],
    },
    criarEstadoVerificacao() {
      return { aterrou: false };
    },
    verificar(drone, objetos, estado) {
      const animal = objetos.visao[0];
      const alertou = Boolean(animal?.alertado || drone.alertasEmitidos.some((a) => !a.falsoAlarme));
      const distMeta = distancia2D(drone.pos, { x: 0, y: 9 });
      if (animal?.inspetado && alertou && !drone.emVoo && drone.pos.z < 0.1 && distMeta < 1.0) {
        estado.aterrou = true;
      }
      const concluidas = [Boolean(animal?.inspetado), alertou, Boolean(estado.aterrou)];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-15',
    numero: 15,
    fase: 3,
    titulo: 'Inspeção de Comboio de Veículos',
    cenario: 'termica',
    objetivo:
      'Inspeciona os 2 veículos em (-2, 5) e (2, 7), fotografa o veículo com motor quente (52°C) e reporta com alerta("veiculo").',
    tarefas: [
      'Inspecionar os 2 veículos com câmara térmica',
      'Emitir alerta("veiculo") junto do veículo quente em (2, 7)',
      'Captar fotografia aérea',
    ],
    dicas: [
      'O veículo em (-2, 5) está desligado (17°C); o veículo em (2, 7) tem o motor quente (52°C).',
      'Faz foto() e alerta("veiculo", "Motor sobreaquecido") em (2, 7).',
    ],
    codigoInicialPython: 'descolar(2.5)\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2.5 } }],
      },
    },
    objetos: {
      visao: [
        { tipo: 'veiculo', etiqueta: 'Viatura Desligada', x: -2, y: 5, cor: 'cinzento', temperatura: 17 },
        { tipo: 'veiculo', etiqueta: 'Viatura Motor Quente', x: 2, y: 7, cor: 'vermelho', temperatura: 52 },
      ],
    },
    criarEstadoVerificacao() {
      return {};
    },
    verificar(drone, objetos) {
      const v0 = objetos.visao[0];
      const v1 = objetos.visao[1];
      const concluidas = [
        Boolean(v0?.inspetado && v1?.inspetado),
        Boolean(v1?.alertado),
        drone.fotosCaptadas >= 1,
      ];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-16',
    numero: 16,
    fase: 3,
    titulo: 'Corredor de Emergência',
    cenario: 'visao',
    objetivo:
      'Atravessa os 2 arcos, contorna o obstáculo em (0, 6.5) e localiza com câmara térmica a pessoa em (0, 10).',
    tarefas: [
      'Atravessar o 1.º arco (0, 3, 2) e o 2.º arco (2, 7, 2)',
      'Inspecionar a pessoa perdida em (0, 10) com térmica ligada',
      'Emitir alerta("pessoa") na chegada',
    ],
    dicas: [
      'Usa os arcos para orientar o corredor de voo e contorna a torre em (0, 6.5) pelo arco (2, 7, 2).',
      'Em (0, 10), ativa camara_termica(True), faz inspecionar() e alerta("pessoa").',
    ],
    codigoInicialPython: 'descolar(2)\ncamara_termica(True)\ninclinar(-20)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2 } }],
      },
    },
    objetos: {
      arcos: [
        { x: 0, y: 3, z: 2, rotacaoRad: 0 },
        { x: 2, y: 7, z: 2, rotacaoRad: 0 },
      ],
      visao: [
        { tipo: 'obstaculo', etiqueta: 'Poste Central', x: 0, y: 6.5, cor: 'laranja', temperatura: 19 },
        { tipo: 'pessoa', etiqueta: 'Vítima na Meta', x: 0, y: 10, cor: 'vermelho', temperatura: 37 },
      ],
    },
    criarEstadoVerificacao() {
      return { arcos: [false, false] };
    },
    verificar(drone, objetos, estado, _comandos, aoApanharEstrela) {
      const arcos = estado.arcos as boolean[];
      objetos.arcos.forEach((arco, i) => {
        if (!arco.atravessado && distancia3D(drone.pos, arco.posSim) < 0.9) {
          arco.atravessado = true;
          arcos[i] = true;
          arco.aro.material.color.setHex(0x79c4a3);
          arco.aro.material.emissive.setHex(0x79c4a3);
          aoApanharEstrela?.();
        }
      });
      const pessoa = objetos.visao[1];
      const concluidas = [
        arcos[0] && arcos[1],
        Boolean(drone.modoTermico && pessoa?.inspetado),
        Boolean(pessoa?.alertado),
      ];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-17',
    numero: 17,
    fase: 3,
    titulo: 'Triagem de Crise (3 Alvos)',
    cenario: 'termica',
    objetivo:
      'Avalia 3 sinais no terreno: um incêndio em (-4, 5), um falso alarme em (0, 6) e uma pessoa perdida em (4, 5). Classifica cada um corretamente!',
    tarefas: [
      'Inspecionar os 3 alvos com a câmara térmica ligada',
      'Emitir alerta("incendio") em (-4, 5) e alerta("pessoa") em (4, 5)',
      'Emitir alerta("falso_alarme") no refletor frio em (0, 6)',
    ],
    dicas: [
      'Percorre os pontos (-4, 5), (0, 6) e (4, 5).',
      'Confirma a temperatura de cada alvo antes de disparar o alerta respetivo.',
    ],
    codigoInicialPython:
      'descolar(3)\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 3 } }],
      },
    },
    objetos: {
      visao: [
        { tipo: 'incendio', etiqueta: 'Foco Oeste', x: -4, y: 5, cor: 'vermelho', temperatura: 94 },
        {
          tipo: 'falso_alarme',
          etiqueta: 'Espelho/Chapa Fria',
          x: 0,
          y: 6,
          cor: 'cinzento',
          temperatura: 16,
          falsoAlarme: true,
        },
        { tipo: 'pessoa', etiqueta: 'Pessoa Este', x: 4, y: 5, cor: 'laranja', temperatura: 37 },
      ],
    },
    criarEstadoVerificacao() {
      return {};
    },
    verificar(drone, objetos) {
      const todosInsp = objetos.visao.every((v) => v.inspetado);
      const incOk = Boolean(objetos.visao[0]?.alertado);
      const falsoOk = drone.alertasEmitidos.some(
        (a) => a.falsoAlarme && a.tipo.toLowerCase().includes('falso')
      );
      const pessoaOk = Boolean(objetos.visao[2]?.alertado);
      const concluidas = [todosInsp, incOk && pessoaOk, falsoOk];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-18',
    numero: 18,
    fase: 3,
    titulo: 'Missão Final Viriato (Operação Completa)',
    cenario: 'noite-nevoeiro',
    objetivo:
      'Operação noturna com nevoeiro: ativa térmica, recolhe as 2 estrelas de rota, distingue o falso alarme da pessoa perdida, tira foto e aterra na base!',
    tarefas: [
      'Recolher as 2 estrelas em (0, 3, 2.5) e (3, 6, 2.5) com térmica ligada',
      'Inspecionar e classificar o falso alarme (3, 8) e a pessoa perdida (-3, 8)',
      'Captar fotografia e aterrar na pista inicial (0, 0)',
    ],
    dicas: [
      'Liga led("#00a3ad") e camara_termica(True) logo após descolar.',
      'Passa pelas duas estrelas, verifica (3, 8) com alerta("falso_alarme") e (-3, 8) com alerta("pessoa").',
      'Capta foto() e regressa a (0, 0) para aterrar().',
    ],
    codigoInicialPython:
      'descolar(2.5)\nled("#00a3ad")\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 2.5 } }],
      },
    },
    objetos: {
      noite: true,
      nevoeiro: true,
      estrelas: [
        { x: 0, y: 3, z: 2.5 },
        { x: 3, y: 6, z: 2.5 },
      ],
      alvos: [{ x: 0, y: 0, cor: 0xfeca1d }],
      visao: [
        {
          tipo: 'falso_alarme',
          etiqueta: 'Sucata Metálica',
          x: 3,
          y: 8,
          cor: 'cinzento',
          temperatura: 15,
          falsoAlarme: true,
        },
        {
          tipo: 'pessoa',
          etiqueta: 'Sobrevivente',
          x: -3,
          y: 8,
          cor: 'laranja',
          temperatura: 37.1,
        },
      ],
    },
    criarEstadoVerificacao() {
      return { estrelas: [false, false], aterrouBase: false };
    },
    verificar(drone, objetos, estado, _comandos, aoApanharEstrela) {
      const estrelas = estado.estrelas as boolean[];
      objetos.estrelas.forEach((est, i) => {
        if (!est.userData.recolhida && distancia3D(drone.pos, est.userData.posSim) < 1.0) {
          est.userData.recolhida = true;
          est.visible = false;
          estrelas[i] = true;
          aoApanharEstrela?.();
        }
      });

      const falsoOk =
        Boolean(objetos.visao[0]?.inspetado) &&
        drone.alertasEmitidos.some((a) => a.falsoAlarme && a.tipo.toLowerCase().includes('falso'));
      const pessoaOk = Boolean(objetos.visao[1]?.inspetado && objetos.visao[1]?.alertado);
      const distBase = distancia2D(drone.pos, { x: 0, y: 0 });
      if (
        estrelas.every(Boolean) &&
        falsoOk &&
        pessoaOk &&
        drone.fotosCaptadas >= 1 &&
        !drone.emVoo &&
        drone.pos.z < 0.1 &&
        distBase < 1.0
      ) {
        estado.aterrouBase = true;
      }

      const concluidas = [
        Boolean(drone.modoTermico && estrelas[0] && estrelas[1]),
        falsoOk && pessoaOk,
        Boolean(drone.fotosCaptadas >= 1 && estado.aterrouBase),
      ];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  // ==========================================
  // FASE 4 — ROSSIO DE VISEU (MISSÕES 19 A 22) + ESPETÁCULO DE DRONES (23)
  // ==========================================
  {
    id: 'missao-19',
    numero: 19,
    fase: 4,
    titulo: 'Rossio I: Reconhecimento da Praça',
    cenario: 'rossio',
    objetivo:
      'Sobrevoa o Rossio de Viseu acima da fonte central e recolhe as 3 estrelas sem colidir com os edifícios ou árvores.',
    tarefas: [
      'Recolher a 1.ª estrela sobre a Fonte do Rossio (0, 5, 3.2)',
      'Recolher as estrelas laterais (-4, 6, 3.5) e (4, 6, 3.5)',
      'Aterrar em segurança na praça sem colisões',
    ],
    dicas: [
      'Descola para pelo menos 3.2 m de altura para passar com segurança sobre a Fonte do Rossio em (0, 5).',
      'Passa por (-4, 6, 3.5) e (4, 6, 3.5) evitando as copas das árvores em (-6.5, 8) e (6.5, 8).',
      'Regressa a uma zona livre da calçada (ex.: (0, 1)) e executa aterrar().',
    ],
    codigoInicialPython:
      'descolar(3.5)\nfrente(5)\n# Recolhe as estrelas em (-4, 6, 3.5) e (4, 6, 3.5) e aterra!\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 3.5 },
            next: { block: { type: 'viriato_frente', fields: { DIST: 5 } } },
          },
        ],
      },
    },
    objetos: {
      cenario: 'rossio',
      estrelas: [
        { x: 0, y: 5, z: 3.2 },
        { x: -4, y: 6, z: 3.5 },
        { x: 4, y: 6, z: 3.5 },
      ],
      alvos: [{ x: 0, y: 1, cor: 0x79c4a3 }],
    },
    criarEstadoVerificacao() {
      return { estrelas: [false, false, false], aterrou: false };
    },
    verificar(drone, objetos, estado, _comandos, aoApanharEstrela) {
      const ests = estado.estrelas as boolean[];
      objetos.estrelas.forEach((est, i) => {
        if (!est.userData.recolhida && distancia3D(drone.pos, est.userData.posSim) < 0.95) {
          est.userData.recolhida = true;
          est.visible = false;
          ests[i] = true;
          aoApanharEstrela?.();
        }
      });
      if (ests.every(Boolean) && !drone.emVoo && drone.pos.z < 0.1) {
        estado.aterrou = true;
      }
      const concluidas = [ests[0], ests[1] && ests[2], Boolean(estado.aterrou)];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? (drone.colidiu ? 2 : 3) : 0 };
    },
  },

  {
    id: 'missao-20',
    numero: 20,
    fase: 4,
    titulo: 'Rossio II: Inspeção Patrimonial',
    cenario: 'rossio',
    objetivo:
      'Inspeciona os dois pontos históricos do Rossio — o Marcador da Fonte (0, 3) e a Fachada dos Paços do Concelho (0, 9.5) — e tira uma fotografia aérea.',
    tarefas: [
      'Inspecionar a Fonte do Rossio junto a (0, 3)',
      'Inspecionar a Fachada dos Paços do Concelho junto a (0, 9.5)',
      'Captar uma fotografia aérea do património com foto()',
    ],
    dicas: [
      'Sobe acima de 3 m para contornar a fonte pelo ar, ou passa pelos lados para chegar a (0, 9.5).',
      'Inclina a câmara (-25°) e chama inspecionar() em cada ponto.',
      'Chama foto() em frente aos Paços do Concelho sem colidir com a fachada em y=12.',
    ],
    codigoInicialPython:
      'descolar(3)\ninclinar(-25)\nfrente(2.5)\ninspecionar()\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 3 },
            next: { block: { type: 'viriato_inclinar', fields: { GRAUS: -25 } } },
          },
        ],
      },
    },
    objetos: {
      cenario: 'rossio',
      visao: [
        { tipo: 'marcador', etiqueta: 'Fonte do Rossio', x: 0, y: 3, cor: 'azul', temperatura: 19 },
        { tipo: 'marcador', etiqueta: 'Paços do Concelho', x: 0, y: 9.5, cor: 'amarelo', temperatura: 21 },
      ],
    },
    criarEstadoVerificacao() {
      return {};
    },
    verificar(drone, objetos) {
      const m0 = Boolean(objetos.visao[0]?.inspetado);
      const m1 = Boolean(objetos.visao[1]?.inspetado);
      const foto = drone.fotosCaptadas >= 1;
      const concluidas = [m0, m1, foto];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? (drone.colidiu ? 2 : 3) : 0 };
    },
  },

  {
    id: 'missao-21',
    numero: 21,
    fase: 4,
    titulo: 'Rossio III: Vigilância Térmica Urbana',
    cenario: 'rossio',
    objetivo:
      'Um evento no Rossio gerou dois alertas: um foco de calor junto à esplanada (-4, 4) e um reflexo metálico frio (4, 4). Classifica ambos com a câmara térmica!',
    tarefas: [
      'Ligar a câmara térmica e inspecionar (-4, 4) e (4, 4)',
      'Emitir alerta("foco_calor") no foco quente em (-4, 4)',
      'Emitir alerta("falso_alarme") no refletor frio em (4, 4)',
    ],
    dicas: [
      'Ativa camara_termica(True) e inclina a câmara para baixo (-30°).',
      'Usa temperatura_alvo() em cada ponto: acima de 50°C é foco_calor; abaixo de 25°C é falso_alarme.',
    ],
    codigoInicialPython:
      'descolar(3)\ncamara_termica(True)\ninclinar(-30)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 3 },
            next: { block: { type: 'viriato_termica', fields: { ATIVA: 'TRUE' } } },
          },
        ],
      },
    },
    objetos: {
      cenario: 'rossio',
      visao: [
        { tipo: 'foco_calor', etiqueta: 'Aquecedor / Brasa', x: -4, y: 4, cor: 'laranja', temperatura: 86 },
        {
          tipo: 'falso_alarme',
          etiqueta: 'Toldo Metálico Frio',
          x: 4,
          y: 4,
          cor: 'cinzento',
          temperatura: 17,
          falsoAlarme: true,
        },
      ],
    },
    criarEstadoVerificacao() {
      return {};
    },
    verificar(drone, objetos) {
      const v0 = objetos.visao[0];
      const v1 = objetos.visao[1];
      const inspOk = Boolean(drone.modoTermico && v0?.inspetado && v1?.inspetado);
      const calorOk = Boolean(v0?.alertado && drone.alertasEmitidos.some((a) => !a.falsoAlarme));
      const falsoOk = drone.alertasEmitidos.some(
        (a) => a.falsoAlarme && a.tipo.toLowerCase().includes('falso')
      );
      const concluidas = [inspOk, calorOk, falsoOk];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  {
    id: 'missao-22',
    numero: 22,
    fase: 4,
    titulo: 'Rossio IV: Circuito Aéreo do Rossio',
    cenario: 'rossio',
    objetivo:
      'Percorre o circuito panorâmico de 3 arcos sobre o Rossio de Viseu sem bater nos edifícios ou árvores e aterra na base.',
    tarefas: [
      'Atravessar o 1.º arco em (-3.5, 4, 3.5)',
      'Atravessar o 2.º arco (0, 8.5, 4.2) e o 3.º arco (3.5, 4, 3.5)',
      'Aterrar na zona inicial (0, 0) sem colisões',
    ],
    dicas: [
      'Os arcos formam um circuito em torno da Fonte do Rossio a 3.5–4.2 metros de altura.',
      'Mantém altitude segura (> 3.2 m) para nunca tocar nas árvores ou na fonte.',
      'No fim regressa a (0, 0) e executa aterrar().',
    ],
    codigoInicialPython:
      'descolar(3.5)\n# Atravessa (-3.5, 4, 3.5) -> (0, 8.5, 4.2) -> (3.5, 4, 3.5)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [{ type: 'viriato_descolar', x: 30, y: 30, fields: { ALTURA: 3.5 } }],
      },
    },
    objetos: {
      cenario: 'rossio',
      arcos: [
        { x: -3.5, y: 4, z: 3.5, rotacaoRad: 0 },
        { x: 0, y: 8.5, z: 4.2, rotacaoRad: Math.PI / 2 },
        { x: 3.5, y: 4, z: 3.5, rotacaoRad: 0 },
      ],
      alvos: [{ x: 0, y: 0, cor: 0xfeca1d }],
    },
    criarEstadoVerificacao() {
      return { arcos: [false, false, false], aterrou: false };
    },
    verificar(drone, objetos, estado, _comandos, aoApanharEstrela) {
      const arcos = estado.arcos as boolean[];
      objetos.arcos.forEach((arco, i) => {
        if (!arco.atravessado && distancia3D(drone.pos, arco.posSim) < 1.0) {
          arco.atravessado = true;
          arcos[i] = true;
          arco.aro.material.color.setHex(0x79c4a3);
          arco.aro.material.emissive.setHex(0x79c4a3);
          aoApanharEstrela?.();
        }
      });
      const distBase = distancia2D(drone.pos, { x: 0, y: 0 });
      if (arcos.every(Boolean) && !drone.emVoo && drone.pos.z < 0.1 && distBase < 1.0) {
        estado.aterrou = true;
      }
      const concluidas = [arcos[0], arcos[1] && arcos[2], Boolean(estado.aterrou)];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? (drone.colidiu ? 2 : 3) : 0 };
    },
  },

  {
    id: 'missao-23',
    numero: 23,
    fase: 4,
    titulo: 'Espetáculo de Drones (Enxame LOD)',
    cenario: 'espetaculo',
    objetivo:
      'Coreografa um espetáculo noturno com um enxame de drones: executa pelo menos 2 formações, altera 2 cores e regista uma fotografia.',
    tarefas: [
      'Iniciar o enxame com pelo menos 8 drones (enxame_iniciar(12))',
      'Executar pelo menos 2 formações diferentes (ex.: circulo, coracao, estrela, viriato)',
      'Aplicar pelo menos 2 cores (ou arco_iris) e tirar fotografia com foto()',
    ],
    dicas: [
      'Usa enxame_iniciar(12) para levantar os 12 drones do enxame.',
      'Combina enxame_formacao("circulo") e enxame_formacao("coracao") (ou "estrela", "viriato", "espiral").',
      'Usa enxame_cor("amarelo"), enxame_cor("arco_iris") e fecha com foto() e enxame_aterrar().',
    ],
    codigoInicialPython:
      'descolar(2)\nenxame_iniciar(12)\nenxame_cor("turquesa")\nenxame_formacao("circulo", 4.5, 3.6)\n# Experimenta "coracao", "estrela", "viriato" e "arco_iris"!\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_enxame_iniciar',
            x: 30,
            y: 30,
            fields: { QTD: 12 },
            next: {
              block: {
                type: 'viriato_enxame_cor',
                fields: { COR: 'turquesa' },
                next: {
                  block: {
                    type: 'viriato_enxame_formacao',
                    fields: { FORMACAO: 'circulo', ALTURA: 4.5 },
                  },
                },
              },
            },
          },
        ],
      },
    },
    objetos: {
      cenario: 'espetaculo',
      noite: true,
    },
    criarEstadoVerificacao() {
      return { iniciado: false, formacoesOk: false, coresFotoOk: false };
    },
    verificar(drone, _objetos, estado, _comandos, _aoEstrela, enxame) {
      if (enxame && enxame.quantidade >= 8) {
        estado.iniciado = true;
      }
      if (enxame && enxame.formacoesExecutadas.length >= 2) {
        estado.formacoesOk = true;
      }
      if (enxame && enxame.coresUsadas.length >= 2 && drone.fotosCaptadas >= 1) {
        estado.coresFotoOk = true;
      }
      const concluidas = [
        Boolean(estado.iniciado),
        Boolean(estado.formacoesOk),
        Boolean(estado.coresFotoOk),
      ];
      const terminada = concluidas.every(Boolean);
      return { concluidas, terminada, estrelas: terminada ? 3 : 0 };
    },
  },

  // ==========================================
  // VOO LIVRE (EXPLORAÇÃO MANUAL OU POR CÓDIGO)
  // ==========================================
  {
    id: 'voo-livre',
    numero: 0,
    titulo: 'Voo Livre',
    cenario: 'treino',
    modoLivre: true,
    objetivo:
      'Explora livremente o cenário 3D sem restrições de tarefas ou objetivos, com comandos manuais, câmara térmica ou código.',
    tarefas: [],
    dicas: [
      'Usa os controlos manuais no ecrã ou o teclado (W/A/S/D, Q/E, Espaço/Shift, V para descolar/aterrar) para pilotar em direto.',
      'Podes experimentar a câmara térmica no painel da Câmara de Bordo ou chamar alerta() em Python.',
      'Carrega em Focar Drone ou arrasta com o rato para observar o drone de qualquer ângulo.',
    ],
    codigoInicialPython:
      '# Modo Voo Livre — explora sem restrições!\ndescolar(2)\nvelocidade(4)\nfrente(3)\nrodar_dir(90)\n',
    blocosIniciais: {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'viriato_descolar',
            x: 30,
            y: 30,
            fields: { ALTURA: 2 },
          },
        ],
      },
    },
    objetos: {},
    criarEstadoVerificacao() {
      return {};
    },
    verificar() {
      return { concluidas: [], terminada: false, estrelas: 0 };
    },
  },
];
