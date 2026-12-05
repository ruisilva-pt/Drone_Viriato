import * as THREE from 'three';
import { simParaThree } from './drone';

export type ModoAtmosfera = 'treino' | 'rossio' | 'espetaculo' | 'nevoeiro' | 'noite';

export interface ConjuntoTexturasPBR {
  mapa: THREE.CanvasTexture;
  bump?: THREE.CanvasTexture;
}

export interface ControladorAtmosfera {
  grupo: THREE.Group;
  definirModo: (modo: ModoAtmosfera, simplificado: boolean) => void;
  definirVisibilidadeTermica: (ativo: boolean) => void;
  atualizar: (dt: number, agoraMs: number) => void;
  destruir: () => void;
}

export interface CenarioTreinoDetalhado {
  grupo: THREE.Group;
  grupoEspetaculo: THREE.Group;
  atualizar: (dt: number, agoraMs: number, emEspetaculo: boolean) => void;
}

// ============================================================================
// GERADORES PROCEDURAIS DE TEXTURAS PBR (ALBEDO + BUMP)
// ============================================================================

function ruidoDet(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function criarTexturasCalcadaPortuguesa(
  anisotropy = 4,
  simplificado = false
): ConjuntoTexturasPBR {
  const tam = simplificado ? 256 : 512;
  const cCor = document.createElement('canvas');
  cCor.width = tam;
  cCor.height = tam;
  const ctx = cCor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = tam;
  cBump.height = tam;
  const btx = cBump.getContext('2d')!;

  // Argamassa de base entre pedras
  ctx.fillStyle = '#54514b';
  ctx.fillRect(0, 0, tam, tam);
  btx.fillStyle = '#222222';
  btx.fillRect(0, 0, tam, tam);

  const passo = tam / 16; // 16x16 pedras por mosaico
  for (let gy = 0; gy < 16; gy++) {
    for (let gx = 0; gx < 16; gx++) {
      const u = gx / 16;
      const v = gy / 16;
      // Padrão clássico em ondas "Mar Largo" típico do Rossio de Viseu
      const onda = Math.sin(u * Math.PI * 2) * 0.16;
      const banda = Math.floor((v + onda + 2) * 4) % 2;
      const ehClara = banda === 0;

      const r = ruidoDet(gx * 3.1, gy * 7.4);
      const r2 = ruidoDet(gx * 9.7, gy * 2.3);
      const cx = (gx + 0.5 + (r - 0.5) * 0.12) * passo;
      const cy = (gy + 0.5 + (r2 - 0.5) * 0.12) * passo;
      const w = passo * (0.78 + r * 0.12);
      const h = passo * (0.76 + r2 * 0.12);

      if (ehClara) {
        const tom = Math.round(212 + (r - 0.5) * 26);
        const quente = Math.round(tom - 4 - r2 * 6);
        ctx.fillStyle = `rgb(${tom}, ${tom - 2}, ${quente})`;
      } else {
        const tom = Math.round(52 + (r - 0.5) * 18);
        ctx.fillStyle = `rgb(${tom}, ${tom + 4}, ${tom + 9})`;
      }

      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.max(2, passo * 0.18));
      ctx.fill();

      // Relevo da pedra no bump map (centro mais alto, borda chanfrada)
      const gradBump = btx.createRadialGradient(cx, cy, passo * 0.08, cx, cy, passo * 0.52);
      const valCentro = Math.round(215 + (r - 0.5) * 35);
      gradBump.addColorStop(0, `rgb(${valCentro},${valCentro},${valCentro})`);
      gradBump.addColorStop(0.75, 'rgb(165,165,165)');
      gradBump.addColorStop(1, 'rgb(60,60,60)');
      btx.fillStyle = gradBump;
      btx.beginPath();
      btx.roundRect(cx - w / 2, cy - h / 2, w, h, Math.max(2, passo * 0.18));
      btx.fill();
    }
  }

  // Micro-grão mineral natural
  if (!simplificado) {
    for (let i = 0; i < 2400; i++) {
      const px = ruidoDet(i, 1.3) * tam;
      const py = ruidoDet(i, 4.9) * tam;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,20,20,0.07)';
      ctx.fillRect(px, py, 2, 2);
    }
  }

  const mapa = new THREE.CanvasTexture(cCor);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = THREE.RepeatWrapping;
  mapa.wrapT = THREE.RepeatWrapping;
  mapa.repeat.set(9, 9);
  mapa.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(9, 9);
  bump.anisotropy = anisotropy;

  return { mapa, bump };
}

export function criarTexturasAsfaltoPista(
  anisotropy = 4,
  simplificado = false
): ConjuntoTexturasPBR {
  const tam = simplificado ? 256 : 512;
  const cCor = document.createElement('canvas');
  cCor.width = tam;
  cCor.height = tam;
  const ctx = cCor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = tam;
  cBump.height = tam;
  const btx = cBump.getContext('2d')!;

  ctx.fillStyle = '#1b262d';
  ctx.fillRect(0, 0, tam, tam);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, tam, tam);

  // Juntas de dilatação em betão/asfalto (1 tile = 4m x 4m)
  ctx.strokeStyle = 'rgba(11, 18, 22, 0.72)';
  ctx.lineWidth = Math.max(2, tam / 170);
  ctx.strokeRect(1, 1, tam - 2, tam - 2);
  ctx.beginPath();
  ctx.moveTo(tam / 2, 0);
  ctx.lineTo(tam / 2, tam);
  ctx.moveTo(0, tam / 2);
  ctx.lineTo(tam, tam / 2);
  ctx.stroke();

  btx.strokeStyle = '#303030';
  btx.lineWidth = Math.max(2, tam / 150);
  btx.strokeRect(1, 1, tam - 2, tam - 2);

  // Agregado mineral fino do asfalto aeronáutico
  const pontos = simplificado ? 1600 : 6500;
  for (let i = 0; i < pontos; i++) {
    const x = ruidoDet(i * 1.7, 3.1) * tam;
    const y = ruidoDet(i * 5.3, 8.7) * tam;
    const brilho = Math.round(24 + ruidoDet(i, 19.2) * 32);
    ctx.fillStyle = `rgb(${brilho}, ${brilho + 8}, ${brilho + 14})`;
    ctx.fillRect(x, y, 2, 2);

    const bVal = Math.round(95 + ruidoDet(i, 11.4) * 90);
    btx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    btx.fillRect(x, y, 2, 2);
  }

  // Marcações métricas subtis (cruz central)
  ctx.strokeStyle = 'rgba(0, 163, 173, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tam * 0.45, tam * 0.5);
  ctx.lineTo(tam * 0.55, tam * 0.5);
  ctx.moveTo(tam * 0.5, tam * 0.45);
  ctx.lineTo(tam * 0.5, tam * 0.55);
  ctx.stroke();

  const mapa = new THREE.CanvasTexture(cCor);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = THREE.RepeatWrapping;
  mapa.wrapT = THREE.RepeatWrapping;
  mapa.repeat.set(9, 9);
  mapa.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(9, 9);
  bump.anisotropy = anisotropy;

  return { mapa, bump };
}

export function criarTexturasRelva(anisotropy = 4, simplificado = false): ConjuntoTexturasPBR {
  const tam = simplificado ? 128 : 256;
  const cCor = document.createElement('canvas');
  cCor.width = tam;
  cCor.height = tam;
  const ctx = cCor.getContext('2d')!;

  ctx.fillStyle = '#2d4a34';
  ctx.fillRect(0, 0, tam, tam);

  const n = simplificado ? 900 : 3200;
  for (let i = 0; i < n; i++) {
    const x = ruidoDet(i * 2.1, 1.9) * tam;
    const y = ruidoDet(i * 6.4, 5.2) * tam;
    const r = ruidoDet(i, 7.7);
    const g = Math.round(58 + r * 42);
    const rr = Math.round(35 + r * 26);
    const b = Math.round(32 + r * 22);
    ctx.fillStyle = `rgb(${rr},${g},${b})`;
    ctx.fillRect(x, y, 2, 3);
  }

  const mapa = new THREE.CanvasTexture(cCor);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = THREE.RepeatWrapping;
  mapa.wrapT = THREE.RepeatWrapping;
  mapa.repeat.set(22, 22);
  mapa.anisotropy = anisotropy;

  return { mapa };
}

export function criarTexturasGranito(anisotropy = 4): ConjuntoTexturasPBR {
  const tam = 256;
  const cCor = document.createElement('canvas');
  cCor.width = tam;
  cCor.height = tam;
  const ctx = cCor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = tam;
  cBump.height = tam;
  const btx = cBump.getContext('2d')!;

  ctx.fillStyle = '#8b8d8e';
  ctx.fillRect(0, 0, tam, tam);
  btx.fillStyle = '#999999';
  btx.fillRect(0, 0, tam, tam);

  // Silhares de granito da Beira Alta
  const linhas = 4;
  const alt = tam / linhas;
  for (let row = 0; row < linhas; row++) {
    const cols = 2;
    const larg = tam / cols;
    const desvio = (row % 2) * (larg * 0.5);
    for (let col = -1; col <= cols; col++) {
      const x = col * larg + desvio;
      const y = row * alt;
      const v = Math.round(126 + ruidoDet(col + row * 5, row) * 24);
      ctx.fillStyle = `rgb(${v + 4}, ${v + 2}, ${v - 2})`;
      ctx.fillRect(x + 2, y + 2, larg - 4, alt - 4);
      btx.fillStyle = 'rgb(210,210,210)';
      btx.fillRect(x + 2, y + 2, larg - 4, alt - 4);
    }
  }

  for (let i = 0; i < 1800; i++) {
    const x = ruidoDet(i, 2.7) * tam;
    const y = ruidoDet(i, 6.1) * tam;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(30,32,35,0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const mapa = new THREE.CanvasTexture(cCor);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = THREE.RepeatWrapping;
  mapa.wrapT = THREE.RepeatWrapping;
  mapa.repeat.set(2, 2);
  mapa.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);
  bump.anisotropy = anisotropy;

  return { mapa, bump };
}

export function criarTexturaTelhadoTerracota(anisotropy = 4): ConjuntoTexturasPBR {
  const tam = 256;
  const cCor = document.createElement('canvas');
  cCor.width = tam;
  cCor.height = tam;
  const ctx = cCor.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = tam;
  cBump.height = tam;
  const btx = cBump.getContext('2d')!;

  ctx.fillStyle = '#8b412a';
  ctx.fillRect(0, 0, tam, tam);

  // Telhas de canudo portuguesas
  const cols = 12;
  const rows = 8;
  const cw = tam / cols;
  const rh = tam / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const n = ruidoDet(c * 2.3, r * 4.7);
      const red = Math.round(138 + n * 38);
      const green = Math.round(62 + n * 24);
      const blue = Math.round(42 + n * 16);
      const x = c * cw;
      const y = r * rh;

      const grad = ctx.createLinearGradient(x, y, x + cw, y);
      grad.addColorStop(0, `rgb(${red - 30},${green - 18},${blue - 12})`);
      grad.addColorStop(0.45, `rgb(${red},${green},${blue})`);
      grad.addColorStop(1, `rgb(${red - 35},${green - 20},${blue - 14})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, cw, rh - 1);

      const gBump = btx.createLinearGradient(x, y, x + cw, y);
      gBump.addColorStop(0, '#444444');
      gBump.addColorStop(0.5, '#eeeeee');
      gBump.addColorStop(1, '#383838');
      btx.fillStyle = gBump;
      btx.fillRect(x, y, cw, rh - 1);
    }
  }

  const mapa = new THREE.CanvasTexture(cCor);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = THREE.RepeatWrapping;
  mapa.wrapT = THREE.RepeatWrapping;
  mapa.repeat.set(4, 3);
  mapa.anisotropy = anisotropy;

  const bump = new THREE.CanvasTexture(cBump);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 3);
  bump.anisotropy = anisotropy;

  return { mapa, bump };
}

export function criarTexturaFachadaHistorica(
  corReboco: string,
  colunas: number,
  andares: number,
  anisotropy = 4
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = corReboco;
  ctx.fillRect(0, 0, w, h);

  // Textura subtil de reboco
  for (let i = 0; i < 1600; i++) {
    const px = ruidoDet(i, 9.1) * w;
    const py = ruidoDet(i, 3.7) * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(40,35,30,0.05)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Soco de granito na base e cornijas horizontais
  ctx.fillStyle = '#73767a';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.fillStyle = '#8b8e92';
  ctx.fillRect(0, 0, w, 10);
  ctx.fillRect(0, h * 0.36, w, 5);
  ctx.fillRect(0, h * 0.71, w, 6);

  const cellW = w / colunas;
  const rowTopY = [h * 0.11, h * 0.44];

  for (let a = 0; a < Math.min(2, andares); a++) {
    const wy = rowTopY[a];
    const wh = h * 0.21;
    const ww = Math.min(34, cellW * 0.44);
    for (let c = 0; c < colunas; c++) {
      const wx = (c + 0.5) * cellW - ww / 2;

      // Moldura de cantaria granítica
      ctx.fillStyle = '#6f7378';
      ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

      // Vidro escuro refletor com gradiente
      const gVidro = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      gVidro.addColorStop(0, '#1e3545');
      gVidro.addColorStop(0.55, '#2b4a5e');
      gVidro.addColorStop(1, '#12222c');
      ctx.fillStyle = gVidro;
      ctx.fillRect(wx, wy, ww, wh);

      // Caixilharia branca
      ctx.strokeStyle = '#e5e2dc';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx + 1, wy + 1, ww - 2, wh - 2);
      ctx.beginPath();
      ctx.moveTo(wx + ww / 2, wy);
      ctx.lineTo(wx + ww / 2, wy + wh);
      ctx.moveTo(wx, wy + wh * 0.5);
      ctx.lineTo(wx + ww, wy + wh * 0.5);
      ctx.stroke();

      // Portadas verdes/castanhas discretas
      ctx.fillStyle = '#2d4b3e';
      ctx.fillRect(wx - 9, wy, 5, wh);
      ctx.fillRect(wx + ww + 4, wy, 5, wh);
    }
  }

  // Arcadas no rés-do-chão
  for (let c = 0; c < colunas; c++) {
    const aw = Math.min(38, cellW * 0.5);
    const ax = (c + 0.5) * cellW - aw / 2;
    const ay = h * 0.78;
    const ah = h * 0.22;

    ctx.fillStyle = '#5c6066';
    ctx.beginPath();
    ctx.roundRect(ax - 3, ay - 3, aw + 6, ah + 3, [14, 14, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#20262b';
    ctx.beginPath();
    ctx.roundRect(ax, ay, aw, ah, [12, 12, 0, 0]);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// ============================================================================
// CÉU ATMOSFÉRICO PROCEDURAL + ESTRELAS + HORIZONTE DE VISEU
// ============================================================================

export function criarControladorAtmosfera(simplificado = false): ControladorAtmosfera {
  const grupo = new THREE.Group();
  grupo.name = 'AtmosferaCenario';

  const skyUniforms = {
    uTopColor: { value: new THREE.Color('#0c2236') },
    uHorizonColor: { value: new THREE.Color('#275068') },
    uGroundColor: { value: new THREE.Color('#13222b') },
    uSunDir: { value: new THREE.Vector3(0.45, 0.65, 0.55).normalize() },
    uSunColor: { value: new THREE.Color('#fff1d0') },
    uSunGlow: { value: 0.75 },
    uCloudIntensity: { value: 0.28 },
    uTime: { value: 0 },
  };

  const skyGeo = new THREE.SphereGeometry(118, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlow;
      uniform float uCloudIntensity;
      uniform float uTime;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -1.0, 1.0);

        vec3 col = mix(uHorizonColor, uTopColor, pow(max(0.0, h), 0.55));
        if (h < 0.0) {
          col = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.25, h));
        }

        // Halo solar / luar
        float sunAmt = max(0.0, dot(dir, normalize(uSunDir)));
        col += uSunColor * pow(sunAmt, 12.0) * 0.35 * uSunGlow;
        col += uSunColor * smoothstep(0.996, 0.9992, sunAmt) * 1.15 * uSunGlow;

        // Nuvens suaves atmosféricas acima do horizonte
        if (h > 0.04 && uCloudIntensity > 0.01) {
          vec2 uvCloud = dir.xz / (h + 0.18) * 1.4 + vec2(uTime * 0.008, uTime * 0.003);
          float c = smoothstep(0.48, 0.78, fbm(uvCloud));
          float fade = smoothstep(0.04, 0.28, h) * (1.0 - smoothstep(0.65, 0.98, h));
          col = mix(col, mix(uHorizonColor, vec3(1.0), 0.72), c * fade * uCloudIntensity);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  grupo.add(skyMesh);

  // Campo de estrelas noturno
  const numEstrelas = simplificado ? 160 : 420;
  const starPos = new Float32Array(numEstrelas * 3);
  for (let i = 0; i < numEstrelas; i++) {
    const theta = ruidoDet(i, 1.1) * Math.PI * 2;
    const phi = Math.acos(0.12 + ruidoDet(i, 2.9) * 0.86);
    const r = 104;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xeaf6ff,
    size: 0.75,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });
  const estrelas = new THREE.Points(starGeo, starMat);
  grupo.add(estrelas);

  // Anel de colinas e montanhas distantes (Serra do Caramulo / Dão-Lafões)
  const radSegs = 72;
  const ringSegs = 6;
  const verts: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const corBase = new THREE.Color('#1d3528');
  const corPico = new THREE.Color('#284654');
  const corTmp = new THREE.Color();

  for (let rIdx = 0; rIdx <= ringSegs; rIdx++) {
    const tR = rIdx / ringSegs;
    const raio = 22 + tR * 74;
    for (let aIdx = 0; aIdx <= radSegs; aIdx++) {
      const ang = (aIdx / radSegs) * Math.PI * 2;
      const x = Math.cos(ang) * raio;
      const z = Math.sin(ang) * raio;
      const onda1 = Math.sin(ang * 3 + 0.6) * 0.5 + 0.5;
      const onda2 = Math.cos(ang * 7 - 1.1) * 0.5 + 0.5;
      const onda3 = Math.sin(ang * 13 + tR * 4.0) * 0.5 + 0.5;
      const elev =
        tR === 0
          ? -0.05
          : Math.pow(tR, 1.35) * (2.6 + onda1 * 5.2 + onda2 * 2.8 + onda3 * 1.4) - 0.15;
      verts.push(x, elev, z);

      corTmp.copy(corBase).lerp(corPico, Math.min(1, tR * 0.85));
      colors.push(corTmp.r, corTmp.g, corTmp.b);
    }
  }

  const stride = radSegs + 1;
  for (let r = 0; r < ringSegs; r++) {
    for (let a = 0; a < radSegs; a++) {
      const i0 = r * stride + a;
      const i1 = i0 + 1;
      const i2 = i0 + stride;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }

  const serraGeo = new THREE.BufferGeometry();
  serraGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  serraGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  serraGeo.setIndex(indices);
  serraGeo.computeVertexNormals();

  const matSerra = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.02,
    flatShading: false,
  });
  const serra = new THREE.Mesh(serraGeo, matSerra);
  serra.receiveShadow = false;
  grupo.add(serra);

  // Pinheiros e ciprestes instanciados na periferia distante (r >= 20m, fora de voo)
  const totalArvoresHorizonte = simplificado ? 44 : 110;
  const copaInst = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.95, 3.6, 7),
    new THREE.MeshStandardMaterial({ color: 0x264b36, roughness: 0.88 }),
    totalArvoresHorizonte
  );
  const troncoInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.14, 0.22, 1.4, 6),
    new THREE.MeshStandardMaterial({ color: 0x4d3625, roughness: 0.92 }),
    totalArvoresHorizonte
  );

  const dummy = new THREE.Object3D();
  const corFolha = new THREE.Color();
  for (let i = 0; i < totalArvoresHorizonte; i++) {
    const ang = (i / totalArvoresHorizonte) * Math.PI * 2 + (ruidoDet(i, 3.3) - 0.5) * 0.14;
    const raio = 20.5 + ruidoDet(i, 8.1) * 19;
    const esc = 0.85 + ruidoDet(i, 5.4) * 0.85;
    const px = Math.cos(ang) * raio;
    const pz = Math.sin(ang) * raio;

    dummy.position.set(px, 0.7 * esc, pz);
    dummy.scale.set(esc, esc, esc);
    dummy.rotation.y = ang;
    dummy.updateMatrix();
    troncoInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, 2.75 * esc, pz);
    dummy.scale.set(esc, esc * (0.95 + ruidoDet(i, 9.8) * 0.35), esc);
    dummy.updateMatrix();
    copaInst.setMatrixAt(i, dummy.matrix);

    corFolha.setHSL(0.39 + (ruidoDet(i, 12.1) - 0.5) * 0.05, 0.34, 0.21 + ruidoDet(i, 4.4) * 0.08);
    copaInst.setColorAt(i, corFolha);
  }
  troncoInst.instanceMatrix.needsUpdate = true;
  copaInst.instanceMatrix.needsUpdate = true;
  if (copaInst.instanceColor) copaInst.instanceColor.needsUpdate = true;
  troncoInst.computeBoundingSphere();
  copaInst.computeBoundingSphere();
  grupo.add(troncoInst, copaInst);

  let visivelAnterior = true;

  const definirModo = (modo: ModoAtmosfera, _simpl: boolean) => {
    if (modo === 'rossio') {
      skyUniforms.uTopColor.value.set('#2c78b8');
      skyUniforms.uHorizonColor.value.set('#b8daea');
      skyUniforms.uGroundColor.value.set('#647984');
      skyUniforms.uSunColor.value.set('#fff3d4');
      skyUniforms.uSunDir.value.set(0.45, 0.62, 0.42).normalize();
      skyUniforms.uSunGlow.value = 0.95;
      skyUniforms.uCloudIntensity.value = 0.38;
      starMat.opacity = 0;
      matSerra.color.set('#b4c7ba');
    } else if (modo === 'espetaculo' || modo === 'noite') {
      skyUniforms.uTopColor.value.set('#040914');
      skyUniforms.uHorizonColor.value.set('#0e2136');
      skyUniforms.uGroundColor.value.set('#04080f');
      skyUniforms.uSunColor.value.set('#c4dcff');
      skyUniforms.uSunDir.value.set(-0.5, 0.45, -0.5).normalize();
      skyUniforms.uSunGlow.value = 0.35;
      skyUniforms.uCloudIntensity.value = 0.08;
      starMat.opacity = modo === 'espetaculo' ? 0.92 : 0.78;
      matSerra.color.set('#1c2a36');
    } else if (modo === 'nevoeiro') {
      skyUniforms.uTopColor.value.set('#374954');
      skyUniforms.uHorizonColor.value.set('#4c606b');
      skyUniforms.uGroundColor.value.set('#26333a');
      skyUniforms.uSunColor.value.set('#d5e2e8');
      skyUniforms.uSunGlow.value = 0.25;
      skyUniforms.uCloudIntensity.value = 0.5;
      starMat.opacity = 0;
      matSerra.color.set('#516670');
    } else {
      // 'treino': entardecer aeronáutico dourado-turquesa sobre Viseu
      skyUniforms.uTopColor.value.set('#143c5e');
      skyUniforms.uHorizonColor.value.set('#7aa9be');
      skyUniforms.uGroundColor.value.set('#1b2e34');
      skyUniforms.uSunColor.value.set('#ffd9a0');
      skyUniforms.uSunDir.value.set(0.55, 0.38, -0.55).normalize();
      skyUniforms.uSunGlow.value = 0.9;
      skyUniforms.uCloudIntensity.value = 0.3;
      starMat.opacity = 0.12;
      matSerra.color.set('#7a9486');
    }
  };

  const definirVisibilidadeTermica = (ativo: boolean) => {
    if (ativo) {
      visivelAnterior = grupo.visible;
      grupo.visible = false;
    } else {
      grupo.visible = visivelAnterior;
    }
  };

  const atualizar = (dt: number, agoraMs: number) => {
    skyUniforms.uTime.value += dt;
    if (starMat.opacity > 0.05) {
      estrelas.rotation.y = agoraMs * 0.000012;
    }
  };

  const destruir = () => {
    grupo.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material.dispose();
      }
    });
  };

  return { grupo, definirModo, definirVisibilidadeTermica, atualizar, destruir };
}

// ============================================================================
// CENÁRIO DE TREINO AERONÁUTICO + PALCO DO ESPETÁCULO NOTURNO
// ============================================================================

export function construirCenarioTreinoDetalhado(
  anisotropy = 4,
  simplificado = false
): CenarioTreinoDetalhado {
  const grupo = new THREE.Group();
  grupo.name = 'CenarioTreinoDetalhado';

  const texRelva = criarTexturasRelva(anisotropy, simplificado);
  const texAsfalto = criarTexturasAsfaltoPista(anisotropy, simplificado);

  // Relvado circundante natural
  const relva = new THREE.Mesh(
    new THREE.RingGeometry(17.5, 48, 48),
    new THREE.MeshStandardMaterial({
      map: texRelva.mapa,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  relva.rotation.x = -Math.PI / 2;
  relva.position.y = -0.008;
  relva.receiveShadow = !simplificado;
  grupo.add(relva);

  // Plataforma principal do campo de voo (36m x 36m)
  const chao = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({
      map: texAsfalto.mapa,
      bumpMap: simplificado ? undefined : texAsfalto.bump,
      bumpScale: 0.015,
      roughness: 0.86,
      metalness: 0.08,
    })
  );
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -0.002;
  chao.receiveShadow = !simplificado;
  grupo.add(chao);

  // Lancil perimetral em betão claro a emoldurar a zona de voo (-18 a +18)
  const matLancil = new THREE.MeshStandardMaterial({ color: 0x5c6870, roughness: 0.8 });
  const bordas: Array<[number, number, number, number]> = [
    [0, -18, 36.4, 0.35],
    [0, 18, 36.4, 0.35],
    [-18, 0, 0.35, 36.4],
    [18, 0, 0.35, 36.4],
  ];
  bordas.forEach(([bx, bz, bw, bd]) => {
    const lancil = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.14, bd), matLancil);
    lancil.position.set(bx, 0.05, bz);
    lancil.receiveShadow = !simplificado;
    grupo.add(lancil);
  });

  // Grelha métrica subtil
  const grelha = new THREE.GridHelper(32, 32, 0x008c99, 0x223642);
  grelha.position.y = 0.001;
  const gMats = Array.isArray(grelha.material) ? grelha.material : [grelha.material];
  gMats.forEach((m) => {
    m.transparent = true;
    m.opacity = 0.38;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -1;
    m.polygonOffsetUnits = -1;
  });
  grupo.add(grelha);

  // Heliporto Viriato detalhado na origem (0, 0, 0) - pés do drone pousam em y=0
  const heliporto = new THREE.Group();
  const basePad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 1.06, 0.014, 36),
    new THREE.MeshStandardMaterial({ color: 0x202e36, roughness: 0.55, metalness: 0.35 })
  );
  basePad.position.y = -0.005;
  basePad.receiveShadow = true;

  const aroExterno = new THREE.Mesh(
    new THREE.RingGeometry(0.74, 0.86, 36),
    new THREE.MeshStandardMaterial({
      color: 0xfeca1d,
      emissive: 0xf57b20,
      emissiveIntensity: 0.25,
      roughness: 0.35,
      side: THREE.DoubleSide,
    })
  );
  aroExterno.rotation.x = -Math.PI / 2;
  aroExterno.position.y = 0.003;

  const aroInterno = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.55, 32),
    new THREE.MeshBasicMaterial({ color: 0x00a3ad, side: THREE.DoubleSide })
  );
  aroInterno.rotation.x = -Math.PI / 2;
  aroInterno.position.y = 0.0035;

  // Letra "H" em decalque plano sobre o centro
  const matH = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  const hEsq = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.44), matH);
  hEsq.rotation.x = -Math.PI / 2;
  hEsq.position.set(-0.14, 0.004, 0);
  const hDir = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.44), matH);
  hDir.rotation.x = -Math.PI / 2;
  hDir.position.set(0.14, 0.004, 0);
  const hMeio = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), matH);
  hMeio.rotation.x = -Math.PI / 2;
  hMeio.position.set(0, 0.004, 0);

  // 8 luzes LED perimetrais no heliporto
  const luzesPadMat = new THREE.MeshStandardMaterial({
    color: 0x79c4a3,
    emissive: 0x00a3ad,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.018, 10), luzesPadMat);
    led.position.set(Math.cos(a) * 0.9, 0.006, Math.sin(a) * 0.9);
    heliporto.add(led);
  }

  // Seta frontal (+Y simulador = -Z Three.js)
  const seta = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.42, 12),
    new THREE.MeshStandardMaterial({
      color: 0x00a3ad,
      emissive: 0x00a3ad,
      emissiveIntensity: 0.45,
    })
  );
  seta.rotation.x = -Math.PI / 2;
  seta.position.set(0, 0.018, -1.25);

  heliporto.add(basePad, aroExterno, aroInterno, hEsq, hDir, hMeio, seta);
  grupo.add(heliporto);

  // Balizas de segurança nos 4 cantos (-14, ±14) com faixas refletoras e farol pulsante
  const faroisCantos: THREE.MeshStandardMaterial[] = [];
  const matPosteBase = new THREE.MeshStandardMaterial({ color: 0x2e3b43, metalness: 0.6, roughness: 0.4 });
  const matFaixa = new THREE.MeshStandardMaterial({
    color: 0xfeca1d,
    emissive: 0xf57b20,
    emissiveIntensity: 0.35,
  });

  [
    [-14, -14],
    [14, -14],
    [-14, 14],
    [14, 14],
  ].forEach(([px, py]) => {
    const baliza = new THREE.Group();
    baliza.position.copy(simParaThree(px, py, 0));

    const plinto = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.24, 12), matLancil);
    plinto.position.y = 0.12;
    const mastro = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 3.1, 12), matPosteBase);
    mastro.position.y = 1.65;
    mastro.castShadow = !simplificado;
    const anel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 12), matFaixa);
    anel.position.y = 2.65;

    const matFarol = new THREE.MeshStandardMaterial({
      color: 0xf57b20,
      emissive: 0xff6b1a,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });
    faroisCantos.push(matFarol);
    const farol = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), matFarol);
    farol.position.y = 3.28;

    baliza.add(plinto, mastro, anel, farol);
    grupo.add(baliza);
  });

  // Estação de Controlo Viriato (fora da zona de voo em x=16.5, y=-13.5)
  const estacao = new THREE.Group();
  estacao.position.copy(simParaThree(16.6, -13.5, 0));
  estacao.rotation.y = -Math.PI / 5;

  const cabine = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.2, 2.4),
    new THREE.MeshStandardMaterial({ color: 0xdbe3e8, roughness: 0.65, metalness: 0.12 })
  );
  cabine.position.y = 1.1;
  cabine.castShadow = !simplificado;

  const janelaObs = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.85, 0.08),
    new THREE.MeshPhysicalMaterial({
      color: 0x0c2430,
      roughness: 0.1,
      metalness: 0.1,
      clearcoat: 1,
    })
  );
  janelaObs.position.set(0, 1.45, -1.21);

  const teto = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.18, 2.7),
    new THREE.MeshStandardMaterial({ color: 0x007680, roughness: 0.45, metalness: 0.4 })
  );
  teto.position.y = 2.28;

  const antenaMastro = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.4, 8), matPosteBase);
  antenaMastro.position.set(1.1, 3.0, 0.3);

  const radarGrupo = new THREE.Group();
  radarGrupo.position.set(1.1, 3.7, 0.3);
  const pratoRadar = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, side: THREE.DoubleSide })
  );
  pratoRadar.rotation.x = Math.PI * 0.65;
  radarGrupo.add(pratoRadar);

  estacao.add(cabine, janelaObs, teto, antenaMastro, radarGrupo);
  grupo.add(estacao);

  // Manga de vento animada em (-15.5, 14.5)
  const mastroVento = new THREE.Group();
  mastroVento.position.copy(simParaThree(-15.5, 14.5, 0));
  const posteVento = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 4.2, 8), matPosteBase);
  posteVento.position.y = 2.1;
  const mangaPivot = new THREE.Group();
  mangaPivot.position.y = 4.1;
  for (let s = 0; s < 4; s++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15 - s * 0.025, 0.175 - s * 0.025, 0.28, 12, 1, true),
      new THREE.MeshStandardMaterial({
        color: s % 2 === 0 ? 0xf57b20 : 0xf8fafc,
        side: THREE.DoubleSide,
        roughness: 0.7,
      })
    );
    seg.rotation.z = -Math.PI / 2;
    seg.position.set(0.2 + s * 0.27, -s * 0.02, 0);
    mangaPivot.add(seg);
  }
  mastroVento.add(posteVento, mangaPivot);
  grupo.add(mastroVento);

  // Palco luminoso para o Espetáculo Noturno de Drones (visível apenas quando cenario==='espetaculo')
  const grupoEspetaculo = new THREE.Group();
  grupoEspetaculo.name = 'PalcoEspetaculo';
  grupoEspetaculo.visible = false;

  const anelPalco = new THREE.Mesh(
    new THREE.RingGeometry(6.8, 7.1, 48),
    new THREE.MeshStandardMaterial({
      color: 0x00a3ad,
      emissive: 0x00a3ad,
      emissiveIntensity: 1.6,
      side: THREE.DoubleSide,
    })
  );
  anelPalco.rotation.x = -Math.PI / 2;
  anelPalco.position.copy(simParaThree(0, 5, 0.015));
  grupoEspetaculo.add(anelPalco);

  const feixesPalco: THREE.Group[] = [];
  const matFeixe = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  [
    [-11.5, -6],
    [11.5, -6],
    [-11.5, 13],
    [11.5, 13],
  ].forEach(([tx, ty], i) => {
    const torre = new THREE.Group();
    torre.position.copy(simParaThree(tx, ty, 0));
    const pilar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 5.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x26323a, metalness: 0.75, roughness: 0.35 })
    );
    pilar.position.y = 2.6;
    const topoHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x00a3ad : 0xfeca1d,
        emissive: i % 2 === 0 ? 0x00a3ad : 0xfeca1d,
        emissiveIntensity: 2.2,
      })
    );
    topoHead.position.y = 5.3;

    const pivoFeixe = new THREE.Group();
    pivoFeixe.position.y = 5.25;
    const feixe = new THREE.Mesh(new THREE.ConeGeometry(2.2, 12, 16, 1, true), matFeixe);
    feixe.position.y = 6;
    feixe.rotation.x = Math.PI;
    pivoFeixe.add(feixe);
    pivoFeixe.lookAt(simParaThree(0, 5, 6));
    feixesPalco.push(pivoFeixe);

    torre.add(pilar, topoHead, pivoFeixe);
    grupoEspetaculo.add(torre);
  });

  grupo.add(grupoEspetaculo);

  const atualizar = (dt: number, agoraMs: number, emEspetaculo: boolean) => {
    grupoEspetaculo.visible = emEspetaculo;
    radarGrupo.rotation.y += dt * 0.9;
    mangaPivot.rotation.y = Math.sin(agoraMs * 0.0018) * 0.18 + 0.35;
    mangaPivot.rotation.z = Math.sin(agoraMs * 0.0042) * 0.05;

    const pulso = 0.8 + Math.max(0, Math.sin(agoraMs * 0.0045)) * 1.4;
    for (let i = 0; i < faroisCantos.length; i++) {
      faroisCantos[i].emissiveIntensity = pulso;
    }

    if (emEspetaculo) {
      for (let i = 0; i < feixesPalco.length; i++) {
        feixesPalco[i].rotation.z = Math.sin(agoraMs * 0.0012 + i * 1.6) * 0.25;
      }
    }
  };

  return { grupo, grupoEspetaculo, atualizar };
}

// ============================================================================
// MODELOS MULTI-PARTE DETALHADOS PARA MISSÕES DE VISÃO, ARCOS E ESTRELAS
// ============================================================================

export function criarPropVisaoDetalhado(
  tipo: string,
  corHex: number,
  temperatura: number,
  simplificado = false
): {
  grupo: THREE.Group;
  chama?: THREE.Mesh;
  brasasParticulas?: THREE.Points;
  luzFogo?: THREE.PointLight;
} {
  const grupo = new THREE.Group();
  const matPrincipal = new THREE.MeshStandardMaterial({
    color: corHex,
    roughness: 0.42,
    metalness: 0.22,
  });
  const matEscuro = new THREE.MeshStandardMaterial({
    color: 0x1b252c,
    roughness: 0.6,
    metalness: 0.28,
  });
  const matMetal = new THREE.MeshStandardMaterial({
    color: 0xc8d2da,
    roughness: 0.22,
    metalness: 0.86,
  });

  let chama: THREE.Mesh | undefined;
  let brasasParticulas: THREE.Points | undefined;
  let luzFogo: THREE.PointLight | undefined;

  if (tipo === 'pessoa') {
    const matBotas = new THREE.MeshStandardMaterial({ color: 0x181c20, roughness: 0.75 });
    const matCalcas = new THREE.MeshStandardMaterial({ color: 0x1f3447, roughness: 0.8 });
    const matColete = new THREE.MeshStandardMaterial({
      color: corHex,
      emissive: corHex,
      emissiveIntensity: 0.14,
      roughness: 0.55,
    });
    const matRefletor = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xdbeafe,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.4,
    });
    const matPele = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.6 });
    const matCapacete = new THREE.MeshStandardMaterial({
      color: 0xfeca1d,
      roughness: 0.25,
      metalness: 0.15,
    });

    // Botas e pernas articuladas
    [-0.085, 0.085].forEach((px) => {
      const bota = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.2), matBotas);
      bota.position.set(px, 0.05, -0.02);
      const perna = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.058, 0.65, 10), matCalcas);
      perna.position.set(px, 0.42, 0);
      perna.castShadow = !simplificado;
      grupo.add(bota, perna);
    });

    // Tronco com colete refletor de alta visibilidade
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.58, 12), matColete);
    tronco.position.y = 1.02;
    tronco.castShadow = !simplificado;
    const faixaRefl = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.175, 0.1, 12), matRefletor);
    faixaRefl.position.y = 0.96;

    // Braços
    [-0.22, 0.22].forEach((bx) => {
      const braco = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.4, 6, 8), matColete);
      braco.position.set(bx, 1.0, 0);
      braco.rotation.z = bx < 0 ? 0.12 : -0.12;
      braco.castShadow = !simplificado;
      grupo.add(braco);
    });

    // Cabeça + Capacete de proteção
    const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), matPele);
    cabeca.position.y = 1.44;
    cabeca.castShadow = !simplificado;
    const capacete = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      matCapacete
    );
    capacete.position.y = 1.46;
    const pala = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.1), matCapacete);
    pala.position.set(0, 1.47, -0.13);

    grupo.add(tronco, faixaRefl, cabeca, capacete, pala);
  } else if (tipo === 'incendio' || tipo === 'foco_calor') {
    // Troncos carbonizados cruzados
    const matTroncoQueimado = new THREE.MeshStandardMaterial({
      color: 0x241612,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.9,
    });
    for (let i = 0; i < 4; i++) {
      const lenha = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 8), matTroncoQueimado);
      lenha.rotation.z = Math.PI / 2 - 0.18;
      lenha.rotation.y = (i / 4) * Math.PI;
      lenha.position.y = 0.11;
      grupo.add(lenha);
    }

    const baseBrasa = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.72, 0.14, 16),
      new THREE.MeshStandardMaterial({
        color: 0x32120b,
        emissive: 0xdc2626,
        emissiveIntensity: 0.9,
        roughness: 0.85,
      })
    );
    baseBrasa.position.y = 0.07;

    chama = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 1.15, 12),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xff4d12,
        emissiveIntensity: 1.8,
        transparent: true,
        opacity: 0.88,
        roughness: 0.2,
      })
    );
    chama.position.y = 0.65;

    const nucleo = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.72, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfeca1d,
        emissive: 0xfef08a,
        emissiveIntensity: 2.2,
      })
    );
    nucleo.position.y = 0.46;

    // Fagulhas ascendentes
    const numFagulhas = simplificado ? 10 : 24;
    const pArr = new Float32Array(numFagulhas * 3);
    for (let i = 0; i < numFagulhas; i++) {
      const a = ruidoDet(i, 4.1) * Math.PI * 2;
      const r = ruidoDet(i, 8.2) * 0.42;
      pArr[i * 3] = Math.cos(a) * r;
      pArr[i * 3 + 1] = 0.25 + ruidoDet(i, 2.7) * 1.4;
      pArr[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    brasasParticulas = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0xfbbf24,
        size: 0.08,
        transparent: true,
        opacity: 0.9,
      })
    );

    if (!simplificado) {
      luzFogo = new THREE.PointLight(0xff6b2b, 2.4, 8, 2);
      luzFogo.position.y = 0.8;
      grupo.add(luzFogo);
    }

    grupo.add(baseBrasa, chama, nucleo, brasasParticulas);
  } else if (tipo === 'veiculo') {
    const matPintura = new THREE.MeshPhysicalMaterial({
      color: corHex,
      roughness: 0.28,
      metalness: 0.55,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const matVidro = new THREE.MeshPhysicalMaterial({
      color: 0x0e1d29,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1,
    });
    const matPneu = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.85 });

    // Chassis inferior e carroçaria
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 2.1), matEscuro);
    chassis.position.y = 0.22;
    const carrocaria = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.42, 2.02), matPintura);
    carrocaria.position.y = 0.46;
    carrocaria.castShadow = !simplificado;

    // Cabina e vidros
    const cabine = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.38, 1.08), matPintura);
    cabine.position.set(0, 0.82, 0.06);
    cabine.castShadow = !simplificado;
    const vidroFrente = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.3, 1.11), matVidro);
    vidroFrente.position.set(0, 0.83, 0.06);

    // Grelha e faróis frontais (-Z é frente visual)
    const grelhaFront = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.06), matEscuro);
    grelhaFront.position.set(0, 0.44, -1.01);
    const matFarol = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe4a0,
      emissiveIntensity: 1.5,
    });
    const matLanterna = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 1.1,
    });
    [-0.4, 0.4].forEach((lx) => {
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.05), matFarol);
      f.position.set(lx, 0.48, -1.01);
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.05), matLanterna);
      l.position.set(lx, 0.48, 1.01);
      grupo.add(f, l);
    });

    // Barra luminosa de emergência no tejadilho
    const barra = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.07, 0.16),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.1,
      })
    );
    barra.position.set(0, 1.04, -0.1);

    // 4 rodas com jantes metálicas
    [
      [-0.58, -0.64],
      [0.58, -0.64],
      [-0.58, 0.64],
      [0.58, 0.64],
    ].forEach(([rx, rz]) => {
      const pneu = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.15, 16), matPneu);
      pneu.rotation.z = Math.PI / 2;
      pneu.position.set(rx, 0.22, rz);
      pneu.castShadow = !simplificado;
      const jante = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 12), matMetal);
      jante.rotation.z = Math.PI / 2;
      jante.position.set(rx, 0.22, rz);
      grupo.add(pneu, jante);
    });

    grupo.add(chassis, carrocaria, cabine, vidroFrente, grelhaFront, barra);
  } else if (tipo === 'animal') {
    const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.46, 8, 12), matPrincipal);
    corpo.rotation.x = Math.PI / 2;
    corpo.position.y = 0.43;
    corpo.castShadow = !simplificado;
    const pescoco = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.28, 10), matPrincipal);
    pescoco.position.set(0, 0.58, -0.26);
    pescoco.rotation.x = -0.35;
    const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), matPrincipal);
    cabeca.position.set(0, 0.72, -0.36);
    const focinho = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), matEscuro);
    focinho.rotation.x = -Math.PI / 2;
    focinho.position.set(0, 0.69, -0.47);
    [-0.06, 0.06].forEach((ox) => {
      const orelha = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.11, 6), matPrincipal);
      orelha.position.set(ox, 0.83, -0.34);
      grupo.add(orelha);
    });
    [
      [-0.1, -0.18],
      [0.1, -0.18],
      [-0.1, 0.18],
      [0.1, 0.18],
    ].forEach(([px, pz]) => {
      const pata = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.028, 0.38, 8), matEscuro);
      pata.position.set(px, 0.19, pz);
      grupo.add(pata);
    });
    grupo.add(corpo, pescoco, cabeca, focinho);
  } else if (tipo === 'obstaculo') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.2, 12), matEscuro);
    base.position.y = 0.1;
    const torre = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 2.35, 16), matPrincipal);
    torre.position.y = 1.28;
    torre.castShadow = !simplificado;
    const faixa1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.37, 0.34, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    faixa1.position.y = 1.0;
    const faixa2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.33, 0.3, 16),
      new THREE.MeshStandardMaterial({
        color: 0xfeca1d,
        emissive: 0xf57b20,
        emissiveIntensity: 0.65,
      })
    );
    faixa2.position.y = 1.95;
    const balizaTopo = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 })
    );
    balizaTopo.position.y = 2.55;
    grupo.add(base, torre, faixa1, faixa2, balizaTopo);
  } else if (tipo === 'falso_alarme') {
    // Painel metálico frio inclinado sobre suporte + cone sinalizador
    const suporte = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.9), matEscuro);
    suporte.position.y = 0.04;
    const chapa = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.05, 0.72),
      new THREE.MeshStandardMaterial({
        color: 0xdbe4ee,
        roughness: 0.12,
        metalness: 0.94,
      })
    );
    chapa.position.set(0, 0.22, 0);
    chapa.rotation.set(0.24, 0.35, 0);

    const coneBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.04, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    coneBase.position.set(0.42, 0.02, 0.24);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.52, 12),
      new THREE.MeshStandardMaterial({ color: 0xf57b20, roughness: 0.45 })
    );
    cone.position.set(0.42, 0.28, 0.24);
    grupo.add(suporte, chapa, coneBase, cone);
  } else {
    // Marcador holográfico de inspeção patrimonial
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.74, 0.14, 24), matEscuro);
    base.position.y = 0.07;
    const anel = new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.045, 10, 28),
      new THREE.MeshStandardMaterial({
        color: corHex,
        emissive: corHex,
        emissiveIntensity: 1.2,
      })
    );
    anel.rotation.x = Math.PI / 2;
    anel.position.y = 0.16;
    const disco = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.08, 24),
      new THREE.MeshStandardMaterial({
        color: corHex,
        emissive: corHex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    disco.position.y = 0.12;
    grupo.add(base, anel, disco);
  }

  grupo.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.userData.temperaturaC = temperatura;
    }
  });

  return { grupo, chama, brasasParticulas, luzFogo };
}

export function criarArcoCorridaDetalhado(alturaZ: number, rotacaoRad = 0): {
  grupo: THREE.Group;
  aro: THREE.Mesh<THREE.TorusGeometry, THREE.MeshStandardMaterial>;
} {
  const grupo = new THREE.Group();
  grupo.rotation.y = -rotacaoRad;

  const aro = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.07, 14, 36),
    new THREE.MeshStandardMaterial({
      color: 0xf57b20,
      emissive: 0xf57b20,
      emissiveIntensity: 0.8,
      roughness: 0.25,
      metalness: 0.45,
    })
  );
  grupo.add(aro);

  const aroExterno = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.035, 10, 36),
    new THREE.MeshStandardMaterial({
      color: 0x26343d,
      roughness: 0.4,
      metalness: 0.7,
    })
  );
  grupo.add(aroExterno);

  const alturaSuporte = Math.max(0.1, alturaZ - 0.92);
  const matSuporte = new THREE.MeshStandardMaterial({
    color: 0x30414a,
    roughness: 0.45,
    metalness: 0.6,
  });
  [-0.55, 0.55].forEach((sx) => {
    const pilar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.048, alturaSuporte, 10), matSuporte);
    pilar.position.set(sx, -0.78 - alturaSuporte / 2, 0);
    const sapata = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), matSuporte);
    sapata.position.set(sx, -0.92 - alturaSuporte + 0.03, 0);
    grupo.add(pilar, sapata);
  });

  return { grupo, aro };
}
