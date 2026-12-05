import type { AcaoManual } from '../components/ControlosManuais';

export interface PontoMao {
  x: number;
  y: number;
  z?: number;
}

export type GestoDroneId =
  | 'nenhum'
  | 'pairar_descolar'
  | 'aterrar'
  | 'frente'
  | 'tras'
  | 'esquerda'
  | 'direita'
  | 'subir'
  | 'descer'
  | 'rodar_esq'
  | 'rodar_dir';

export interface InfoGestoDrone {
  id: GestoDroneId;
  titulo: string;
  descricao: string;
  simbolo: string;
  acaoManual: AcaoManual | null;
  comandoEspecial?: 'descolar' | 'pairar' | 'aterrar';
  cor: string;
}

export const MAPA_GESTOS_DRONE: Record<GestoDroneId, InfoGestoDrone> = {
  nenhum: {
    id: 'nenhum',
    titulo: 'Sem gesto ativo',
    descricao: 'Mostra a mão à câmara para controlar o drone',
    simbolo: '—',
    acaoManual: null,
    cor: '#9cb3be',
  },
  pairar_descolar: {
    id: 'pairar_descolar',
    titulo: 'Mão aberta',
    descricao: 'Descolar (se pousado) ou Pairar no ar',
    simbolo: '✋',
    acaoManual: null,
    comandoEspecial: 'pairar',
    cor: '#79c4a3',
  },
  aterrar: {
    id: 'aterrar',
    titulo: 'Punho fechado',
    descricao: 'Descer e aterrar em segurança',
    simbolo: '✊',
    acaoManual: 'descer',
    comandoEspecial: 'aterrar',
    cor: '#ef4444',
  },
  frente: {
    id: 'frente',
    titulo: 'Apontar p/ cima',
    descricao: 'Avançar em frente',
    simbolo: '☝️',
    acaoManual: 'frente',
    cor: '#00a3ad',
  },
  tras: {
    id: 'tras',
    titulo: 'Apontar p/ baixo',
    descricao: 'Recuar (andar para trás)',
    simbolo: '👇',
    acaoManual: 'tras',
    cor: '#00a3ad',
  },
  esquerda: {
    id: 'esquerda',
    titulo: 'Apontar p/ esquerda',
    descricao: 'Deslocar para a esquerda',
    simbolo: '👈',
    acaoManual: 'esquerda',
    cor: '#feca1d',
  },
  direita: {
    id: 'direita',
    titulo: 'Apontar p/ direita',
    descricao: 'Deslocar para a direita',
    simbolo: '👉',
    acaoManual: 'direita',
    cor: '#feca1d',
  },
  subir: {
    id: 'subir',
    titulo: 'Polegar p/ cima',
    descricao: 'Ganhar altitude (Subir)',
    simbolo: '👍',
    acaoManual: 'subir',
    cor: '#79c4a3',
  },
  descer: {
    id: 'descer',
    titulo: 'Polegar p/ baixo',
    descricao: 'Perder altitude (Descer)',
    simbolo: '👎',
    acaoManual: 'descer',
    cor: '#f57b20',
  },
  rodar_esq: {
    id: 'rodar_esq',
    titulo: 'Dois dedos (V)',
    descricao: 'Rodar para a esquerda',
    simbolo: '✌️',
    acaoManual: 'rodar_esq',
    cor: '#a855f7',
  },
  rodar_dir: {
    id: 'rodar_dir',
    titulo: 'Três dedos',
    descricao: 'Rodar para a direita',
    simbolo: '🤟',
    acaoManual: 'rodar_dir',
    cor: '#a855f7',
  },
};

function dist2D(a: PontoMao, b: PontoMao): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Verifica se um dedo (indicador, médio, anelar ou mindinho) está esticado
 * comparando a distância da ponta ao pulso com a da articulação intermédia (PIP) ao pulso.
 */
function dedoEsticado(landmarks: PontoMao[], pipIdx: number, tipIdx: number): boolean {
  const pulso = landmarks[0];
  const pip = landmarks[pipIdx];
  const tip = landmarks[tipIdx];
  return dist2D(pulso, tip) > dist2D(pulso, pip) * 1.18;
}

/**
 * Classifica um conjunto de 21 pontos da mão (MediaPipe HandLandmarker)
 * em comandos intuitivos de voo para o Drone Viriato.
 *
 * @param landmarks Lista dos 21 pontos normalizados [0..1]
 * @param espelhado Se true (padrão selfie), X visual está invertido horizontalmente
 */
export function classificarGestoMao(
  landmarks: PontoMao[] | undefined,
  espelhado = true
): GestoDroneId {
  if (!landmarks || landmarks.length < 21) return 'nenhum';

  const pulso = landmarks[0];
  const mcpPolegar = landmarks[2];
  const ipPolegar = landmarks[3];
  const pontaPolegar = landmarks[4];
  const mcpIndicador = landmarks[5];
  const pontaIndicador = landmarks[8];
  const mcpMindinho = landmarks[17];

  const escalaPalma = Math.max(0.05, dist2D(pulso, landmarks[9]));

  const indicador = dedoEsticado(landmarks, 6, 8);
  const medio = dedoEsticado(landmarks, 10, 12);
  const anelar = dedoEsticado(landmarks, 14, 16);
  const mindinho = dedoEsticado(landmarks, 18, 20);

  // Polegar esticado: distância da ponta ao MCP do mindinho e à base do indicador
  const polegarAfastado =
    dist2D(pontaPolegar, mcpMindinho) > escalaPalma * 0.95 &&
    dist2D(pontaPolegar, mcpPolegar) > dist2D(ipPolegar, mcpPolegar) * 1.15;

  const polegarVertical =
    !indicador &&
    !medio &&
    !anelar &&
    !mindinho &&
    Math.abs(pontaPolegar.y - mcpPolegar.y) > escalaPalma * 0.48 &&
    dist2D(pontaPolegar, mcpIndicador) > escalaPalma * 0.52;

  // 1. Polegar para cima / baixo (Subir / Descer)
  if (polegarVertical) {
    return pontaPolegar.y < mcpPolegar.y ? 'subir' : 'descer';
  }

  // 2. Punho fechado (Descer e aterrar)
  if (!indicador && !medio && !anelar && !mindinho && !polegarAfastado) {
    return 'aterrar';
  }

  // 3. Mão aberta (4 ou 5 dedos esticados -> Descolar / Pairar)
  if (indicador && medio && anelar && mindinho) {
    return 'pairar_descolar';
  }

  // 4. Três dedos esticados (Indicador + Médio + Anelar -> Rodar Direita)
  if (indicador && medio && anelar && !mindinho) {
    return 'rodar_dir';
  }

  // 5. Dois dedos esticados (Indicador + Médio -> Rodar Esquerda)
  if (indicador && medio && !anelar && !mindinho) {
    return 'rodar_esq';
  }

  // 6. Apenas indicador esticado -> Apontar em 4 direções (Frente, Trás, Esquerda, Direita)
  if (indicador && !medio && !anelar && !mindinho) {
    const dxBruto = pontaIndicador.x - mcpIndicador.x;
    const dx = espelhado ? -dxBruto : dxBruto;
    const dy = pontaIndicador.y - mcpIndicador.y;

    if (Math.hypot(dx, dy) < escalaPalma * 0.35) {
      return 'nenhum';
    }

    if (Math.abs(dx) > Math.abs(dy) * 1.15) {
      return dx < 0 ? 'esquerda' : 'direita';
    }
    return dy < 0 ? 'frente' : 'tras';
  }

  return 'nenhum';
}

/**
 * Suavizador temporal por janela deslizante para evitar oscilações entre fotogramas.
 */
export class SuavizadorGesto {
  private historico: GestoDroneId[] = [];
  private tamanhoJanela: number;
  private minimoVotos: number;

  constructor(tamanhoJanela = 4, minimoVotos = 3) {
    this.tamanhoJanela = tamanhoJanela;
    this.minimoVotos = minimoVotos;
  }

  atualizar(gestoBruto: GestoDroneId): GestoDroneId {
    this.historico.push(gestoBruto);
    if (this.historico.length > this.tamanhoJanela) {
      this.historico.shift();
    }

    const contagens = new Map<GestoDroneId, number>();
    for (const g of this.historico) {
      contagens.set(g, (contagens.get(g) || 0) + 1);
    }

    let melhor: GestoDroneId = 'nenhum';
    let max = 0;
    for (const [g, count] of contagens.entries()) {
      if (count > max) {
        max = count;
        melhor = g;
      }
    }

    return max >= this.minimoVotos ? melhor : 'nenhum';
  }

  limpar(): void {
    this.historico = [];
  }
}

export const CONEXOES_MAO: ReadonlyArray<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];
