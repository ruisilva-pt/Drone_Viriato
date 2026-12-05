import React, { useEffect, useRef } from 'react';
import * as Blockly from 'blockly';
import { pythonGenerator, Order } from 'blockly/python';
import * as Pt from 'blockly/msg/pt';

let blocosRegistados = false;

function criarIconeSvg(conteudoInterno: string, fundo = 'rgba(0,0,0,0.22)'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="46" viewBox="0 0 46 46">
    <rect x="2" y="2" width="42" height="42" rx="11" fill="${fundo}" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
    ${conteudoInterno}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const ICONES_PRE = {
  descolar: criarIconeSvg(`
    <rect x="10" y="34" width="26" height="4" rx="2" fill="#FECA1D"/>
    <path d="M23 9 L31 19 H26 V29 H20 V19 H15 Z" fill="#FFFFFF"/>
    <circle cx="15" cy="29" r="2.2" fill="#79C4A3"/>
    <circle cx="31" cy="29" r="2.2" fill="#79C4A3"/>
  `),
  aterrar: criarIconeSvg(`
    <rect x="10" y="34" width="26" height="4" rx="2" fill="#79C4A3"/>
    <path d="M23 30 L31 20 H26 V10 H20 V20 H15 Z" fill="#FECA1D"/>
  `),
  frente: criarIconeSvg(`
    <path d="M23 8 L34 21 H27 V36 H19 V21 H12 Z" fill="#FFFFFF"/>
  `),
  tras: criarIconeSvg(`
    <path d="M23 38 L34 25 H27 V10 H19 V25 H12 Z" fill="#FFFFFF"/>
  `),
  esquerda: criarIconeSvg(`
    <path d="M8 23 L21 12 V19 H36 V27 H21 V34 Z" fill="#FFFFFF"/>
  `),
  direita: criarIconeSvg(`
    <path d="M38 23 L25 12 V19 H10 V27 H25 V34 Z" fill="#FFFFFF"/>
  `),
  subir: criarIconeSvg(`
    <path d="M12 24 C10 24 8 22 9 19 C10 16 13 15 15 16 C17 12 22 11 25 14 C28 13 32 15 32 19 C35 19 37 22 35 24 Z" fill="rgba(255,255,255,0.28)"/>
    <path d="M23 11 L31 21 H26 V36 H20 V21 H15 Z" fill="#FECA1D"/>
  `),
  descer: criarIconeSvg(`
    <path d="M9 36 H37" stroke="#79C4A3" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M23 32 L31 22 H26 V10 H20 V22 H15 Z" fill="#FFFFFF"/>
  `),
  rodarEsq: criarIconeSvg(`
    <path d="M29 14 A11 11 0 1 1 13 24" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    <path d="M23 9 L31 14 L25 21 Z" fill="#FECA1D"/>
  `),
  rodarDir: criarIconeSvg(`
    <path d="M17 14 A11 11 0 1 0 33 24" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    <path d="M23 9 L15 14 L21 21 Z" fill="#FECA1D"/>
  `),
  repetir: criarIconeSvg(`
    <path d="M14 19 A10 10 0 0 1 32 17" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M32 27 A10 10 0 0 1 14 29" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M33 12 L34 20 L26 18 Z" fill="#FECA1D"/>
    <path d="M13 34 L12 26 L20 28 Z" fill="#FECA1D"/>
  `),
  foto: criarIconeSvg(`
    <rect x="9" y="15" width="28" height="20" rx="4" fill="#FFFFFF"/>
    <rect x="17" y="11" width="12" height="5" rx="2" fill="#FFFFFF"/>
    <circle cx="23" cy="25" r="6" fill="#007680"/>
    <circle cx="23" cy="25" r="3" fill="#FECA1D"/>
    <circle cx="32" cy="19" r="1.8" fill="#F57B20"/>
  `),
  led: criarIconeSvg(`
    <circle cx="23" cy="20" r="9" fill="#FECA1D"/>
    <rect x="19" y="29" width="8" height="6" rx="2" fill="#FFFFFF"/>
    <path d="M23 6 V9 M10 20 H13 M33 20 H36 M14 11 L16 13 M32 11 L30 13" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
  `),
  esperar: criarIconeSvg(`
    <circle cx="23" cy="23" r="12" fill="none" stroke="#FFFFFF" stroke-width="3.2"/>
    <path d="M23 15 V23 L29 26" fill="none" stroke="#FECA1D" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  `),
  termica: criarIconeSvg(`
    <rect x="20" y="9" width="6" height="20" rx="3" fill="#FFFFFF"/>
    <circle cx="23" cy="31" r="6" fill="#F57B20"/>
    <circle cx="23" cy="31" r="3" fill="#FECA1D"/>
    <path d="M29 14 H34 M29 20 H34" stroke="#FECA1D" stroke-width="2.2" stroke-linecap="round"/>
  `),
  inspecionar: criarIconeSvg(`
    <circle cx="20" cy="20" r="9" fill="none" stroke="#FFFFFF" stroke-width="3.2"/>
    <path d="M27 27 L35 35" stroke="#FECA1D" stroke-width="3.8" stroke-linecap="round"/>
    <circle cx="20" cy="20" r="3.5" fill="#79C4A3"/>
  `),
  alerta: criarIconeSvg(`
    <path d="M23 10 C17 10 14 15 14 21 V28 L10 32 H36 L32 28 V21 C32 15 29 10 23 10 Z" fill="#FECA1D"/>
    <circle cx="23" cy="35" r="3" fill="#FFFFFF"/>
  `),
  inclinar: criarIconeSvg(`
    <rect x="11" y="13" width="18" height="12" rx="3" fill="#FFFFFF"/>
    <path d="M26 27 L34 35 M34 35 H27 M34 35 V28" fill="none" stroke="#FECA1D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  `),
  enxame: criarIconeSvg(`
    <circle cx="14" cy="15" r="4" fill="#FECA1D"/>
    <circle cx="32" cy="15" r="4" fill="#00A3AD"/>
    <circle cx="23" cy="24" r="4.5" fill="#79C4A3"/>
    <circle cx="14" cy="33" r="4" fill="#F57B20"/>
    <circle cx="32" cy="33" r="4" fill="#FFFFFF"/>
  `),
  formacao: criarIconeSvg(`
    <polygon points="23,9 36,23 23,37 10,23" fill="none" stroke="#FECA1D" stroke-width="3"/>
    <circle cx="23" cy="9" r="3" fill="#FFFFFF"/>
    <circle cx="36" cy="23" r="3" fill="#FFFFFF"/>
    <circle cx="23" cy="37" r="3" fill="#FFFFFF"/>
    <circle cx="10" cy="23" r="3" fill="#FFFFFF"/>
  `),
};

const OPCOES_PASSOS: Array<[string, string]> = [
  ['1', '1'],
  ['2', '2'],
  ['3', '3'],
  ['4', '4'],
  ['5', '5'],
  ['6', '6'],
];

const OPCOES_ANGULOS: Array<[string, string]> = [
  ['90°', '90'],
  ['180°', '180'],
  ['45°', '45'],
];

function registarBlocosViriato(): void {
  if (blocosRegistados) return;
  blocosRegistados = true;

  Blockly.setLocale(Pt as unknown as Record<string, string>);

  const corVoo = '#007680';
  const corCamara = '#f57b20';
  const corEstado = '#2d8f6f';
  const corCiclo = '#c98a00';

  Blockly.defineBlocksWithJsonArray([
    // --- Blocos com texto (1.º, 2.º e 3.º Ciclo) ---
    {
      type: 'viriato_descolar',
      message0: 'descolar até %1 m',
      args0: [{ type: 'field_number', name: 'ALTURA', value: 2, min: 0.5, max: 15, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
      tooltip: 'Faz o drone descolar até à altura indicada.',
    },
    {
      type: 'viriato_aterrar',
      message0: 'aterrar',
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
      tooltip: 'Aterra o drone suavemente na posição atual.',
    },
    {
      type: 'viriato_frente',
      message0: 'voar frente %1 m',
      args0: [{ type: 'field_number', name: 'DIST', value: 2, min: 0.5, max: 20, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_tras',
      message0: 'voar trás %1 m',
      args0: [{ type: 'field_number', name: 'DIST', value: 2, min: 0.5, max: 20, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_esquerda',
      message0: 'voar esquerda %1 m',
      args0: [{ type: 'field_number', name: 'DIST', value: 2, min: 0.5, max: 20, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_direita',
      message0: 'voar direita %1 m',
      args0: [{ type: 'field_number', name: 'DIST', value: 2, min: 0.5, max: 20, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_subir',
      message0: 'subir %1 m',
      args0: [{ type: 'field_number', name: 'DIST', value: 1, min: 0.5, max: 12, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_descer',
      message0: 'descer %1 m',
      args0: [{ type: 'field_number', name: 'DIST', value: 1, min: 0.5, max: 12, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_rodar_dir',
      message0: 'rodar direita %1 °',
      args0: [{ type: 'field_number', name: 'GRAUS', value: 90, min: 5, max: 360 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_rodar_esq',
      message0: 'rodar esquerda %1 °',
      args0: [{ type: 'field_number', name: 'GRAUS', value: 90, min: 5, max: 360 }],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_ir_para',
      message0: 'ir para x %1 y %2 z %3',
      args0: [
        { type: 'field_number', name: 'X', value: 0 },
        { type: 'field_number', name: 'Y', value: 3 },
        { type: 'field_number', name: 'Z', value: 2, min: 0 },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
    },
    {
      type: 'viriato_velocidade',
      message0: 'velocidade %1 m/s',
      args0: [{ type: 'field_number', name: 'VEL', value: 4, min: 1, max: 12 }],
      previousStatement: null,
      nextStatement: null,
      colour: corEstado,
    },
    {
      type: 'viriato_esperar',
      message0: 'esperar %1 s',
      args0: [{ type: 'field_number', name: 'SEG', value: 1, min: 0.2, max: 10, precision: 0.1 }],
      previousStatement: null,
      nextStatement: null,
      colour: corEstado,
    },
    {
      type: 'viriato_led',
      message0: 'cor do LED %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'COR',
          options: [
            ['Verde-azulado', '#00a3ad'],
            ['Laranja', '#f57b20'],
            ['Amarelo', '#feca1d'],
            ['Verde', '#22c55e'],
            ['Vermelho', '#ef4444'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corEstado,
    },
    {
      type: 'viriato_inclinar',
      message0: 'inclinar câmara %1 °',
      args0: [{ type: 'field_number', name: 'GRAUS', value: -30, min: -90, max: 0 }],
      previousStatement: null,
      nextStatement: null,
      colour: corCamara,
    },
    {
      type: 'viriato_foto',
      message0: 'tirar foto',
      previousStatement: null,
      nextStatement: null,
      colour: corCamara,
    },
    {
      type: 'viriato_distancia',
      message0: 'distância %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'DIR',
          options: [
            ['frente', 'frente'],
            ['trás', 'tras'],
            ['esquerda', 'esquerda'],
            ['direita', 'direita'],
            ['baixo', 'baixo'],
          ],
        },
      ],
      output: 'Number',
      colour: corEstado,
    },
    // --- Blocos de Visão, Câmara Térmica e Alertas (Fase 3) ---
    {
      type: 'viriato_termica',
      message0: 'câmara térmica %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'ATIVA',
          options: [
            ['ligar', 'TRUE'],
            ['desligar', 'FALSE'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#b8431b',
      tooltip: 'Liga ou desliga a câmara térmica.',
    },
    {
      type: 'viriato_inspecionar',
      message0: 'inspecionar alvo à frente',
      previousStatement: null,
      nextStatement: null,
      colour: '#b8431b',
      tooltip: 'Analisa o objeto mais próximo no campo de visão da câmara.',
    },
    {
      type: 'viriato_alerta',
      message0: 'emitir alerta %1 msg %2',
      args0: [
        {
          type: 'field_dropdown',
          name: 'TIPO',
          options: [
            ['incêndio', 'incendio'],
            ['foco de calor', 'foco_calor'],
            ['pessoa perdida', 'pessoa'],
            ['animal na pista', 'animal'],
            ['veículo', 'veiculo'],
            ['obstáculo', 'obstaculo'],
            ['falso alarme', 'falso_alarme'],
          ],
        },
        { type: 'field_input', name: 'MSG', text: 'Ocorrência detetada' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#b91c1c',
      tooltip: 'Abre a janela de alerta com sirene e anúncio de voz do Argos.',
    },
    {
      type: 'viriato_detetar_cor',
      message0: 'detetar cor %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'COR',
          options: [
            ['vermelho', 'vermelho'],
            ['verde', 'verde'],
            ['laranja', 'laranja'],
            ['amarelo', 'amarelo'],
            ['azul', 'azul'],
            ['cinzento', 'cinzento'],
          ],
        },
      ],
      output: 'Boolean',
      colour: '#b8431b',
      tooltip: 'Devolve verdadeiro se existir um alvo com essa cor no campo de visão.',
    },
    {
      type: 'viriato_temperatura',
      message0: 'temperatura do alvo (°C)',
      output: 'Number',
      colour: '#b8431b',
      tooltip: 'Devolve a temperatura medida no centro da câmara em graus Celsius.',
    },
    {
      type: 'viriato_tipo_detetado',
      message0: 'tipo do alvo detetado',
      output: 'String',
      colour: '#b8431b',
      tooltip: 'Devolve o tipo do objeto mais próximo detetado (ou "nenhum").',
    },
    {
      type: 'viriato_contar_objetos',
      message0: 'contar objetos %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'TIPO',
          options: [
            ['todos', 'todos'],
            ['pessoa', 'pessoa'],
            ['incêndio', 'incendio'],
            ['veículo', 'veiculo'],
            ['animal', 'animal'],
            ['obstáculo', 'obstaculo'],
            ['marcador', 'marcador'],
            ['falso alarme', 'falso_alarme'],
          ],
        },
      ],
      output: 'Number',
      colour: '#b8431b',
      tooltip: 'Conta quantos objetos do tipo indicado estão no raio de visão.',
    },

    // --- Blocos de Enxame e Espetáculo (Fase 4) ---
    {
      type: 'viriato_enxame_iniciar',
      message0: 'iniciar enxame com %1 drones',
      args0: [{ type: 'field_number', name: 'QTD', value: 12, min: 4, max: 24 }],
      previousStatement: null,
      nextStatement: null,
      colour: '#6d28d9',
      tooltip: 'Levanta um enxame de drones para formações e espetáculos.',
    },
    {
      type: 'viriato_enxame_formacao',
      message0: 'formação do enxame %1 altura %2 m',
      args0: [
        {
          type: 'field_dropdown',
          name: 'FORMACAO',
          options: [
            ['círculo', 'circulo'],
            ['coração', 'coracao'],
            ['estrela', 'estrela'],
            ['V de Viriato', 'viriato'],
            ['espiral', 'espiral'],
            ['quadrado', 'quadrado'],
            ['linha', 'linha'],
            ['formação em V', 'v'],
          ],
        },
        { type: 'field_number', name: 'ALTURA', value: 4.5, min: 1.5, max: 12, precision: 0.1 },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#6d28d9',
      tooltip: 'Move os drones do enxame para a formação selecionada.',
    },
    {
      type: 'viriato_enxame_cor',
      message0: 'cor do enxame %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'COR',
          options: [
            ['turquesa', 'turquesa'],
            ['amarelo', 'amarelo'],
            ['laranja', 'laranja'],
            ['vermelho', 'vermelho'],
            ['verde', 'verde'],
            ['roxo', 'roxo'],
            ['arco-íris', 'arco_iris'],
            ['branco', 'branco'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#7c3aed',
      tooltip: 'Altera a cor das luzes LED de todo o enxame.',
    },
    {
      type: 'viriato_enxame_mover',
      message0: 'mover enxame dx %1 dy %2 dz %3',
      args0: [
        { type: 'field_number', name: 'DX', value: 0 },
        { type: 'field_number', name: 'DY', value: 0 },
        { type: 'field_number', name: 'DZ', value: 1 },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#6d28d9',
      tooltip: 'Desloca todo o enxame mantendo a formação atual.',
    },
    {
      type: 'viriato_enxame_aterrar',
      message0: 'aterrar enxame',
      previousStatement: null,
      nextStatement: null,
      colour: '#5b21b6',
      tooltip: 'Faz todos os drones do enxame aterrarem suavemente.',
    },

    // --- Blocos visuais com figuras grandes (Pré-escolar, sem necessidade de leitura) ---
    {
      type: 'viriato_pre_descolar',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.descolar, width: 46, height: 46, alt: 'Descolar' },
        { type: 'field_dropdown', name: 'ALTURA', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corVoo,
      tooltip: 'Descolar (subir da pista)',
    },
    {
      type: 'viriato_pre_aterrar',
      message0: '%1',
      args0: [
        { type: 'field_image', src: ICONES_PRE.aterrar, width: 46, height: 46, alt: 'Aterrar' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#c45a11',
      tooltip: 'Aterrar no chão',
    },
    {
      type: 'viriato_pre_frente',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.frente, width: 46, height: 46, alt: 'Frente' },
        { type: 'field_dropdown', name: 'DIST', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#008c99',
      tooltip: 'Voar para a frente',
    },
    {
      type: 'viriato_pre_tras',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.tras, width: 46, height: 46, alt: 'Trás' },
        { type: 'field_dropdown', name: 'DIST', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#008c99',
      tooltip: 'Voar para trás',
    },
    {
      type: 'viriato_pre_esquerda',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.esquerda, width: 46, height: 46, alt: 'Esquerda' },
        { type: 'field_dropdown', name: 'DIST', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#008c99',
      tooltip: 'Voar para a esquerda',
    },
    {
      type: 'viriato_pre_direita',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.direita, width: 46, height: 46, alt: 'Direita' },
        { type: 'field_dropdown', name: 'DIST', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#008c99',
      tooltip: 'Voar para a direita',
    },
    {
      type: 'viriato_pre_subir',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.subir, width: 46, height: 46, alt: 'Subir' },
        { type: 'field_dropdown', name: 'DIST', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corEstado,
      tooltip: 'Subir mais alto',
    },
    {
      type: 'viriato_pre_descer',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.descer, width: 46, height: 46, alt: 'Descer' },
        { type: 'field_dropdown', name: 'DIST', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corEstado,
      tooltip: 'Descer mais baixo',
    },
    {
      type: 'viriato_pre_rodar_esq',
      message0: '%1 %2',
      args0: [
        {
          type: 'field_image',
          src: ICONES_PRE.rodarEsq,
          width: 46,
          height: 46,
          alt: 'Rodar esquerda',
        },
        { type: 'field_dropdown', name: 'GRAUS', options: OPCOES_ANGULOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#006670',
      tooltip: 'Rodar para a esquerda',
    },
    {
      type: 'viriato_pre_rodar_dir',
      message0: '%1 %2',
      args0: [
        {
          type: 'field_image',
          src: ICONES_PRE.rodarDir,
          width: 46,
          height: 46,
          alt: 'Rodar direita',
        },
        { type: 'field_dropdown', name: 'GRAUS', options: OPCOES_ANGULOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#006670',
      tooltip: 'Rodar para a direita',
    },
    {
      type: 'viriato_pre_repetir',
      message0: '%1 × %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.repetir, width: 42, height: 42, alt: 'Repetir' },
        { type: 'field_dropdown', name: 'VEZES', options: OPCOES_PASSOS },
      ],
      message1: '%1',
      args1: [{ type: 'input_statement', name: 'DO' }],
      previousStatement: null,
      nextStatement: null,
      colour: corCiclo,
      tooltip: 'Repetir os blocos cá dentro',
    },
    {
      type: 'viriato_pre_foto',
      message0: '%1',
      args0: [{ type: 'field_image', src: ICONES_PRE.foto, width: 46, height: 46, alt: 'Foto' }],
      previousStatement: null,
      nextStatement: null,
      colour: corCamara,
      tooltip: 'Tirar fotografia',
    },
    {
      type: 'viriato_pre_led',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.led, width: 46, height: 46, alt: 'Luz' },
        {
          type: 'field_dropdown',
          name: 'COR',
          options: [
            ['🟢', '#22c55e'],
            ['🟠', '#f57b20'],
            ['🟡', '#feca1d'],
            ['🔵', '#00a3ad'],
            ['🔴', '#ef4444'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corCamara,
      tooltip: 'Mudar a cor da luz do drone',
    },
    {
      type: 'viriato_pre_esperar',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.esperar, width: 46, height: 46, alt: 'Esperar' },
        { type: 'field_dropdown', name: 'SEG', options: OPCOES_PASSOS },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corEstado,
      tooltip: 'Esperar no ar',
    },
    {
      type: 'viriato_pre_inclinar',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.inclinar, width: 46, height: 46, alt: 'Inclinar câmara' },
        {
          type: 'field_dropdown',
          name: 'GRAUS',
          options: [
            ['⬇️ 30°', '-30'],
            ['⬇️ 45°', '-45'],
            ['➡️ 0°', '0'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: corCamara,
      tooltip: 'Apontar câmara para baixo ou para a frente',
    },
    {
      type: 'viriato_pre_termica',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.termica, width: 46, height: 46, alt: 'Câmara térmica' },
        {
          type: 'field_dropdown',
          name: 'ATIVA',
          options: [
            ['🔥 ON', 'TRUE'],
            ['❄️ OFF', 'FALSE'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#b8431b',
      tooltip: 'Ligar ou desligar câmara de calor',
    },
    {
      type: 'viriato_pre_inspecionar',
      message0: '%1',
      args0: [
        { type: 'field_image', src: ICONES_PRE.inspecionar, width: 46, height: 46, alt: 'Inspecionar' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#b8431b',
      tooltip: 'Observar alvo de perto',
    },
    {
      type: 'viriato_pre_alerta',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.alerta, width: 46, height: 46, alt: 'Alerta' },
        {
          type: 'field_dropdown',
          name: 'TIPO',
          options: [
            ['🔥', 'incendio'],
            ['🧑', 'pessoa'],
            ['🐾', 'animal'],
            ['🚗', 'veiculo'],
            ['⚠️', 'obstaculo'],
            ['⚪ Falso', 'falso_alarme'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#b91c1c',
      tooltip: 'Tocar sirene de alerta',
    },
    {
      type: 'viriato_pre_enxame_iniciar',
      message0: '%1 × %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.enxame, width: 46, height: 46, alt: 'Enxame' },
        {
          type: 'field_dropdown',
          name: 'QTD',
          options: [
            ['12', '12'],
            ['8', '8'],
            ['6', '6'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#6d28d9',
      tooltip: 'Iniciar enxame de drones',
    },
    {
      type: 'viriato_pre_enxame_formacao',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.formacao, width: 46, height: 46, alt: 'Formação' },
        {
          type: 'field_dropdown',
          name: 'FORMACAO',
          options: [
            ['⭕', 'circulo'],
            ['❤️', 'coracao'],
            ['⭐', 'estrela'],
            ['✌️', 'viriato'],
            ['🌀', 'espiral'],
            ['🟦', 'quadrado'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#6d28d9',
      tooltip: 'Desenhar figura com o enxame',
    },
    {
      type: 'viriato_pre_enxame_cor',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.led, width: 46, height: 46, alt: 'Cor enxame' },
        {
          type: 'field_dropdown',
          name: 'COR',
          options: [
            ['🌈', 'arco_iris'],
            ['🔵', 'turquesa'],
            ['🟡', 'amarelo'],
            ['🟠', 'laranja'],
            ['🔴', 'vermelho'],
            ['🟢', 'verde'],
          ],
        },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#7c3aed',
      tooltip: 'Mudar a cor das luzes do enxame',
    },
    {
      type: 'viriato_pre_enxame_aterrar',
      message0: '%1 %2',
      args0: [
        { type: 'field_image', src: ICONES_PRE.enxame, width: 40, height: 40, alt: 'Aterrar enxame' },
        { type: 'field_image', src: ICONES_PRE.aterrar, width: 40, height: 40, alt: 'Aterrar' },
      ],
      previousStatement: null,
      nextStatement: null,
      colour: '#5b21b6',
      tooltip: 'Aterrar todo o enxame',
    },
  ]);

  // Geradores Python — blocos com texto
  pythonGenerator.forBlock['viriato_descolar'] = (b) =>
    `descolar(${b.getFieldValue('ALTURA')})\n`;
  pythonGenerator.forBlock['viriato_aterrar'] = () => `aterrar()\n`;
  pythonGenerator.forBlock['viriato_frente'] = (b) => `frente(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_tras'] = (b) => `tras(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_esquerda'] = (b) => `esquerda(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_direita'] = (b) => `direita(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_subir'] = (b) => `subir(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_descer'] = (b) => `descer(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_rodar_dir'] = (b) =>
    `rodar_dir(${b.getFieldValue('GRAUS')})\n`;
  pythonGenerator.forBlock['viriato_rodar_esq'] = (b) =>
    `rodar_esq(${b.getFieldValue('GRAUS')})\n`;
  pythonGenerator.forBlock['viriato_ir_para'] = (b) =>
    `ir_para(${b.getFieldValue('X')}, ${b.getFieldValue('Y')}, ${b.getFieldValue('Z')})\n`;
  pythonGenerator.forBlock['viriato_velocidade'] = (b) =>
    `velocidade(${b.getFieldValue('VEL')})\n`;
  pythonGenerator.forBlock['viriato_esperar'] = (b) => `esperar(${b.getFieldValue('SEG')})\n`;
  pythonGenerator.forBlock['viriato_led'] = (b) => `led("${b.getFieldValue('COR')}")\n`;
  pythonGenerator.forBlock['viriato_inclinar'] = (b) =>
    `inclinar(${b.getFieldValue('GRAUS')})\n`;
  pythonGenerator.forBlock['viriato_foto'] = () => `foto()\n`;
  pythonGenerator.forBlock['viriato_distancia'] = (b) => [
    `distancia("${b.getFieldValue('DIR')}")`,
    Order.FUNCTION_CALL,
  ];
  pythonGenerator.forBlock['viriato_termica'] = (b) =>
    `camara_termica(${b.getFieldValue('ATIVA') === 'TRUE' ? 'True' : 'False'})\n`;
  pythonGenerator.forBlock['viriato_inspecionar'] = () => `inspecionar()\n`;
  pythonGenerator.forBlock['viriato_alerta'] = (b) => {
    const msg = String(b.getFieldValue('MSG') || '').replace(/"/g, '\\"');
    return `alerta("${b.getFieldValue('TIPO')}", "${msg}")\n`;
  };
  pythonGenerator.forBlock['viriato_detetar_cor'] = (b) => [
    `detetar_cor("${b.getFieldValue('COR')}")`,
    Order.FUNCTION_CALL,
  ];
  pythonGenerator.forBlock['viriato_temperatura'] = () => [
    `temperatura_alvo()`,
    Order.FUNCTION_CALL,
  ];
  pythonGenerator.forBlock['viriato_tipo_detetado'] = () => [
    `tipo_detetado()`,
    Order.FUNCTION_CALL,
  ];
  pythonGenerator.forBlock['viriato_contar_objetos'] = (b) => [
    `contar_objetos("${b.getFieldValue('TIPO')}")`,
    Order.FUNCTION_CALL,
  ];
  pythonGenerator.forBlock['viriato_enxame_iniciar'] = (b) =>
    `enxame_iniciar(${b.getFieldValue('QTD')})\n`;
  pythonGenerator.forBlock['viriato_enxame_formacao'] = (b) =>
    `enxame_formacao("${b.getFieldValue('FORMACAO')}", ${b.getFieldValue('ALTURA')}, 3.6)\n`;
  pythonGenerator.forBlock['viriato_enxame_cor'] = (b) =>
    `enxame_cor("${b.getFieldValue('COR')}")\n`;
  pythonGenerator.forBlock['viriato_enxame_mover'] = (b) =>
    `enxame_mover(${b.getFieldValue('DX')}, ${b.getFieldValue('DY')}, ${b.getFieldValue('DZ')})\n`;
  pythonGenerator.forBlock['viriato_enxame_aterrar'] = () => `enxame_aterrar()\n`;

  // Geradores Python — blocos visuais Pré-escolar
  pythonGenerator.forBlock['viriato_pre_descolar'] = (b) =>
    `descolar(${b.getFieldValue('ALTURA')})\n`;
  pythonGenerator.forBlock['viriato_pre_aterrar'] = () => `aterrar()\n`;
  pythonGenerator.forBlock['viriato_pre_frente'] = (b) => `frente(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_pre_tras'] = (b) => `tras(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_pre_esquerda'] = (b) =>
    `esquerda(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_pre_direita'] = (b) => `direita(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_pre_subir'] = (b) => `subir(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_pre_descer'] = (b) => `descer(${b.getFieldValue('DIST')})\n`;
  pythonGenerator.forBlock['viriato_pre_rodar_esq'] = (b) =>
    `rodar_esq(${b.getFieldValue('GRAUS')})\n`;
  pythonGenerator.forBlock['viriato_pre_rodar_dir'] = (b) =>
    `rodar_dir(${b.getFieldValue('GRAUS')})\n`;
  pythonGenerator.forBlock['viriato_pre_foto'] = () => `foto()\n`;
  pythonGenerator.forBlock['viriato_pre_led'] = (b) => `led("${b.getFieldValue('COR')}")\n`;
  pythonGenerator.forBlock['viriato_pre_esperar'] = (b) => `esperar(${b.getFieldValue('SEG')})\n`;
  pythonGenerator.forBlock['viriato_pre_inclinar'] = (b) =>
    `inclinar(${b.getFieldValue('GRAUS')})\n`;
  pythonGenerator.forBlock['viriato_pre_termica'] = (b) =>
    `camara_termica(${b.getFieldValue('ATIVA') === 'TRUE' ? 'True' : 'False'})\n`;
  pythonGenerator.forBlock['viriato_pre_inspecionar'] = () => `inspecionar()\n`;
  pythonGenerator.forBlock['viriato_pre_alerta'] = (b) =>
    `alerta("${b.getFieldValue('TIPO')}")\n`;
  pythonGenerator.forBlock['viriato_pre_enxame_iniciar'] = (b) =>
    `enxame_iniciar(${b.getFieldValue('QTD')})\n`;
  pythonGenerator.forBlock['viriato_pre_enxame_formacao'] = (b) =>
    `enxame_formacao("${b.getFieldValue('FORMACAO')}", 4.5, 3.6)\n`;
  pythonGenerator.forBlock['viriato_pre_enxame_cor'] = (b) =>
    `enxame_cor("${b.getFieldValue('COR')}")\n`;
  pythonGenerator.forBlock['viriato_pre_enxame_aterrar'] = () => `enxame_aterrar()\n`;
  pythonGenerator.forBlock['viriato_pre_repetir'] = (b, generator) => {
    const vezes = Number(b.getFieldValue('VEZES')) || 2;
    let ramo = generator.statementToCode(b, 'DO');
    ramo = generator.addLoopTrap(ramo, b) || generator.PASS;
    return `for _ in range(${vezes}):\n${ramo}`;
  };
}

// Converte os blocos iniciais padrão da missão para os blocos visuais do Pré-escolar
export function converterBlocosParaPreEscolar(
  estado?: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!estado) return undefined;

  const mapaTipos: Record<string, string> = {
    viriato_descolar: 'viriato_pre_descolar',
    viriato_aterrar: 'viriato_pre_aterrar',
    viriato_frente: 'viriato_pre_frente',
    viriato_tras: 'viriato_pre_tras',
    viriato_esquerda: 'viriato_pre_esquerda',
    viriato_direita: 'viriato_pre_direita',
    viriato_subir: 'viriato_pre_subir',
    viriato_descer: 'viriato_pre_descer',
    viriato_rodar_dir: 'viriato_pre_rodar_dir',
    viriato_rodar_esq: 'viriato_pre_rodar_esq',
    viriato_foto: 'viriato_pre_foto',
    viriato_led: 'viriato_pre_led',
    viriato_esperar: 'viriato_pre_esperar',
    viriato_inclinar: 'viriato_pre_inclinar',
    viriato_termica: 'viriato_pre_termica',
    viriato_inspecionar: 'viriato_pre_inspecionar',
    viriato_alerta: 'viriato_pre_alerta',
    viriato_enxame_iniciar: 'viriato_pre_enxame_iniciar',
    viriato_enxame_formacao: 'viriato_pre_enxame_formacao',
    viriato_enxame_cor: 'viriato_pre_enxame_cor',
    viriato_enxame_aterrar: 'viriato_pre_enxame_aterrar',
  };

  const converterBloco = (bloco: Record<string, unknown>): Record<string, unknown> => {
    const novo: Record<string, unknown> = { ...bloco };
    if (typeof bloco.type === 'string' && mapaTipos[bloco.type]) {
      novo.type = mapaTipos[bloco.type];
    }
    if (bloco.fields && typeof bloco.fields === 'object') {
      const camposConvertidos: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(bloco.fields as Record<string, unknown>)) {
        if (novo.type === 'viriato_pre_inclinar' && k === 'GRAUS') {
          const g = Number(v);
          camposConvertidos[k] = g <= -40 ? '-45' : g < 0 ? '-30' : '0';
        } else if (
          (novo.type === 'viriato_pre_rodar_dir' || novo.type === 'viriato_pre_rodar_esq') &&
          k === 'GRAUS'
        ) {
          const g = Number(v);
          camposConvertidos[k] = g >= 135 ? '180' : g <= 60 ? '45' : '90';
        } else if (novo.type === 'viriato_pre_enxame_iniciar' && k === 'QTD') {
          const q = Number(v);
          camposConvertidos[k] = q >= 10 ? '12' : q >= 7 ? '8' : '6';
        } else if (novo.type === 'viriato_pre_enxame_formacao' && k === 'ALTURA') {
          continue;
        } else {
          camposConvertidos[k] =
            typeof v === 'number' ? String(Math.min(6, Math.max(1, Math.round(v)))) : v;
        }
      }
      novo.fields = camposConvertidos;
    }
    if (bloco.next && typeof bloco.next === 'object') {
      const nextObj = bloco.next as { block?: Record<string, unknown> };
      if (nextObj.block) {
        novo.next = { block: converterBloco(nextObj.block) };
      }
    }
    return novo;
  };

  const clone = structuredClone(estado) as {
    blocks?: { languageVersion?: number; blocks?: Array<Record<string, unknown>> };
  };
  if (clone.blocks && Array.isArray(clone.blocks.blocks)) {
    clone.blocks.blocks = clone.blocks.blocks.map(converterBloco);
  }
  return clone as Record<string, unknown>;
}

function dividirArgumentosPython(bruto: string): string[] {
  const args: string[] = [];
  let atual = '';
  let aspa: '"' | "'" | null = null;
  let prof = 0;

  for (let i = 0; i < bruto.length; i++) {
    const ch = bruto[i];
    if (aspa) {
      atual += ch;
      if (ch === aspa && bruto[i - 1] !== '\\') {
        aspa = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      aspa = ch;
      atual += ch;
      continue;
    }
    if (ch === '(' || ch === '[') prof++;
    else if (ch === ')' || ch === ']') prof = Math.max(0, prof - 1);

    if (ch === ',' && prof === 0) {
      if (atual.trim()) args.push(atual.trim());
      atual = '';
    } else {
      atual += ch;
    }
  }
  if (atual.trim()) args.push(atual.trim());
  return args;
}

function limparStringPython(token?: string): string {
  if (!token) return '';
  const t = token.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return t;
}

function encadearBlocosJson(blocos: Array<Record<string, unknown>>): Record<string, unknown> | null {
  if (blocos.length === 0) return null;
  for (let i = 0; i < blocos.length - 1; i++) {
    blocos[i].next = { block: blocos[i + 1] };
  }
  return blocos[0];
}

function criarBlocoPorChamada(
  nome: string,
  argsRaw: string[],
  ehPreEscolar: boolean
): Record<string, unknown> | null {
  const num = (i: number, padrao: number) => {
    const v = Number(argsRaw[i]);
    return Number.isFinite(v) ? v : padrao;
  };
  const str = (i: number, padrao = '') => (argsRaw[i] !== undefined ? limparStringPython(argsRaw[i]) : padrao);
  const passoPre = (v: number) => Number.isInteger(v) && v >= 1 && v <= 6;

  switch (nome) {
    case 'descolar': {
      const alt = num(0, 2);
      if (ehPreEscolar && passoPre(alt)) {
        return { type: 'viriato_pre_descolar', fields: { ALTURA: String(alt) } };
      }
      return { type: 'viriato_descolar', fields: { ALTURA: alt } };
    }
    case 'aterrar':
      return { type: ehPreEscolar ? 'viriato_pre_aterrar' : 'viriato_aterrar' };
    case 'frente':
    case 'tras':
    case 'esquerda':
    case 'direita':
    case 'subir':
    case 'descer': {
      const dist = num(0, 2);
      if (ehPreEscolar && passoPre(dist)) {
        return { type: `viriato_pre_${nome}`, fields: { DIST: String(dist) } };
      }
      return { type: `viriato_${nome}`, fields: { DIST: dist } };
    }
    case 'rodar_dir':
    case 'rodar_esq': {
      const graus = num(0, 90);
      if (ehPreEscolar && [45, 90, 180].includes(graus)) {
        return { type: `viriato_pre_${nome}`, fields: { GRAUS: String(graus) } };
      }
      return { type: `viriato_${nome}`, fields: { GRAUS: graus } };
    }
    case 'ir_para':
      return {
        type: 'viriato_ir_para',
        fields: { X: num(0, 0), Y: num(1, 3), Z: num(2, 2) },
      };
    case 'velocidade':
      return { type: 'viriato_velocidade', fields: { VEL: num(0, 4) } };
    case 'esperar': {
      const seg = num(0, 1);
      if (ehPreEscolar && passoPre(seg)) {
        return { type: 'viriato_pre_esperar', fields: { SEG: String(seg) } };
      }
      return { type: 'viriato_esperar', fields: { SEG: seg } };
    }
    case 'led': {
      const cor = str(0, '#00a3ad').toLowerCase();
      const coresPermitidas = ['#00a3ad', '#f57b20', '#feca1d', '#22c55e', '#ef4444'];
      const corValida = coresPermitidas.includes(cor) ? cor : '#00a3ad';
      return {
        type: ehPreEscolar ? 'viriato_pre_led' : 'viriato_led',
        fields: { COR: corValida },
      };
    }
    case 'inclinar': {
      const graus = num(0, -30);
      if (ehPreEscolar && [-30, -45, 0].includes(graus)) {
        return { type: 'viriato_pre_inclinar', fields: { GRAUS: String(graus) } };
      }
      return { type: 'viriato_inclinar', fields: { GRAUS: graus } };
    }
    case 'foto':
      return { type: ehPreEscolar ? 'viriato_pre_foto' : 'viriato_foto' };
    case 'camara_termica': {
      const bruto = (argsRaw[0] || 'True').trim().toLowerCase();
      const ativa = bruto === 'true' || bruto === '1' ? 'TRUE' : 'FALSE';
      return {
        type: ehPreEscolar ? 'viriato_pre_termica' : 'viriato_termica',
        fields: { ATIVA: ativa },
      };
    }
    case 'inspecionar':
      return { type: ehPreEscolar ? 'viriato_pre_inspecionar' : 'viriato_inspecionar' };
    case 'alerta': {
      const tipo = str(0, 'incendio');
      const msg = str(1, '');
      const tiposPre = ['incendio', 'pessoa', 'animal', 'veiculo', 'obstaculo', 'falso_alarme'];
      if (ehPreEscolar && !msg && tiposPre.includes(tipo)) {
        return { type: 'viriato_pre_alerta', fields: { TIPO: tipo } };
      }
      const tiposStd = [
        'incendio',
        'foco_calor',
        'pessoa',
        'animal',
        'veiculo',
        'obstaculo',
        'falso_alarme',
      ];
      return {
        type: 'viriato_alerta',
        fields: {
          TIPO: tiposStd.includes(tipo) ? tipo : 'incendio',
          MSG: msg || 'Ocorrência detetada',
        },
      };
    }
    case 'enxame_iniciar': {
      const qtd = num(0, 12);
      if (ehPreEscolar && [6, 8, 12].includes(qtd)) {
        return { type: 'viriato_pre_enxame_iniciar', fields: { QTD: String(qtd) } };
      }
      return { type: 'viriato_enxame_iniciar', fields: { QTD: qtd } };
    }
    case 'enxame_formacao': {
      const formacao = str(0, 'circulo');
      const altura = num(1, 4.5);
      const formasPre = ['circulo', 'coracao', 'estrela', 'viriato', 'espiral', 'quadrado'];
      if (ehPreEscolar && Math.abs(altura - 4.5) < 0.01 && formasPre.includes(formacao)) {
        return { type: 'viriato_pre_enxame_formacao', fields: { FORMACAO: formacao } };
      }
      return {
        type: 'viriato_enxame_formacao',
        fields: { FORMACAO: formacao, ALTURA: altura },
      };
    }
    case 'enxame_cor': {
      const cor = str(0, 'turquesa');
      const coresPre = ['arco_iris', 'turquesa', 'amarelo', 'laranja', 'vermelho', 'verde'];
      if (ehPreEscolar && coresPre.includes(cor)) {
        return { type: 'viriato_pre_enxame_cor', fields: { COR: cor } };
      }
      return { type: 'viriato_enxame_cor', fields: { COR: cor } };
    }
    case 'enxame_mover':
      return {
        type: 'viriato_enxame_mover',
        fields: { DX: num(0, 0), DY: num(1, 0), DZ: num(2, 1) },
      };
    case 'enxame_aterrar':
      return { type: ehPreEscolar ? 'viriato_pre_enxame_aterrar' : 'viriato_enxame_aterrar' };
    default:
      return null;
  }
}

/**
 * Converte um script Python de missão/solução do Professor num estado JSON do workspace Blockly,
 * funcionando tanto para os blocos padrão como para os blocos visuais de Pré-escolar.
 */
export function converterPythonParaBlocos(
  codigoPython: string,
  ehPreEscolar = false
): Record<string, unknown> {
  const linhas = codigoPython.replace(/\r\n/g, '\n').split('\n');

  const parsearBlocoDeLinhas = (
    inicio: number,
    indentMinimo: number
  ): { blocos: Array<Record<string, unknown>>; proximoIdx: number } => {
    const blocos: Array<Record<string, unknown>> = [];
    let i = inicio;

    while (i < linhas.length) {
      const linhaBruta = linhas[i];
      const limpa = linhaBruta.trim();
      if (!limpa || limpa.startsWith('#')) {
        i++;
        continue;
      }

      const indent = linhaBruta.length - linhaBruta.trimStart().length;
      if (indent < indentMinimo) {
        break;
      }

      const matchFor = limpa.match(/^for\s+\w+\s+in\s+range\(\s*(\d+)\s*\)\s*:$/);
      if (matchFor) {
        const vezes = Math.max(1, Number(matchFor[1]) || 2);
        let j = i + 1;
        let childIndent = indent + 1;
        while (j < linhas.length && (!linhas[j].trim() || linhas[j].trim().startsWith('#'))) {
          j++;
        }
        if (j < linhas.length) {
          childIndent = linhas[j].length - linhas[j].trimStart().length;
        }
        const sub = childIndent > indent ? parsearBlocoDeLinhas(j, childIndent) : { blocos: [], proximoIdx: j };
        const corpoEncadeado = encadearBlocosJson(sub.blocos);
        if (ehPreEscolar && vezes >= 1 && vezes <= 6) {
          blocos.push({
            type: 'viriato_pre_repetir',
            fields: { VEZES: String(vezes) },
            ...(corpoEncadeado ? { inputs: { DO: { block: corpoEncadeado } } } : {}),
          });
        } else {
          blocos.push({
            type: 'controls_repeat_ext',
            inputs: {
              TIMES: { shadow: { type: 'math_number', fields: { NUM: vezes } } },
              ...(corpoEncadeado ? { DO: { block: corpoEncadeado } } : {}),
            },
          });
        }
        i = sub.proximoIdx;
        continue;
      }

      const matchCall = limpa.match(/^([a-zA-Z_]\w*)\((.*)\)$/);
      if (matchCall) {
        const bloco = criarBlocoPorChamada(
          matchCall[1],
          dividirArgumentosPython(matchCall[2]),
          ehPreEscolar
        );
        if (bloco) {
          blocos.push(bloco);
        }
      }
      i++;
    }

    return { blocos, proximoIdx: i };
  };

  const { blocos } = parsearBlocoDeLinhas(0, 0);
  const raiz = encadearBlocosJson(blocos);
  if (raiz) {
    raiz.x = 30;
    raiz.y = 30;
  }

  return {
    blocks: {
      languageVersion: 0,
      blocks: raiz ? [raiz] : [],
    },
  };
}

function obterToolbox(nivelId: string): Blockly.utils.toolbox.ToolboxDefinition {
  if (nivelId === 'pre-escolar') {
    // Paleta direta sem categorias de texto — todas as figuras visíveis de imediato
    return {
      kind: 'flyoutToolbox',
      contents: [
        { kind: 'block', type: 'viriato_pre_descolar', fields: { ALTURA: '2' } },
        { kind: 'block', type: 'viriato_pre_frente', fields: { DIST: '2' } },
        { kind: 'block', type: 'viriato_pre_tras', fields: { DIST: '2' } },
        { kind: 'block', type: 'viriato_pre_esquerda', fields: { DIST: '2' } },
        { kind: 'block', type: 'viriato_pre_direita', fields: { DIST: '2' } },
        { kind: 'block', type: 'viriato_pre_subir', fields: { DIST: '1' } },
        { kind: 'block', type: 'viriato_pre_descer', fields: { DIST: '1' } },
        { kind: 'block', type: 'viriato_pre_rodar_dir', fields: { GRAUS: '90' } },
        { kind: 'block', type: 'viriato_pre_rodar_esq', fields: { GRAUS: '90' } },
        { kind: 'block', type: 'viriato_pre_aterrar' },
        { kind: 'block', type: 'viriato_pre_repetir', fields: { VEZES: '4' } },
        { kind: 'block', type: 'viriato_pre_foto' },
        { kind: 'block', type: 'viriato_pre_led' },
        { kind: 'block', type: 'viriato_pre_esperar', fields: { SEG: '1' } },
        { kind: 'block', type: 'viriato_pre_inclinar', fields: { GRAUS: '-30' } },
        { kind: 'block', type: 'viriato_pre_termica', fields: { ATIVA: 'TRUE' } },
        { kind: 'block', type: 'viriato_pre_inspecionar' },
        { kind: 'block', type: 'viriato_pre_alerta', fields: { TIPO: 'incendio' } },
        { kind: 'block', type: 'viriato_pre_enxame_iniciar', fields: { QTD: '12' } },
        { kind: 'block', type: 'viriato_pre_enxame_formacao', fields: { FORMACAO: 'circulo' } },
        { kind: 'block', type: 'viriato_pre_enxame_cor', fields: { COR: 'arco_iris' } },
        { kind: 'block', type: 'viriato_pre_enxame_aterrar' },
      ],
    };
  }

  const simples = nivelId === '1-ciclo';
  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'category',
        name: 'Voo',
        colour: '#007680',
        contents: [
          { kind: 'block', type: 'viriato_descolar' },
          { kind: 'block', type: 'viriato_aterrar' },
          { kind: 'block', type: 'viriato_frente' },
          { kind: 'block', type: 'viriato_tras' },
          { kind: 'block', type: 'viriato_esquerda' },
          { kind: 'block', type: 'viriato_direita' },
          { kind: 'block', type: 'viriato_subir' },
          { kind: 'block', type: 'viriato_descer' },
          { kind: 'block', type: 'viriato_rodar_dir' },
          { kind: 'block', type: 'viriato_rodar_esq' },
          ...(!simples ? [{ kind: 'block', type: 'viriato_ir_para' }] : []),
        ],
      },
      {
        kind: 'category',
        name: 'Controlo',
        colour: '#feca1d',
        contents: [
          {
            kind: 'block',
            type: 'controls_repeat_ext',
            inputs: {
              TIMES: { shadow: { type: 'math_number', fields: { NUM: 4 } } },
            },
          },
          ...(!simples
            ? [
                { kind: 'block', type: 'controls_if' },
                { kind: 'block', type: 'logic_compare' },
                { kind: 'block', type: 'math_number', fields: { NUM: 2 } },
              ]
            : []),
        ],
      },
      {
        kind: 'category',
        name: 'Estado e Câmara',
        colour: '#f57b20',
        contents: [
          { kind: 'block', type: 'viriato_velocidade' },
          { kind: 'block', type: 'viriato_esperar' },
          { kind: 'block', type: 'viriato_led' },
          { kind: 'block', type: 'viriato_inclinar' },
          { kind: 'block', type: 'viriato_foto' },
          ...(!simples ? [{ kind: 'block', type: 'viriato_distancia' }] : []),
        ],
      },
      {
        kind: 'category',
        name: 'Visão e Alertas',
        colour: '#b8431b',
        contents: [
          { kind: 'block', type: 'viriato_termica' },
          { kind: 'block', type: 'viriato_inspecionar' },
          { kind: 'block', type: 'viriato_alerta' },
          ...(!simples
            ? [
                { kind: 'block', type: 'viriato_detetar_cor' },
                { kind: 'block', type: 'viriato_temperatura' },
                { kind: 'block', type: 'viriato_tipo_detetado' },
                { kind: 'block', type: 'viriato_contar_objetos' },
              ]
            : []),
        ],
      },
      {
        kind: 'category',
        name: 'Enxame',
        colour: '#6d28d9',
        contents: [
          { kind: 'block', type: 'viriato_enxame_iniciar' },
          { kind: 'block', type: 'viriato_enxame_formacao' },
          { kind: 'block', type: 'viriato_enxame_cor' },
          ...(!simples ? [{ kind: 'block', type: 'viriato_enxame_mover' }] : []),
          { kind: 'block', type: 'viriato_enxame_aterrar' },
        ],
      },
    ],
  };
}

const TEMA_ESCURO_VIRIATO = Blockly.Theme.defineTheme('viriatoEscuro', {
  name: 'viriatoEscuro',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#0f171d',
    toolboxBackgroundColour: '#131c22',
    toolboxForegroundColour: '#eef5f7',
    flyoutBackgroundColour: '#18232b',
    flyoutForegroundColour: '#eef5f7',
    flyoutOpacity: 0.95,
    scrollbarColour: '#2c3f4c',
  },
});

interface EditorBlocosProps {
  nivelId: string;
  estadoInicial?: Record<string, unknown>;
  chaveMissao: string;
  aoAlterar: (codigo: string, estado: Record<string, unknown>) => void;
  desativado?: boolean;
}

export function EditorBlocos({
  nivelId,
  estadoInicial,
  chaveMissao,
  aoAlterar,
  desativado = false,
}: EditorBlocosProps) {
  const contentorRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const aoAlterarRef = useRef(aoAlterar);
  aoAlterarRef.current = aoAlterar;
  const estadoInicialRef = useRef(estadoInicial);
  estadoInicialRef.current = estadoInicial;

  const ehPreEscolar = nivelId === 'pre-escolar';

  useEffect(() => {
    registarBlocosViriato();
    if (!contentorRef.current) return;

    const ws = Blockly.inject(contentorRef.current, {
      toolbox: obterToolbox(nivelId),
      theme: TEMA_ESCURO_VIRIATO,
      trashcan: true,
      move: { scrollbars: true, drag: true, wheel: true },
      zoom: {
        controls: true,
        wheel: false,
        startScale: ehPreEscolar ? 1.22 : 0.92,
        maxScale: 2,
        minScale: 0.65,
      },
      readOnly: Boolean(desativado),
    });

    workspaceRef.current = ws;

    if (estadoInicialRef.current) {
      try {
        Blockly.serialization.workspaces.load(estadoInicialRef.current, ws);
      } catch {
        // Ignora estado inválido
      }
    }

    const emitir = () => {
      const codigo = pythonGenerator.workspaceToCode(ws);
      const estado = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      aoAlterarRef.current?.(codigo, estado);
    };

    emitir();
    ws.addChangeListener((ev) => {
      if (ev.isUiEvent) return;
      emitir();
    });

    const observador = new ResizeObserver(() => {
      Blockly.svgResize(ws);
    });
    observador.observe(contentorRef.current);

    return () => {
      observador.disconnect();
      ws.dispose();
    };
  }, [nivelId, chaveMissao, desativado, ehPreEscolar]);

  return (
    <div
      ref={contentorRef}
      className={`w-full h-full min-h-0 rounded-[10px] overflow-hidden border border-[#273844] ${
        ehPreEscolar ? 'viriato-blocos-pre' : ''
      }`}
      aria-label="Editor de programação por blocos"
    />
  );
}
