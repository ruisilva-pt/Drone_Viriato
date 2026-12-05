import * as THREE from 'three';
import { simParaThree } from './drone';

export type FormacaoEnxame =
  | 'linha'
  | 'quadrado'
  | 'circulo'
  | 'v'
  | 'coracao'
  | 'espiral'
  | 'estrela'
  | 'viriato';

interface UnidadeEnxame {
  grupo: THREE.Group;
  helices: THREE.Object3D[];
  matLed: THREE.MeshStandardMaterial;
  posAtual: { x: number; y: number; z: number };
  posAlvo: { x: number; y: number; z: number };
  indice: number;
}

const CORES_ENXAME: Record<string, string> = {
  vermelho: '#ef4444',
  laranja: '#f57b20',
  amarelo: '#feca1d',
  verde: '#22c55e',
  menta: '#79c4a3',
  azul: '#00a3ad',
  turquesa: '#00a3ad',
  ciano: '#22d3ee',
  roxo: '#a855f7',
  rosa: '#ec4899',
  branco: '#f8fafc',
};

function resolverCorHex(cor: string): string {
  const c = (cor || 'azul').trim().toLowerCase();
  if (CORES_ENXAME[c]) return CORES_ENXAME[c];
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  return '#00a3ad';
}

/**
 * Constrói um modelo LOD detalhado do drone DJI Mini 5 Pro Viriato (nunca caixas).
 */
function criarModeloLodProcedural(corInicial: string): THREE.Group {
  const grupo = new THREE.Group();

  const matCorpo = new THREE.MeshStandardMaterial({
    color: 0xd0d7dc,
    roughness: 0.42,
    metalness: 0.22,
  });
  const matEscuro = new THREE.MeshStandardMaterial({
    color: 0x1b2329,
    roughness: 0.55,
    metalness: 0.3,
  });
  const matDiscoRotor = new THREE.MeshStandardMaterial({
    color: 0x26323a,
    roughness: 0.35,
    metalness: 0.4,
    transparent: true,
    opacity: 0.85,
  });
  const matLed = new THREE.MeshStandardMaterial({
    color: corInicial,
    emissive: corInicial,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });

  // Fuselagem aerodinâmica moldada (cápsula achatada, nunca caixa)
  const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.085, 6, 12), matCorpo);
  corpo.rotation.x = Math.PI / 2;
  corpo.scale.set(1.15, 1, 0.68);
  corpo.position.y = 0.048;
  grupo.add(corpo);

  // Câmara gimbal frontal arredondada
  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), matEscuro);
  gimbal.position.set(0, 0.036, -0.068);
  grupo.add(gimbal);

  // Cúpula LED RGB de espetáculo (visível de todos os ângulos)
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), matLed);
  led.name = 'led_enxame';
  led.position.set(0, 0.072, 0);
  grupo.add(led);

  // 4 braços inclinados + motores + rotores rotativos
  const bracos: Array<[number, number, number, number]> = [
    [-0.105, 0.056, -0.092, 1],
    [0.105, 0.056, -0.092, -1],
    [-0.102, 0.046, 0.094, -1],
    [0.102, 0.046, 0.094, 1],
  ];

  bracos.forEach(([bx, by, bz, sentido], i) => {
    const inicio = new THREE.Vector3(bx * 0.25, 0.048, bz * 0.3);
    const fim = new THREE.Vector3(bx, by, bz);
    const dir = new THREE.Vector3().subVectors(fim, inicio);
    const comp = dir.length();

    const braco = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, comp, 8), matCorpo);
    braco.position.copy(inicio).addScaledVector(dir, 0.5);
    braco.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    grupo.add(braco);

    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 10), matEscuro);
    motor.position.set(bx, by + 0.006, bz);
    grupo.add(motor);

    const rotor = new THREE.Group();
    rotor.name = `rotor_lod_${i}`;
    rotor.userData.sentido = sentido;
    rotor.position.set(bx, by + 0.017, bz);

    const pa1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.088, 4, 6), matDiscoRotor);
    pa1.rotation.z = Math.PI / 2;
    const pa2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.088, 4, 6), matDiscoRotor);
    pa2.rotation.x = Math.PI / 2;
    rotor.add(pa1, pa2);
    grupo.add(rotor);
  });

  return grupo;
}

export class GestorEnxame {
  private readonly grupoRaiz: THREE.Group;
  private modeloBaseLod: THREE.Group | null = null;
  private unidades: UnidadeEnxame[] = [];
  private modoSimplificado = false;
  private corAtual = '#00a3ad';
  private arcoIris = false;

  public ativo = false;
  public formacoesExecutadas: string[] = [];
  public coresUsadas: string[] = [];
  public formacaoAtual: FormacaoEnxame = 'quadrado';

  constructor(cena: THREE.Scene) {
    this.grupoRaiz = new THREE.Group();
    this.grupoRaiz.name = 'EnxameDrones';
    cena.add(this.grupoRaiz);
  }

  public get quantidade(): number {
    return this.unidades.length;
  }

  public get fonteModelo(): 'procedural-lod' {
    return 'procedural-lod';
  }

  public definirModoSimplificado(ativo: boolean): void {
    this.modoSimplificado = Boolean(ativo);
  }

  public async garantirModeloLodPadrao(): Promise<void> {
    if (!this.modeloBaseLod) {
      this.modeloBaseLod = criarModeloLodProcedural(this.corAtual);
    }
  }

  private _clonarUnidade(indice: number): UnidadeEnxame {
    const base = this.modeloBaseLod || criarModeloLodProcedural(this.corAtual);
    const grupo = base.clone(true);
    const helices: THREE.Object3D[] = [];

    const matLed = new THREE.MeshStandardMaterial({
      color: this.corAtual,
      emissive: this.corAtual,
      emissiveIntensity: 2.3,
      roughness: 0.15,
    });

    grupo.traverse((obj) => {
      if (obj.name === 'led_enxame' && (obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).material = matLed;
      } else if (
        obj.name.toLowerCase().includes('rotor') ||
        obj.name.toLowerCase().includes('prop') ||
        obj.name.toLowerCase().includes('helice')
      ) {
        obj.userData.sentido = helices.length % 2 === 0 ? 1 : -1;
        helices.push(obj);
      }
    });

    return {
      grupo,
      helices,
      matLed,
      posAtual: { x: 0, y: 0, z: 0 },
      posAlvo: { x: 0, y: 0, z: 0 },
      indice,
    };
  }

  public async iniciar(quantidadeDesejada = 12): Promise<number> {
    await this.garantirModeloLodPadrao();
    this.limpar();

    const maxPermitido = this.modoSimplificado ? 12 : 24;
    const qtd = Math.max(4, Math.min(maxPermitido, Math.round(quantidadeDesejada) || 12));
    const cols = Math.ceil(Math.sqrt(qtd));
    const espaco = 1.05;

    for (let i = 0; i < qtd; i++) {
      const col = i % cols;
      const lin = Math.floor(i / cols);
      const x = (col - (cols - 1) / 2) * espaco;
      const y = 3.5 + (lin - (Math.ceil(qtd / cols) - 1) / 2) * espaco;

      const unidade = this._clonarUnidade(i);
      unidade.posAtual = { x, y, z: 0.02 };
      unidade.posAlvo = { x, y, z: 2.5 };
      unidade.grupo.position.copy(simParaThree(x, y, 0.02));
      this.grupoRaiz.add(unidade.grupo);
      this.unidades.push(unidade);
    }

    this.ativo = true;
    this.formacaoAtual = 'quadrado';
    return qtd;
  }

  public definirFormacao(
    nome: string,
    alturaBase = 4.2,
    escala = 3.6
  ): FormacaoEnxame {
    const f = this._normalizarFormacao(nome);
    this.formacaoAtual = f;
    if (!this.formacoesExecutadas.includes(f)) {
      this.formacoesExecutadas.push(f);
    }

    const n = this.unidades.length;
    if (n === 0) return f;

    const centroY = 5.0;
    const alt = Math.max(1.5, Math.min(12, Number(alturaBase) || 4.2));
    const esc = Math.max(1.5, Math.min(8, Number(escala) || 3.6));

    this.unidades.forEach((u, i) => {
      const t = n > 1 ? i / (n - 1) : 0.5;
      let dx = 0;
      let dy = 0;
      let dz = alt;

      if (f === 'linha') {
        dx = (t - 0.5) * esc * 2.2;
        dy = 0;
      } else if (f === 'quadrado') {
        const cols = Math.ceil(Math.sqrt(n));
        const lins = Math.ceil(n / cols);
        const c = i % cols;
        const l = Math.floor(i / cols);
        dx = cols > 1 ? (c / (cols - 1) - 0.5) * esc * 1.8 : 0;
        dy = lins > 1 ? (l / (lins - 1) - 0.5) * esc * 1.8 : 0;
      } else if (f === 'circulo') {
        const ang = (i / n) * Math.PI * 2;
        dx = Math.cos(ang) * esc;
        dy = Math.sin(ang) * esc;
      } else if (f === 'v') {
        const lado = i % 2 === 0 ? 1 : -1;
        const passo = Math.floor((i + 1) / 2) / Math.max(1, Math.ceil(n / 2));
        dx = lado * passo * esc * 1.3;
        dy = -passo * esc * 1.5 + esc * 0.6;
        dz = alt + passo * 1.2;
      } else if (f === 'coracao') {
        const ang = (i / n) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(ang), 3);
        const hz =
          13 * Math.cos(ang) -
          5 * Math.cos(2 * ang) -
          2 * Math.cos(3 * ang) -
          Math.cos(4 * ang);
        dx = (hx / 16) * esc * 1.05;
        dy = 0;
        dz = alt + ((hz + 6) / 22) * esc * 1.25;
      } else if (f === 'espiral') {
        const ang = t * Math.PI * 4;
        const r = (0.25 + 0.75 * t) * esc;
        dx = Math.cos(ang) * r;
        dy = Math.sin(ang) * r;
        dz = alt - 1.0 + t * 3.2;
      } else if (f === 'estrela') {
        const ang = (i / n) * Math.PI * 2;
        const r = i % 2 === 0 ? esc * 1.15 : esc * 0.52;
        dx = Math.cos(ang) * r;
        dy = 0;
        dz = alt + Math.sin(ang) * r * 0.85 + 0.8;
      } else if (f === 'viriato') {
        // Grande "V" luminoso inclinado no céu sobre o Rossio/campo
        const metade = Math.max(1, (n - 1) / 2);
        const rel = (i - metade) / metade;
        dx = rel * esc * 1.45;
        dy = 0;
        dz = alt + Math.abs(rel) * esc * 1.1;
      }

      u.posAlvo = { x: dx, y: centroY + dy, z: Math.max(0.8, dz) };
    });

    return f;
  }

  private _normalizarFormacao(nome: string): FormacaoEnxame {
    const n = (nome || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
    if (n.includes('linh')) return 'linha';
    if (n.includes('quad') || n.includes('grelha')) return 'quadrado';
    if (n.includes('circ') || n.includes('anel')) return 'circulo';
    if (n === 'v' || n.includes('triang')) return 'v';
    if (n.includes('corac')) return 'coracao';
    if (n.includes('espir')) return 'espiral';
    if (n.includes('estrel')) return 'estrela';
    if (n.includes('viriato')) return 'viriato';
    return 'circulo';
  }

  public definirCor(cor: string): void {
    const c = (cor || 'azul').trim().toLowerCase();
    if (!this.coresUsadas.includes(c)) {
      this.coresUsadas.push(c);
    }

    if (c.includes('arco') || c === 'rainbow') {
      this.arcoIris = true;
      return;
    }

    this.arcoIris = false;
    this.corAtual = resolverCorHex(c);
    for (const u of this.unidades) {
      u.matLed.color.set(this.corAtual);
      u.matLed.emissive.set(this.corAtual);
    }
  }

  public mover(dx = 0, dy = 0, dz = 0): void {
    for (const u of this.unidades) {
      u.posAlvo.x = Math.max(-14, Math.min(14, u.posAlvo.x + dx));
      u.posAlvo.y = Math.max(-14, Math.min(14, u.posAlvo.y + dy));
      u.posAlvo.z = Math.max(0.5, Math.min(15, u.posAlvo.z + dz));
    }
  }

  public aterrar(): void {
    for (const u of this.unidades) {
      u.posAlvo.z = 0.02;
    }
  }

  private readonly _corTmp = new THREE.Color();

  public atualizar(dt: number, agoraMs: number): void {
    if (this.unidades.length === 0) return;

    for (let i = 0; i < this.unidades.length; i++) {
      const u = this.unidades[i];
      u.posAtual.x = THREE.MathUtils.damp(u.posAtual.x, u.posAlvo.x, 3.2, dt);
      u.posAtual.y = THREE.MathUtils.damp(u.posAtual.y, u.posAlvo.y, 3.2, dt);
      u.posAtual.z = THREE.MathUtils.damp(u.posAtual.z, u.posAlvo.z, 3.2, dt);

      u.grupo.position.copy(simParaThree(u.posAtual.x, u.posAtual.y, u.posAtual.z));

      if (u.posAtual.z > 0.08) {
        for (const h of u.helices) {
          h.rotation.y += 28 * dt * (Number(h.userData.sentido) || 1);
        }
      }

      if (this.arcoIris) {
        const hue = ((agoraMs * 0.00018 + i / Math.max(1, this.unidades.length)) % 1 + 1) % 1;
        this._corTmp.setHSL(hue, 0.9, 0.56);
        u.matLed.color.copy(this._corTmp);
        u.matLed.emissive.copy(this._corTmp);
      }
    }
  }

  public limpar(): void {
    for (const u of this.unidades) {
      u.grupo.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      this.grupoRaiz.remove(u.grupo);
    }
    this.unidades = [];
    this.ativo = false;
    this.arcoIris = false;
  }

  public reporHistorico(): void {
    this.formacoesExecutadas = [];
    this.coresUsadas = [];
    this.limpar();
  }
}
