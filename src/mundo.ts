import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DroneSimulado, simParaThree } from './drone';
import { GestorEnxame } from './enxame';
import {
  CenarioTreinoDetalhado,
  construirCenarioTreinoDetalhado,
  ControladorAtmosfera,
  criarArcoCorridaDetalhado,
  criarControladorAtmosfera,
  criarPropVisaoDetalhado,
} from './cenarioGraficos';
import {
  ColliderRossio,
  criarRossioProcedural,
  EstadoRossio,
} from './rossio';

export type TipoObjetoVisao =
  | 'pessoa'
  | 'foco_calor'
  | 'incendio'
  | 'veiculo'
  | 'animal'
  | 'obstaculo'
  | 'marcador'
  | 'falso_alarme';

export interface ConfigObjetoVisao {
  tipo: TipoObjetoVisao;
  etiqueta: string;
  x: number;
  y: number;
  z?: number;
  cor: 'vermelho' | 'laranja' | 'amarelo' | 'verde' | 'azul' | 'cinzento';
  temperatura: number;
  falsoAlarme?: boolean;
}

export interface ObjetoVisao3D {
  id: number;
  tipo: TipoObjetoVisao;
  etiqueta: string;
  posSim: { x: number; y: number; z: number };
  cor: string;
  temperatura: number;
  falsoAlarme: boolean;
  inspetado: boolean;
  alertado: boolean;
  grupo: THREE.Group;
  chama?: THREE.Mesh;
  brasasParticulas?: THREE.Points;
  luzFogo?: THREE.PointLight;
}

export interface ObjetoVisaoDetetado {
  id: number;
  tipo: TipoObjetoVisao;
  etiqueta: string;
  cor: string;
  temperatura: number;
  falsoAlarme: boolean;
  distancia: number;
  x: number;
  y: number;
  z: number;
  noCentro: boolean;
}

export interface ConfigObjetoMissao {
  cenario?: 'treino' | 'rossio' | 'espetaculo';
  estrelas?: Array<{ x: number; y: number; z: number }>;
  alvos?: Array<{ x: number; y: number; cor?: number }>;
  arcos?: Array<{ x: number; y: number; z: number; rotacaoRad?: number }>;
  linhasGuia?: Array<Array<{ x: number; y: number; z: number }>>;
  visao?: ConfigObjetoVisao[];
  nevoeiro?: boolean;
  noite?: boolean;
}

export interface ArcoMissao {
  id: number;
  grupo: THREE.Group;
  aro: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>;
  posSim: { x: number; y: number; z: number };
  atravessado: boolean;
}

export interface AlvoMissao {
  id: number;
  x: number;
  y: number;
  cor?: number;
  visitado: boolean;
}

export interface ObjetosMissao {
  estrelas: THREE.Mesh[];
  arcos: ArcoMissao[];
  alvos: AlvoMissao[];
  visao: ObjetoVisao3D[];
  colisores: THREE.Object3D[];
}

function detectarSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function criarTexturaSombraContacto(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function detectarDispositivoFraco(isSoftwareGl: boolean): { fraco: boolean; motivo?: string } {
  if (isSoftwareGl) {
    return { fraco: true, motivo: 'Renderização gráfica por software detetada.' };
  }
  const nucleos = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined;
  if (typeof nucleos === 'number' && nucleos > 0 && nucleos <= 4) {
    return { fraco: true, motivo: `Processador com poucos núcleos (${nucleos} threads).` };
  }
  const mem = typeof navigator !== 'undefined' ? (navigator as { deviceMemory?: number }).deviceMemory : undefined;
  if (typeof mem === 'number' && mem > 0 && mem <= 4) {
    return { fraco: true, motivo: `Memória RAM limitada (${mem} GB).` };
  }
  return { fraco: false };
}

export class Mundo3D {
  private readonly contentor: HTMLElement;
  private readonly drone: DroneSimulado;
  public readonly cena: THREE.Scene;
  public readonly camaraPrincipal: THREE.PerspectiveCamera;
  public readonly renderizador: THREE.WebGLRenderer;
  public readonly controlos: OrbitControls;
  public readonly isSoftwareGl: boolean;
  public readonly enxame: GestorEnxame;
  private modoSimplificado = false;
  private envMapTexture: THREE.Texture | null = null;
  private sombraContacto: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private texturaSombra: THREE.CanvasTexture;

  private readonly larguraFpv = 240;
  private readonly alturaFpv = 150;
  private readonly alvoFpv: THREE.WebGLRenderTarget;
  private readonly bufferFpv: Uint8Array;
  private canvasFpv: HTMLCanvasElement | null = null;

  private readonly grupoTreino: THREE.Group;
  private readonly grupoRossio: THREE.Group;
  private readonly grupoMissao: THREE.Group;
  private atmosfera!: ControladorAtmosfera;
  private cenarioTreinoObj?: CenarioTreinoDetalhado;
  private atualizarRossioFn: ((dt: number, agoraMs: number) => void) | null = null;
  private anisotropyMax = 4;
  private luzAmbiente!: THREE.HemisphereLight;
  private luzSol!: THREE.DirectionalLight;
  private luzContraluz!: THREE.DirectionalLight;

  public colisoresRossio: ColliderRossio[] = [];
  private cenarioAtivo: 'treino' | 'rossio' | 'espetaculo' = 'treino';
  private aoEstadoRossio?: (estado: EstadoRossio) => void;
  private aoDetetarDispositivoFraco?: (motivo: string) => void;
  private framesLentos = 0;
  private avisoFpsDisparado = false;

  public objetosMissao: ObjetosMissao = {
    estrelas: [],
    arcos: [],
    alvos: [],
    visao: [],
    colisores: [],
  };

  private _ultimoTempo = performance.now();
  private _ultimoRenderFpv = 0;
  private _idAnimacao = 0;
  private _timeoutId = 0;
  private _destruido = false;
  private _transicaoCamara: {
    pos: THREE.Vector3;
    alvo: THREE.Vector3;
  } | null = null;
  private readonly _aoRedimensionar: () => void;
  private readonly _resizeObserver: ResizeObserver | null = null;
  private readonly _aoPerderContexto: (e: Event) => void;
  private readonly _aoRestaurarContexto: () => void;
  private readonly _aoIniciarControlo: () => void;

  constructor(
    contentor: HTMLElement,
    drone: DroneSimulado,
    opcoes?: {
      modoSimplificado?: boolean;
      aoEstadoRossio?: (estado: EstadoRossio) => void;
      aoDetetarDispositivoFraco?: (motivo: string) => void;
    }
  ) {
    this.contentor = contentor;
    this.drone = drone;
    this.isSoftwareGl = detectarSoftwareWebGL();
    this.modoSimplificado = Boolean(opcoes?.modoSimplificado);
    this.aoEstadoRossio = opcoes?.aoEstadoRossio;
    this.aoDetetarDispositivoFraco = opcoes?.aoDetetarDispositivoFraco;

    this.cena = new THREE.Scene();
    this.cena.background = new THREE.Color(0x0c141a);
    this.cena.fog = new THREE.Fog(0x0c141a, 28, 78);

    const largura = contentor.clientWidth || 800;
    const altura = contentor.clientHeight || 500;

    this.camaraPrincipal = new THREE.PerspectiveCamera(45, largura / altura, 0.05, 160);
    this.camaraPrincipal.position.set(1.65, 1.15, 2.15);

    this.renderizador = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderizador.outputColorSpace = THREE.SRGBColorSpace;
    this.renderizador.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderizador.toneMappingExposure = 1.08;
    this.renderizador.setSize(largura, altura);
    this.renderizador.setPixelRatio(
      this.isSoftwareGl || this.modoSimplificado ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderizador.shadowMap.enabled = !this.isSoftwareGl && !this.modoSimplificado;
    this.renderizador.shadowMap.type = THREE.PCFSoftShadowMap;
    this.anisotropyMax = this.isSoftwareGl
      ? 2
      : Math.min(8, this.renderizador.capabilities.getMaxAnisotropy());
    contentor.appendChild(this.renderizador.domElement);

    // Ambiente de estúdio procedural para reflexos metálicos no drone e estrelas
    const pmrem = new THREE.PMREMGenerator(this.renderizador);
    this.envMapTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.cena.environment = this.envMapTexture;
    pmrem.dispose();

    this.controlos = new OrbitControls(this.camaraPrincipal, this.renderizador.domElement);
    this.controlos.enableDamping = !this.isSoftwareGl && !this.modoSimplificado;
    this.controlos.dampingFactor = 0.07;
    this.controlos.maxPolarAngle = Math.PI / 2 - 0.03;
    this.controlos.minDistance = 0.42;
    this.controlos.maxDistance = 42;
    this.controlos.target.set(0, 0.14, 0);

    // Alvo de renderização para a janela da câmara de bordo
    this.alvoFpv = new THREE.WebGLRenderTarget(this.larguraFpv, this.alturaFpv);
    this.bufferFpv = new Uint8Array(this.larguraFpv * this.alturaFpv * 4);

    this.grupoTreino = new THREE.Group();
    this.grupoTreino.name = 'CenarioTreino';
    this.grupoRossio = new THREE.Group();
    this.grupoRossio.name = 'CenarioRossio';
    this.grupoRossio.visible = false;
    this.grupoMissao = new THREE.Group();
    this.grupoMissao.name = 'ObjetosMissao';

    this.texturaSombra = criarTexturaSombraContacto();
    this.sombraContacto = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.68),
      new THREE.MeshBasicMaterial({
        map: this.texturaSombra,
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
      })
    );
    this.sombraContacto.rotation.x = -Math.PI / 2;
    this.sombraContacto.position.set(0, 0.008, 0);
    this.cena.add(this.sombraContacto);

    this.atmosfera = criarControladorAtmosfera(this.isSoftwareGl || this.modoSimplificado);
    this.atmosfera.definirModo('treino', this.isSoftwareGl || this.modoSimplificado);
    this.cena.add(this.atmosfera.grupo);

    this._montarIluminacao();
    this._montarCenarioTreino();
    this.cena.add(this.grupoTreino);
    this.cena.add(this.grupoRossio);
    this.cena.add(this.drone.grupo);
    this.cena.add(this.grupoMissao);

    this.enxame = new GestorEnxame(this.cena);
    this.enxame.definirModoSimplificado(this.modoSimplificado);

    if (!this.isSoftwareGl) {
      this.renderizador.compile(this.cena, this.camaraPrincipal);
    }

    this._aoRedimensionar = () => this.redimensionar();
    this._aoPerderContexto = (e: Event) => e.preventDefault();
    this._aoRestaurarContexto = () => this.redimensionar();
    this._aoIniciarControlo = () => {
      this._transicaoCamara = null;
    };

    window.addEventListener('resize', this._aoRedimensionar);
    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this.redimensionar());
      this._resizeObserver.observe(contentor);
    }
    this.controlos.addEventListener('start', this._aoIniciarControlo);
    this.renderizador.domElement.addEventListener('webglcontextlost', this._aoPerderContexto);
    this.renderizador.domElement.addEventListener('webglcontextrestored', this._aoRestaurarContexto);

    this._iniciarCiclo();
  }

  public focarDrone(): void {
    const p = simParaThree(this.drone.pos.x, this.drone.pos.y, this.drone.pos.z);
    this._transicaoCamara = {
      pos: new THREE.Vector3(p.x - 0.48, p.y + 0.28, p.z - 0.56),
      alvo: new THREE.Vector3(p.x, p.y + 0.06, p.z),
    };
  }

  public vistaCampo(): void {
    this._transicaoCamara = {
      pos: new THREE.Vector3(5.2, 4.4, 6.8),
      alvo: new THREE.Vector3(0, 0.8, -2),
    };
  }

  private _montarIluminacao(): void {
    this.luzAmbiente = new THREE.HemisphereLight(0xdff4f7, 0x20322b, 0.95);
    this.cena.add(this.luzAmbiente);

    const tamSombra = this.isSoftwareGl || this.modoSimplificado ? 1024 : 2048;
    this.luzSol = new THREE.DirectionalLight(0xfff4e0, 1.45);
    this.luzSol.position.set(14, 22, 12);
    this.luzSol.castShadow = !this.isSoftwareGl && !this.modoSimplificado;
    this.luzSol.shadow.mapSize.set(tamSombra, tamSombra);
    this.luzSol.shadow.camera.near = 1;
    this.luzSol.shadow.camera.far = 62;
    this.luzSol.shadow.camera.left = -18;
    this.luzSol.shadow.camera.right = 18;
    this.luzSol.shadow.camera.top = 18;
    this.luzSol.shadow.camera.bottom = -18;
    this.luzSol.shadow.radius = 2.5;
    this.luzSol.shadow.bias = -0.0004;
    this.luzSol.shadow.normalBias = 0.02;
    this.cena.add(this.luzSol);

    // Luz de recorte fria no lado oposto para silhuetas nítidas em 3D
    this.luzContraluz = new THREE.DirectionalLight(0x8ecae6, 0.45);
    this.luzContraluz.position.set(-14, 10, -14);
    this.cena.add(this.luzContraluz);
  }

  private _montarCenarioTreino(): void {
    while (this.grupoTreino.children.length > 0) {
      const child = this.grupoTreino.children[0];
      child.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      this.grupoTreino.remove(child);
    }

    const detalhado = construirCenarioTreinoDetalhado(
      this.anisotropyMax,
      this.isSoftwareGl || this.modoSimplificado
    );
    this.cenarioTreinoObj = detalhado;
    this.grupoTreino.add(detalhado.grupo);
  }

  public definirModoSimplificado(ativo: boolean): void {
    this.modoSimplificado = Boolean(ativo);
    this.enxame.definirModoSimplificado(this.modoSimplificado);
    this.renderizador.setPixelRatio(
      this.isSoftwareGl || this.modoSimplificado ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderizador.shadowMap.enabled = !this.isSoftwareGl && !this.modoSimplificado;
    this.luzSol.castShadow = !this.isSoftwareGl && !this.modoSimplificado;
    this.controlos.enableDamping = !this.isSoftwareGl && !this.modoSimplificado;
    this._montarCenarioTreino();
    this.redimensionar();
    if (this.cenarioAtivo === 'rossio') {
      void this.carregarCenarioRossio();
    }
  }

  private _limparGrupoRossio(): void {
    this.atualizarRossioFn = null;
    while (this.grupoRossio.children.length > 0) {
      const child = this.grupoRossio.children[0];
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      this.grupoRossio.remove(child);
    }
    this.colisoresRossio = [];
  }

  public async carregarCenarioRossio(): Promise<void> {
    this._limparGrupoRossio();

    const { grupo, colisores, atualizar } = criarRossioProcedural(
      this.modoSimplificado || this.isSoftwareGl,
      this.anisotropyMax
    );
    this.grupoRossio.add(grupo);
    this.atualizarRossioFn = atualizar;
    this.colisoresRossio = colisores;
    this.aoEstadoRossio?.({
      aCarregar: false,
      progresso: 100,
      mensagem: `Rossio de Viseu 3D ativo (${this.colisoresRossio.length} colisores).`,
      fonte: 'procedural',
      totalColisores: this.colisoresRossio.length,
    });
  }

  public verificarColisaoDrone(xSim: number, ySim: number, zSim: number): string | null {
    if (this.cenarioAtivo !== 'rossio' || this.colisoresRossio.length === 0) return null;
    const ponto = simParaThree(xSim, ySim, zSim + 0.05);
    const esfera = new THREE.Sphere(ponto, 0.28);
    for (const col of this.colisoresRossio) {
      if (col.box.intersectsSphere(esfera)) {
        return col.nome;
      }
    }
    return null;
  }

  public definirCanvasFpv(canvas: HTMLCanvasElement | null): void {
    this.canvasFpv = canvas;
  }

  public limparMissao(): void {
    while (this.grupoMissao.children.length > 0) {
      const child = this.grupoMissao.children[0];
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
          else mesh.material.dispose();
        }
      });
      this.grupoMissao.remove(child);
    }
    this.objetosMissao = {
      estrelas: [],
      arcos: [],
      alvos: [],
      visao: [],
      colisores: [],
    };
  }

  private _corHexPorNome(nome: string): number {
    switch (nome) {
      case 'vermelho':
        return 0xef4444;
      case 'laranja':
        return 0xf57b20;
      case 'amarelo':
        return 0xfeca1d;
      case 'verde':
        return 0x22c55e;
      case 'azul':
        return 0x00a3ad;
      default:
        return 0x8b98a1;
    }
  }

  private _criarMalhaObjetoVisao(cfg: ConfigObjetoVisao): {
    grupo: THREE.Group;
    chama?: THREE.Mesh;
    brasasParticulas?: THREE.Points;
    luzFogo?: THREE.PointLight;
  } {
    return criarPropVisaoDetalhado(
      cfg.tipo,
      this._corHexPorNome(cfg.cor),
      cfg.temperatura,
      this.isSoftwareGl || this.modoSimplificado
    );
  }

  public carregarObjetosMissao(configMissao?: ConfigObjetoMissao): void {
    this.limparMissao();
    this.enxame.reporHistorico();

    const cenario = configMissao?.cenario || 'treino';
    this.cenarioAtivo = cenario;
    const ehRossio = cenario === 'rossio';
    this.grupoTreino.visible = !ehRossio;
    this.grupoRossio.visible = ehRossio;

    if (ehRossio) {
      void this.carregarCenarioRossio();
    } else {
      this.colisoresRossio = [];
    }

    // Atualizar atmosfera (céu procedural, serra no horizonte, nevoeiro e iluminação 3 pontos)
    const noite = Boolean(configMissao?.noite || cenario === 'espetaculo');
    const nevoeiro = Boolean(configMissao?.nevoeiro);
    if (noite) {
      this.atmosfera.definirModo(
        cenario === 'espetaculo' ? 'espetaculo' : 'noite',
        this.isSoftwareGl || this.modoSimplificado
      );
      this.cena.background = new THREE.Color(0x040914);
      this.cena.fog = new THREE.Fog(0x07111e, nevoeiro ? 6 : 22, nevoeiro ? 22 : 76);
      this.luzAmbiente.intensity = 0.34;
      this.luzSol.intensity = 0.42;
      this.luzContraluz.intensity = 0.32;
    } else if (nevoeiro) {
      this.atmosfera.definirModo('nevoeiro', this.isSoftwareGl || this.modoSimplificado);
      this.cena.background = new THREE.Color(0x3a4c56);
      this.cena.fog = new THREE.Fog(0x415662, 5, 22);
      this.luzAmbiente.intensity = 0.85;
      this.luzSol.intensity = 0.75;
      this.luzContraluz.intensity = 0.35;
    } else if (ehRossio) {
      this.atmosfera.definirModo('rossio', this.isSoftwareGl || this.modoSimplificado);
      this.cena.background = new THREE.Color(0x9bc8de);
      this.cena.fog = new THREE.Fog(0xaed3e4, 28, 86);
      this.luzAmbiente.intensity = 1.1;
      this.luzSol.intensity = 1.55;
      this.luzSol.color.setHex(0xfff5e2);
      this.luzContraluz.intensity = 0.45;
    } else {
      this.atmosfera.definirModo('treino', this.isSoftwareGl || this.modoSimplificado);
      this.cena.background = new THREE.Color(0x1b3b4e);
      this.cena.fog = new THREE.Fog(0x4a7387, 30, 92);
      this.luzAmbiente.intensity = 1.0;
      this.luzSol.intensity = 1.45;
      this.luzSol.color.setHex(0xfff2da);
      this.luzContraluz.intensity = 0.48;
    }

    if (!configMissao) return;

    if (Array.isArray(configMissao.estrelas)) {
      configMissao.estrelas.forEach((p, idx) => {
        const estrela = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.32, 0),
          new THREE.MeshStandardMaterial({
            color: 0xfeca1d,
            emissive: 0xf57b20,
            emissiveIntensity: 0.72,
            roughness: 0.18,
            metalness: 0.75,
          })
        );
        const aroEstrela = new THREE.Mesh(
          new THREE.TorusGeometry(0.45, 0.022, 8, 24),
          new THREE.MeshStandardMaterial({
            color: 0xfff3c4,
            emissive: 0xfeca1d,
            emissiveIntensity: 0.9,
          })
        );
        aroEstrela.rotation.x = Math.PI / 3;
        estrela.add(aroEstrela);
        estrela.position.copy(simParaThree(p.x, p.y, p.z));
        estrela.userData = { id: idx, posSim: { ...p }, baseY: estrela.position.y, recolhida: false };
        this.grupoMissao.add(estrela);
        this.objetosMissao.estrelas.push(estrela);
      });
    }

    if (Array.isArray(configMissao.alvos)) {
      configMissao.alvos.forEach((a, idx) => {
        const corAlvo = a.cor || 0x79c4a3;
        const anel = new THREE.Mesh(
          new THREE.RingGeometry(0.46, 0.74, 32),
          new THREE.MeshStandardMaterial({
            color: corAlvo,
            emissive: corAlvo,
            emissiveIntensity: 0.5,
            side: THREE.DoubleSide,
          })
        );
        anel.rotation.x = -Math.PI / 2;
        anel.position.copy(simParaThree(a.x, a.y, 0.044));

        const centro = new THREE.Mesh(
          new THREE.CircleGeometry(0.32, 24),
          new THREE.MeshBasicMaterial({
            color: corAlvo,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
          })
        );
        centro.rotation.x = -Math.PI / 2;
        centro.position.copy(simParaThree(a.x, a.y, 0.046));

        this.grupoMissao.add(anel, centro);
        this.objetosMissao.alvos.push({ id: idx, ...a, visitado: false });
      });
    }

    if (Array.isArray(configMissao.arcos)) {
      configMissao.arcos.forEach((arco, idx) => {
        const { grupo: grupoArco, aro } = criarArcoCorridaDetalhado(arco.z, arco.rotacaoRad || 0);
        grupoArco.position.copy(simParaThree(arco.x, arco.y, arco.z));

        this.grupoMissao.add(grupoArco);
        this.objetosMissao.arcos.push({
          id: idx,
          grupo: grupoArco,
          aro,
          posSim: { x: arco.x, y: arco.y, z: arco.z },
          atravessado: false,
        });
      });
    }

    if (Array.isArray(configMissao.visao)) {
      configMissao.visao.forEach((cfg, idx) => {
        const zBase = cfg.z ?? 0;
        const { grupo, chama, brasasParticulas, luzFogo } = this._criarMalhaObjetoVisao(cfg);
        grupo.position.copy(simParaThree(cfg.x, cfg.y, zBase));
        this.grupoMissao.add(grupo);
        this.objetosMissao.visao.push({
          id: idx,
          tipo: cfg.tipo,
          etiqueta: cfg.etiqueta,
          posSim: { x: cfg.x, y: cfg.y, z: zBase },
          cor: cfg.cor,
          temperatura: cfg.temperatura,
          falsoAlarme: Boolean(cfg.falsoAlarme || cfg.tipo === 'falso_alarme'),
          inspetado: false,
          alertado: false,
          grupo,
          chama,
          brasasParticulas,
          luzFogo,
        });
      });
    }

    if (Array.isArray(configMissao.linhasGuia)) {
      configMissao.linhasGuia.forEach((pontos) => {
        const vertices = pontos.map((pt) => simParaThree(pt.x, pt.y, pt.z));
        const geo = new THREE.BufferGeometry().setFromPoints(vertices);
        const linha = new THREE.Line(
          geo,
          new THREE.LineDashedMaterial({ color: 0x00a3ad, dashSize: 0.3, gapSize: 0.2 })
        );
        linha.computeLineDistances();
        this.grupoMissao.add(linha);
      });
    }
  }

  public analisarVisao(raioMax = 14): ObjetoVisaoDetetado[] {
    this.drone.sincronizarTransformacao(0);
    this.drone.grupo.updateMatrixWorld(true);
    const dirCamara = new THREE.Vector3(0, 0, -1).applyQuaternion(
      this.drone.camaraBordo.getWorldQuaternion(new THREE.Quaternion())
    );
    const posCamara = this.drone.camaraBordo.getWorldPosition(new THREE.Vector3());
    const vetorAlvo = new THREE.Vector3();

    const detetados: ObjetoVisaoDetetado[] = [];

    for (const obj of this.objetosMissao.visao) {
      const alvoThree = simParaThree(obj.posSim.x, obj.posSim.y, obj.posSim.z + 0.6);
      vetorAlvo.subVectors(alvoThree, posCamara);
      const distancia = vetorAlvo.length();
      if (distancia > raioMax) continue;

      const anguloCos = dirCamara.dot(vetorAlvo.clone().normalize());
      const noCone = anguloCos >= 0.45 || distancia <= 2.4;
      if (!noCone) continue;

      detetados.push({
        id: obj.id,
        tipo: obj.tipo,
        etiqueta: obj.etiqueta,
        cor: obj.cor,
        temperatura: obj.temperatura,
        falsoAlarme: obj.falsoAlarme,
        distancia: Number(distancia.toFixed(2)),
        x: obj.posSim.x,
        y: obj.posSim.y,
        z: obj.posSim.z,
        noCentro: anguloCos >= 0.85 || distancia <= 2.2,
      });
    }

    detetados.sort((a, b) => a.distancia - b.distancia);
    return detetados;
  }

  public inspecionarAlvo(): ObjetoVisaoDetetado | null {
    const lista = this.analisarVisao(6.0);
    const alvo = lista[0] || null;
    if (!alvo) return null;

    const registo = this.objetosMissao.visao.find((v) => v.id === alvo.id);
    if (registo) {
      registo.inspetado = true;
    }
    return alvo;
  }

  public obterTemperaturaCentro(): number {
    const lista = this.analisarVisao(12);
    const alvo = lista.find((v) => v.noCentro) || lista[0];
    if (!alvo) return 16.2;
    return alvo.temperatura;
  }

  public medirDistancia(direcao: string): number {
    const lim = 15;
    const { x, y, z } = this.drone.pos;
    const ang = this.drone.guinadaRad;

    let dirX = 0;
    let dirY = 0;
    let dirZ = 0;

    switch ((direcao || 'frente').toLowerCase()) {
      case 'frente':
        dirX = Math.sin(ang);
        dirY = Math.cos(ang);
        break;
      case 'tras':
      case 'trás':
        dirX = -Math.sin(ang);
        dirY = -Math.cos(ang);
        break;
      case 'direita':
        dirX = Math.cos(ang);
        dirY = -Math.sin(ang);
        break;
      case 'esquerda':
        dirX = -Math.cos(ang);
        dirY = Math.sin(ang);
        break;
      case 'cima':
        dirZ = 1;
        break;
      case 'baixo':
        return Number(Math.max(0, z).toFixed(2));
      default:
        dirX = Math.sin(ang);
        dirY = Math.cos(ang);
    }

    let distMin = 15;
    if (dirZ > 0) return Number(Math.max(0, 16 - z).toFixed(2));
    if (dirX > 0.01) distMin = Math.min(distMin, (lim - x) / dirX);
    if (dirX < -0.01) distMin = Math.min(distMin, (-lim - x) / dirX);
    if (dirY > 0.01) distMin = Math.min(distMin, (lim - y) / dirY);
    if (dirY < -0.01) distMin = Math.min(distMin, (-lim - y) / dirY);

    if (this.cenarioAtivo === 'rossio' && this.colisoresRossio.length > 0) {
      const origemRay = simParaThree(x, y, z + 0.05);
      const dirThree = new THREE.Vector3(dirX, dirZ, -dirY).normalize();
      const ray = new THREE.Ray(origemRay, dirThree);
      const hitPoint = new THREE.Vector3();
      for (const col of this.colisoresRossio) {
        if (ray.intersectBox(col.box, hitPoint)) {
          distMin = Math.min(distMin, origemRay.distanceTo(hitPoint));
        }
      }
    }

    return Number(Math.max(0, distMin).toFixed(2));
  }

  public redimensionar(): void {
    if (!this.contentor || this._destruido) return;
    const w = this.contentor.clientWidth;
    const h = this.contentor.clientHeight;
    if (w <= 0 || h <= 0) return;
    this.camaraPrincipal.aspect = w / h;
    this.camaraPrincipal.updateProjectionMatrix();
    this.renderizador.setSize(w, h);
  }

  private _atualizarFpv(agora: number): void {
    const intervalo = this.isSoftwareGl || this.modoSimplificado ? 160 : 45;
    if (!this.canvasFpv || agora - this._ultimoRenderFpv < intervalo) return;
    this._ultimoRenderFpv = agora;

    const emModoTermico = this.drone.modoTermico;
    const nevoeiroOriginal = this.cena.fog;
    const fundoOriginal = this.cena.background;
    const restaurarMateriais: Array<{
      mat: THREE.MeshStandardMaterial;
      emissive: THREE.Color;
      emissiveIntensity: number;
    }> = [];

    if (emModoTermico) {
      // Câmara térmica oculta céu diurno e destaca fontes de calor > 25°C
      this.atmosfera.definirVisibilidadeTermica(true);
      this.cena.background = new THREE.Color(0x060914);
      this.cena.fog = null;
      for (const obj of this.objetosMissao.visao) {
        const calorNorm = Math.max(0, Math.min(1, (obj.temperatura - 22) / 70));
        if (calorNorm > 0.05) {
          obj.grupo.traverse((node) => {
            const mesh = node as THREE.Mesh;
            const mat = mesh.material as THREE.MeshStandardMaterial;
            if (mesh.isMesh && mat && 'emissive' in mat) {
              restaurarMateriais.push({
                mat,
                emissive: mat.emissive.clone(),
                emissiveIntensity: mat.emissiveIntensity,
              });
              mat.emissive.setRGB(1, 0.72 * calorNorm + 0.15, 0.2 * calorNorm);
              mat.emissiveIntensity = 1.1 + calorNorm * 2.2;
            }
          });
        }
      }
    }

    this.renderizador.setRenderTarget(this.alvoFpv);
    this.renderizador.render(this.cena, this.drone.camaraBordo);
    this.renderizador.readRenderTargetPixels(
      this.alvoFpv,
      0,
      0,
      this.larguraFpv,
      this.alturaFpv,
      this.bufferFpv
    );
    this.renderizador.setRenderTarget(null);

    if (emModoTermico) {
      this.atmosfera.definirVisibilidadeTermica(false);
      this.cena.background = fundoOriginal;
      this.cena.fog = nevoeiroOriginal;
      for (const r of restaurarMateriais) {
        r.mat.emissive.copy(r.emissive);
        r.mat.emissiveIntensity = r.emissiveIntensity;
      }
    }

    const ctx2d = this.canvasFpv.getContext('2d');
    if (!ctx2d) return;

    const imgData = ctx2d.createImageData(this.larguraFpv, this.alturaFpv);
    const w = this.larguraFpv;
    const h = this.alturaFpv;
    for (let y = 0; y < h; y++) {
      const linhaOrigem = (h - 1 - y) * w * 4;
      const linhaDestino = y * w * 4;
      if (!emModoTermico) {
        imgData.data.set(this.bufferFpv.subarray(linhaOrigem, linhaOrigem + w * 4), linhaDestino);
      } else {
        // Paleta Ironbow FLIR para câmara térmica em tempo real
        for (let x = 0; x < w; x++) {
          const iSrc = linhaOrigem + x * 4;
          const iDst = linhaDestino + x * 4;
          const r = this.bufferFpv[iSrc];
          const g = this.bufferFpv[iSrc + 1];
          const b = this.bufferFpv[iSrc + 2];
          const lum = (0.38 * r + 0.48 * g + 0.14 * b) / 255;
          const t = Math.min(1, Math.max(0, Math.pow(lum, 0.88)));

          let tr = 12;
          let tg = 6;
          let tb = 54;
          if (t < 0.25) {
            const k = t / 0.25;
            tr = 12 + k * 75;
            tg = 6 + k * 8;
            tb = 54 + k * 86;
          } else if (t < 0.55) {
            const k = (t - 0.25) / 0.3;
            tr = 87 + k * 128;
            tg = 14 + k * 42;
            tb = 140 - k * 65;
          } else if (t < 0.82) {
            const k = (t - 0.55) / 0.27;
            tr = 215 + k * 40;
            tg = 56 + k * 142;
            tb = 75 - k * 60;
          } else {
            const k = (t - 0.82) / 0.18;
            tr = 255;
            tg = 198 + k * 57;
            tb = 15 + k * 235;
          }
          imgData.data[iDst] = tr;
          imgData.data[iDst + 1] = tg;
          imgData.data[iDst + 2] = tb;
          imgData.data[iDst + 3] = 255;
        }
      }
    }
    ctx2d.putImageData(imgData, 0, 0);

    if (emModoTermico) {
      const tempC = this.obterTemperaturaCentro();
      ctx2d.fillStyle = 'rgba(10, 12, 22, 0.72)';
      ctx2d.fillRect(6, 6, 94, 20);
      ctx2d.fillStyle = tempC >= 55 ? '#ff7b20' : tempC >= 30 ? '#feca1d' : '#79c4a3';
      ctx2d.font = 'bold 11px monospace';
      ctx2d.fillText(`TÉRMICA ${tempC.toFixed(0)}°C`, 11, 19);
    }
  }

  private _afterDraw(cb: () => void): void {
    const gl = this.renderizador.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this._timeoutId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this._destruido) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this._timeoutId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this._timeoutId = window.setTimeout(cb, 80);
      }
    };
    this._timeoutId = window.setTimeout(poll, 5);
  }

  private _iniciarCiclo(): void {
    const ciclo = (agora: number) => {
      if (this._destruido) return;

      const deltaBrutoMs = agora - this._ultimoTempo;
      const dt = Math.min(0.05, Math.max(0.001, deltaBrutoMs / 1000));
      this._ultimoTempo = agora;

      if (!this.isSoftwareGl && !this.modoSimplificado && !this.avisoFpsDisparado) {
        if (deltaBrutoMs > 48) {
          this.framesLentos += 1;
          if (this.framesLentos >= 24) {
            this.avisoFpsDisparado = true;
            this.aoDetetarDispositivoFraco?.('Desempenho gráfico reduzido (< 20 FPS) detetado.');
          }
        } else {
          this.framesLentos = Math.max(0, this.framesLentos - 1);
        }
      }

      this.drone.sincronizarTransformacao(dt);
      this.enxame.atualizar(dt, agora);

      // Atualizar sombra de contacto no solo
      this.sombraContacto.position.set(this.drone.pos.x, 0.008, -this.drone.pos.y);
      const escalaSombra = 1 + Math.min(1.5, this.drone.pos.z * 0.14);
      this.sombraContacto.scale.setScalar(escalaSombra);
      this.sombraContacto.material.opacity = Math.max(0.12, 0.45 - this.drone.pos.z * 0.04);

      if (this._transicaoCamara) {
        const alvoPos = this._transicaoCamara.pos;
        const alvoLook = this._transicaoCamara.alvo;
        this.camaraPrincipal.position.x = THREE.MathUtils.damp(this.camaraPrincipal.position.x, alvoPos.x, 6, dt);
        this.camaraPrincipal.position.y = THREE.MathUtils.damp(this.camaraPrincipal.position.y, alvoPos.y, 6, dt);
        this.camaraPrincipal.position.z = THREE.MathUtils.damp(this.camaraPrincipal.position.z, alvoPos.z, 6, dt);
        this.controlos.target.x = THREE.MathUtils.damp(this.controlos.target.x, alvoLook.x, 6, dt);
        this.controlos.target.y = THREE.MathUtils.damp(this.controlos.target.y, alvoLook.y, 6, dt);
        this.controlos.target.z = THREE.MathUtils.damp(this.controlos.target.z, alvoLook.z, 6, dt);
        if (
          this.camaraPrincipal.position.distanceTo(alvoPos) < 0.02 &&
          this.controlos.target.distanceTo(alvoLook) < 0.02
        ) {
          this._transicaoCamara = null;
        }
      }

      this.atmosfera.atualizar(dt, agora);
      if (this.cenarioAtivo !== 'rossio') {
        this.cenarioTreinoObj?.atualizar(dt, agora, this.cenarioAtivo === 'espetaculo');
      } else {
        this.atualizarRossioFn?.(dt, agora);
      }

      for (const est of this.objetosMissao.estrelas) {
        if (est.visible) {
          est.rotation.y += dt * 1.9;
          const baseY = Number(est.userData.baseY ?? est.position.y);
          est.position.y = baseY + Math.sin(agora * 0.003 + Number(est.userData.id || 0)) * 0.07;
        }
      }

      for (const vis of this.objetosMissao.visao) {
        if (vis.chama) {
          const pulso = 0.92 + Math.sin(agora * 0.012 + vis.id) * 0.14;
          vis.chama.scale.set(pulso, 0.95 + Math.cos(agora * 0.015 + vis.id) * 0.16, pulso);
        }
        if (vis.luzFogo) {
          vis.luzFogo.intensity = 2.0 + Math.sin(agora * 0.022 + vis.id) * 0.65;
        }
        if (vis.brasasParticulas) {
          const posAttr = vis.brasasParticulas.geometry.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            let py = posAttr.getY(i) + dt * (0.65 + (i % 3) * 0.25);
            if (py > 1.75) py = 0.2;
            posAttr.setY(i, py);
          }
          posAttr.needsUpdate = true;
        }
      }

      this.controlos.update();
      this.renderizador.render(this.cena, this.camaraPrincipal);
      this._atualizarFpv(agora);

      if (this.isSoftwareGl) {
        this._afterDraw(() => {
          if (!this._destruido) ciclo(performance.now());
        });
      } else {
        this._idAnimacao = requestAnimationFrame(ciclo);
      }
    };
    this._idAnimacao = requestAnimationFrame(ciclo);
  }

  public destruir(): void {
    this._destruido = true;
    cancelAnimationFrame(this._idAnimacao);
    clearTimeout(this._timeoutId);
    this._resizeObserver?.disconnect();
    window.removeEventListener('resize', this._aoRedimensionar);
    this.controlos.removeEventListener('start', this._aoIniciarControlo);
    this.renderizador.domElement.removeEventListener('webglcontextlost', this._aoPerderContexto);
    this.renderizador.domElement.removeEventListener('webglcontextrestored', this._aoRestaurarContexto);
    this.limparMissao();
    this._limparGrupoRossio();
    this.atmosfera.destruir();
    this.enxame.limpar();
    this.sombraContacto.geometry.dispose();
    this.sombraContacto.material.dispose();
    this.texturaSombra.dispose();
    if (this.envMapTexture) this.envMapTexture.dispose();
    this.alvoFpv.dispose();
    this.controlos.dispose();
    this.renderizador.dispose();
    if (this.renderizador.domElement.parentNode === this.contentor) {
      this.contentor.removeChild(this.renderizador.domElement);
    }
  }
}
