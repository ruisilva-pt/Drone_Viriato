import * as THREE from 'three';
import {
  criarTexturaFachadaHistorica,
  criarTexturasCalcadaPortuguesa,
  criarTexturasGranito,
  criarTexturasRelva,
  criarTexturaTelhadoTerracota,
} from './cenarioGraficos';
import { simParaThree } from './drone';

export interface ColliderRossio {
  id: string;
  nome: string;
  box: THREE.Box3;
}

export interface EstadoRossio {
  aCarregar: boolean;
  progresso: number;
  mensagem: string;
  fonte: 'nenhuma' | 'procedural';
  totalColisores: number;
}

/**
 * Constrói um telhado de quatro águas rigorosamente centrado na origem (0, 0, 0),
 * sem distorção angular por escala não uniforme, com forro inferior e cumeeira em terracota.
 */
function criarTelhadoQuatroAguas(
  larguraX: number,
  profundidadeZ: number,
  altura: number,
  beiral: number,
  matTelhado: THREE.Material,
  matCumeeira: THREE.Material,
  matForro: THREE.Material,
  comChamines = true,
  sombras = true
): THREE.Group {
  const grupoTelhado = new THREE.Group();

  const W = larguraX + beiral * 2;
  const D = profundidadeZ + beiral * 2;
  const hw = W / 2;
  const hd = D / 2;
  const H = altura;

  const pos: number[] = [];
  const uvs: number[] = [];

  const adicionarTriangulo = (
    ax: number,
    ay: number,
    az: number,
    au: number,
    av: number,
    bx: number,
    by: number,
    bz: number,
    bu: number,
    bv: number,
    cx: number,
    cy: number,
    cz: number,
    cu: number,
    cv: number
  ) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uvs.push(au, av, bu, bv, cu, cv);
  };

  if (W >= D) {
    // Cumeeira alinhada ao eixo X
    const rx = Math.max(0.25, hw - hd * 0.92);
    const vAguaZ = Math.hypot(hd, H) * 0.55;
    const vAguaX = Math.hypot(hw - rx, H) * 0.55;

    // Água frontal (+Z): FL -> FR -> RR -> RL
    adicionarTriangulo(-hw, 0, hd, 0, 0, hw, 0, hd, W * 0.35, 0, rx, H, 0, (hw + rx) * 0.35, vAguaZ);
    adicionarTriangulo(-hw, 0, hd, 0, 0, rx, H, 0, (hw + rx) * 0.35, vAguaZ, -rx, H, 0, (hw - rx) * 0.35, vAguaZ);

    // Água traseira (-Z): BR -> BL -> RL -> RR
    adicionarTriangulo(hw, 0, -hd, 0, 0, -hw, 0, -hd, W * 0.35, 0, -rx, H, 0, (hw + rx) * 0.35, vAguaZ);
    adicionarTriangulo(hw, 0, -hd, 0, 0, -rx, H, 0, (hw + rx) * 0.35, vAguaZ, rx, H, 0, (hw - rx) * 0.35, vAguaZ);

    // Tacaniça direita (+X): FR -> BR -> RR
    adicionarTriangulo(hw, 0, hd, 0, 0, hw, 0, -hd, D * 0.35, 0, rx, H, 0, hd * 0.35, vAguaX);

    // Tacaniça esquerda (-X): BL -> FL -> RL
    adicionarTriangulo(-hw, 0, -hd, 0, 0, -hw, 0, hd, D * 0.35, 0, -rx, H, 0, hd * 0.35, vAguaX);

    const cumeeira = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, rx * 2 + 0.12, 8),
      matCumeeira
    );
    cumeeira.rotation.z = Math.PI / 2;
    cumeeira.position.set(0, H + 0.02, 0);
    grupoTelhado.add(cumeeira);
  } else {
    // Cumeeira alinhada ao eixo Z
    const rz = Math.max(0.25, hd - hw * 0.92);
    const vAguaX = Math.hypot(hw, H) * 0.55;
    const vAguaZ = Math.hypot(hd - rz, H) * 0.55;

    // Água direita (+X): FR -> BR -> RB -> RF
    adicionarTriangulo(hw, 0, hd, 0, 0, hw, 0, -hd, D * 0.35, 0, 0, H, -rz, (hd + rz) * 0.35, vAguaX);
    adicionarTriangulo(hw, 0, hd, 0, 0, 0, H, -rz, (hd + rz) * 0.35, vAguaX, 0, H, rz, (hd - rz) * 0.35, vAguaX);

    // Água esquerda (-X): BL -> FL -> RF -> RB
    adicionarTriangulo(-hw, 0, -hd, 0, 0, -hw, 0, hd, D * 0.35, 0, 0, H, rz, (hd + rz) * 0.35, vAguaX);
    adicionarTriangulo(-hw, 0, -hd, 0, 0, 0, H, rz, (hd + rz) * 0.35, vAguaX, 0, H, -rz, (hd - rz) * 0.35, vAguaX);

    // Tacaniça frontal (+Z): FL -> FR -> RF
    adicionarTriangulo(-hw, 0, hd, 0, 0, hw, 0, hd, W * 0.35, 0, 0, H, rz, hw * 0.35, vAguaZ);

    // Tacaniça traseira (-Z): BR -> BL -> RB
    adicionarTriangulo(hw, 0, -hd, 0, 0, -hw, 0, -hd, W * 0.35, 0, 0, H, -rz, hw * 0.35, vAguaZ);

    const cumeeira = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.085, rz * 2 + 0.12, 8),
      matCumeeira
    );
    cumeeira.rotation.x = Math.PI / 2;
    cumeeira.position.set(0, H + 0.02, 0);
    grupoTelhado.add(cumeeira);
  }

  const geoTelhado = new THREE.BufferGeometry();
  geoTelhado.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geoTelhado.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geoTelhado.computeVertexNormals();

  const malhaTelhado = new THREE.Mesh(geoTelhado, matTelhado);
  malhaTelhado.castShadow = sombras;
  malhaTelhado.receiveShadow = sombras;
  grupoTelhado.add(malhaTelhado);

  // Forro / beiral sólido por baixo do telhado para evitar vazios quando visto de baixo
  const forro = new THREE.Mesh(new THREE.BoxGeometry(W - 0.04, 0.07, D - 0.04), matForro);
  forro.position.set(0, -0.035, 0);
  grupoTelhado.add(forro);

  if (comChamines) {
    const chamine = new THREE.Group();
    const corpoCh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 0.42), matForro);
    const chapeuCh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.54), matCumeeira);
    chapeuCh.position.y = 0.31;
    chamine.add(corpoCh, chapeuCh);
    if (W >= D) {
      chamine.position.set(W * 0.24, H * 0.72, -D * 0.14);
    } else {
      chamine.position.set(-W * 0.16, H * 0.72, D * 0.24);
    }
    grupoTelhado.add(chamine);
  }

  return grupoTelhado;
}

/**
 * Gera uma representação realista e fiel do Rossio de Viseu com calçada portuguesa,
 * Fonte animada, Paços do Concelho detalhados, casario histórico e jardim de tílias.
 */
export function criarRossioProcedural(
  simplificado = false,
  anisotropy = 4
): {
  grupo: THREE.Group;
  colisores: ColliderRossio[];
  atualizar: (dt: number, agoraMs: number) => void;
} {
  const grupo = new THREE.Group();
  grupo.name = 'RossioProcedural';
  const colisores: ColliderRossio[] = [];

  const texCalcada = criarTexturasCalcadaPortuguesa(anisotropy, simplificado);
  const texGranito = criarTexturasGranito(anisotropy);
  const texTelhado = criarTexturaTelhadoTerracota(anisotropy);
  const texRelva = criarTexturasRelva(anisotropy, simplificado);

  // Relvado envolvente exterior à praça
  const envolvente = new THREE.Mesh(
    new THREE.RingGeometry(18, 48, 48),
    new THREE.MeshStandardMaterial({
      map: texRelva.mapa,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  envolvente.rotation.x = -Math.PI / 2;
  envolvente.position.y = -0.008;
  grupo.add(envolvente);

  // Passeio em calçada portuguesa do Rossio de Viseu (36m x 36m)
  const praca = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 36),
    new THREE.MeshStandardMaterial({
      map: texCalcada.mapa,
      bumpMap: simplificado ? undefined : texCalcada.bump,
      bumpScale: 0.022,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  praca.rotation.x = -Math.PI / 2;
  praca.position.y = -0.001;
  praca.receiveShadow = !simplificado;
  grupo.add(praca);

  // Passeio central elevado subtil em torno da fonte
  const matGranito = new THREE.MeshStandardMaterial({
    map: texGranito.mapa,
    bumpMap: simplificado ? undefined : texGranito.bump,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.06,
  });
  const matGranitoEscuro = new THREE.MeshStandardMaterial({
    color: 0x52565c,
    roughness: 0.8,
    metalness: 0.08,
  });

  const medalhaoFonte = new THREE.Mesh(
    new THREE.RingGeometry(2.05, 2.75, 24),
    matGranitoEscuro
  );
  medalhaoFonte.rotation.x = -Math.PI / 2;
  medalhaoFonte.position.copy(simParaThree(0, 5, 0.004));
  grupo.add(medalhaoFonte);

  // ============================================================================
  // FONTE CENTRAL DO ROSSIO EM (0, 5) — Altura <= 2.1m para sobrevoo livre a 3.2m
  // ============================================================================
  const matAgua = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5b7,
    roughness: 0.08,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.86,
  });

  const fonteGrupo = new THREE.Group();
  fonteGrupo.position.copy(simParaThree(0, 5, 0));

  const degrau = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.22, 0.14, 16), matGranitoEscuro);
  degrau.position.y = 0.07;
  degrau.receiveShadow = !simplificado;

  const baciaExterna = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.98, 0.44, 16), matGranito);
  baciaExterna.position.y = 0.34;
  baciaExterna.castShadow = !simplificado;
  baciaExterna.receiveShadow = !simplificado;

  const bordaBacia = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.085, 8, 24), matGranitoEscuro);
  bordaBacia.rotation.x = Math.PI / 2;
  bordaBacia.position.y = 0.56;

  const agua = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.78, 0.08, 24), matAgua);
  agua.position.y = 0.48;

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.72, 12), matGranito);
  pedestal.position.y = 0.84;
  pedestal.castShadow = !simplificado;

  const tacaMedia = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.38, 0.24, 16), matGranito);
  tacaMedia.position.y = 1.24;
  tacaMedia.castShadow = !simplificado;

  const aguaTaca = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.05, 16), matAgua);
  aguaTaca.position.y = 1.35;

  const colunaSup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.52, 12), matGranito);
  colunaSup.position.y = 1.58;

  const remate = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), matGranitoEscuro);
  remate.position.y = 1.88;

  fonteGrupo.add(
    degrau,
    baciaExterna,
    bordaBacia,
    agua,
    pedestal,
    tacaMedia,
    aguaTaca,
    colunaSup,
    remate
  );
  grupo.add(fonteGrupo);

  // Colisor rigoroso da fonte (topo ~2.06m, seguro para voo acima de 3.2m)
  colisores.push({
    id: 'fonte-rossio',
    nome: 'Fonte do Rossio',
    box: new THREE.Box3().setFromObject(fonteGrupo),
  });

  // Jato de água animado da fonte (adicionado fora do Box3 de colisão para não inflar altura)
  const numGotas = simplificado ? 24 : 56;
  const gotasPos = new Float32Array(numGotas * 3);
  const gotasVel: Array<{ ang: number; velR: number; fase: number }> = [];
  for (let i = 0; i < numGotas; i++) {
    gotasVel.push({
      ang: (i / numGotas) * Math.PI * 2 + (i % 3) * 0.4,
      velR: 0.35 + (i % 5) * 0.14,
      fase: (i / numGotas) % 1,
    });
  }
  const gotasGeo = new THREE.BufferGeometry();
  gotasGeo.setAttribute('position', new THREE.BufferAttribute(gotasPos, 3));
  const gotasPontos = new THREE.Points(
    gotasGeo,
    new THREE.PointsMaterial({
      color: 0xdff8ff,
      size: 0.085,
      transparent: true,
      opacity: 0.78,
    })
  );
  gotasPontos.position.copy(simParaThree(0, 5, 0));
  grupo.add(gotasPontos);

  // ============================================================================
  // PAÇOS DO CONCELHO DE VISEU A NORTE (y = 12.2) — FACHADA E TELHADO CENTRADOS
  // ============================================================================
  const texFachadaCamara = criarTexturaFachadaHistorica('#e2dcd0', 6, 2, anisotropy);
  const matFachadaCamara = new THREE.MeshStandardMaterial({
    map: texFachadaCamara,
    roughness: 0.72,
    metalness: 0.05,
  });
  const matTelhado = new THREE.MeshStandardMaterial({
    map: texTelhado.mapa,
    bumpMap: simplificado ? undefined : texTelhado.bump,
    bumpScale: 0.02,
    roughness: 0.78,
    metalness: 0.05,
  });
  const matCumeeira = new THREE.MeshStandardMaterial({
    color: 0x9e4028,
    roughness: 0.72,
    metalness: 0.04,
  });
  const matForroTelhado = new THREE.MeshStandardMaterial({
    color: 0x3b3530,
    roughness: 0.9,
    metalness: 0.04,
  });

  const camara = new THREE.Group();
  camara.position.copy(simParaThree(0, 12.2, 0));

  const corpoCamara = new THREE.Mesh(new THREE.BoxGeometry(12.6, 4.9, 3.2), matFachadaCamara);
  corpoCamara.position.y = 2.45;
  corpoCamara.castShadow = !simplificado;
  corpoCamara.receiveShadow = !simplificado;

  // Pilastras de granito verticais e cornija superior
  [-6.2, -2.1, 2.1, 6.2].forEach((px) => {
    const pilastra = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.95, 3.32), matGranito);
    pilastra.position.set(px, 2.47, 0);
    camara.add(pilastra);
  });

  const cornijaCamara = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.24, 3.5), matGranitoEscuro);
  cornijaCamara.position.y = 4.95;

  // Torreão central / frontão triangular rigorosamente centrado com relógio municipal
  const frontaoCorpo = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.8, 3.45), matGranito);
  frontaoCorpo.position.y = 2.9;
  frontaoCorpo.castShadow = !simplificado;

  const formaFrontao = new THREE.Shape();
  formaFrontao.moveTo(-2.02, 0);
  formaFrontao.lineTo(2.02, 0);
  formaFrontao.lineTo(0, 1.15);
  formaFrontao.closePath();

  const geoFrontao = new THREE.ExtrudeGeometry(formaFrontao, {
    depth: 3.48,
    bevelEnabled: !simplificado,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 1,
  });
  geoFrontao.translate(0, 0, -3.48 / 2);
  const frontaoTri = new THREE.Mesh(geoFrontao, matGranito);
  frontaoTri.position.set(0, 5.8, 0);
  frontaoTri.castShadow = !simplificado;

  const relogioAro = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.08, 20),
    new THREE.MeshStandardMaterial({ color: 0xfeca1d, roughness: 0.3, metalness: 0.7 })
  );
  relogioAro.rotation.x = Math.PI / 2;
  relogioAro.position.set(0, 5.18, 1.76);

  const relogioMostrador = new THREE.Mesh(
    new THREE.CircleGeometry(0.39, 20),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xfff3d4,
      emissiveIntensity: 0.45,
    })
  );
  relogioMostrador.position.set(0, 5.18, 1.81);

  const telhadoCamara = criarTelhadoQuatroAguas(
    12.6,
    3.2,
    1.5,
    0.26,
    matTelhado,
    matCumeeira,
    matForroTelhado,
    !simplificado,
    !simplificado
  );
  telhadoCamara.position.set(0, 5.07, 0);

  camara.add(
    corpoCamara,
    cornijaCamara,
    frontaoCorpo,
    frontaoTri,
    relogioAro,
    relogioMostrador,
    telhadoCamara
  );
  grupo.add(camara);

  colisores.push({
    id: 'pacos-concelho',
    nome: 'Paços do Concelho (Câmara Municipal)',
    box: new THREE.Box3().setFromObject(camara),
  });

  // ============================================================================
  // EDIFÍCIOS HISTÓRICOS LATERAIS (ESTE E OESTE) COM VARANDAS E TELHADOS CENTRADOS
  // ============================================================================
  const texOeste = criarTexturaFachadaHistorica('#d9cfc0', 5, 2, anisotropy);
  const texEste = criarTexturaFachadaHistorica('#e5d7c3', 5, 2, anisotropy);
  const matFerro = new THREE.MeshStandardMaterial({ color: 0x1d2429, roughness: 0.45, metalness: 0.75 });

  const edificios: Array<{
    x: number;
    y: number;
    w: number;
    h: number;
    d: number;
    nome: string;
    tex: THREE.CanvasTexture;
  }> = [
    { x: -11.5, y: 5, w: 3.4, h: 5.0, d: 13.4, nome: 'Edifício Oeste do Rossio', tex: texOeste },
    { x: 11.5, y: 5, w: 3.4, h: 4.8, d: 13.4, nome: 'Edifício Este do Rossio', tex: texEste },
  ];

  edificios.forEach((ed, idx) => {
    const g = new THREE.Group();
    g.position.copy(simParaThree(ed.x, ed.y, 0));

    const matLat = new THREE.MeshStandardMaterial({
      map: ed.tex,
      roughness: 0.74,
      metalness: 0.04,
    });
    const parede = new THREE.Mesh(new THREE.BoxGeometry(ed.w, ed.h, ed.d), matLat);
    parede.position.y = ed.h / 2;
    parede.castShadow = !simplificado;
    parede.receiveShadow = !simplificado;

    // Cornija em granito e telhado de quatro águas centrado na fachada
    const cornija = new THREE.Mesh(new THREE.BoxGeometry(ed.w + 0.28, 0.2, ed.d + 0.28), matGranito);
    cornija.position.y = ed.h + 0.1;

    const telhado = criarTelhadoQuatroAguas(
      ed.w,
      ed.d,
      1.35,
      0.22,
      matTelhado,
      matCumeeira,
      matForroTelhado,
      !simplificado,
      !simplificado
    );
    telhado.position.set(0, ed.h + 0.2, 0);

    // Varandas de ferro forjado voltadas para a praça
    const ladoPraca = ed.x < 0 ? ed.w / 2 + 0.18 : -ed.w / 2 - 0.18;
    [-3.8, 0, 3.8].forEach((vz) => {
      const lajeVar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 1.5), matGranitoEscuro);
      lajeVar.position.set(ladoPraca, ed.h * 0.56, vz);
      const gradeVar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 1.48), matFerro);
      gradeVar.position.set(ladoPraca + (ed.x < 0 ? 0.15 : -0.15), ed.h * 0.56 + 0.25, vz);
      g.add(lajeVar, gradeVar);
    });

    g.add(parede, cornija, telhado);
    grupo.add(g);

    colisores.push({
      id: `ed-${idx}`,
      nome: ed.nome,
      box: new THREE.Box3().setFromObject(g),
    });
  });

  // Quarteirão sul distante (em y = -19.5, fora da arena de voo) para fechar a praça 360°
  const texSul = criarTexturaFachadaHistorica('#d5c7b2', 6, 2, anisotropy);
  const edSul = new THREE.Group();
  edSul.position.copy(simParaThree(0, -19.5, 0));
  const blocoSul = new THREE.Mesh(
    new THREE.BoxGeometry(20, 5.2, 3.5),
    new THREE.MeshStandardMaterial({ map: texSul, roughness: 0.78 })
  );
  blocoSul.position.y = 2.6;
  const cornijaSul = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.22, 3.8), matGranitoEscuro);
  cornijaSul.position.y = 5.2;
  const telhSul = criarTelhadoQuatroAguas(
    20,
    3.5,
    1.55,
    0.28,
    matTelhado,
    matCumeeira,
    matForroTelhado,
    !simplificado,
    false
  );
  telhSul.position.set(0, 5.31, 0);
  edSul.add(blocoSul, cornijaSul, telhSul);
  grupo.add(edSul);

  // ============================================================================
  // TÍLIAS DO JARDIM DO ROSSIO (Copas em múltiplas esferas, altura <= 3.1m)
  // ============================================================================
  const posArvores: Array<[number, number]> = simplificado
    ? [
        [-6.5, 2.5],
        [6.5, 2.5],
        [-6.5, 8.0],
        [6.5, 8.0],
      ]
    : [
        [-6.5, 2.5],
        [6.5, 2.5],
        [-6.5, 8.0],
        [6.5, 8.0],
        [-4.5, 9.2],
        [4.5, 9.2],
      ];

  const matTronco = new THREE.MeshStandardMaterial({ color: 0x563c27, roughness: 0.92 });
  const matCopaClara = new THREE.MeshStandardMaterial({ color: 0x3b7a52, roughness: 0.82 });
  const matCopaEscura = new THREE.MeshStandardMaterial({ color: 0x26593b, roughness: 0.86 });

  posArvores.forEach(([ax, ay], idx) => {
    const arvore = new THREE.Group();
    arvore.position.copy(simParaThree(ax, ay, 0));

    // Caldeira quadrada em granito na base da árvore
    const caldeira = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.92), matGranitoEscuro);
    caldeira.position.y = 0.07;

    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.21, 1.55, 10), matTronco);
    tronco.position.y = 0.82;
    tronco.castShadow = !simplificado;

    const copaMain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), matCopaEscura);
    copaMain.position.y = 2.15;
    copaMain.castShadow = !simplificado;

    const copaTop = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 1), matCopaClara);
    copaTop.position.set(0.24, 2.48, -0.18);

    const copaLado = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 1), matCopaClara);
    copaLado.position.set(-0.34, 2.22, 0.22);

    arvore.add(caldeira, tronco, copaMain, copaTop, copaLado);
    grupo.add(arvore);

    colisores.push({
      id: `arvore-${idx}`,
      nome: `Árvore do Rossio ${idx + 1}`,
      box: new THREE.Box3().setFromObject(arvore),
    });
  });

  // ============================================================================
  // CANDEEIROS CLÁSSICOS, BANCOS DE JARDIM E CANTEIROS (Fora das rotas de voo)
  // ============================================================================
  if (!simplificado) {
    const matVidroCandeeiro = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffd27d,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const matMadeiraBanco = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.78 });

    [
      [-8.6, 0.5],
      [8.6, 0.5],
      [-8.6, 8.8],
      [8.6, 8.8],
    ].forEach(([cx, cy]) => {
      const cand = new THREE.Group();
      cand.position.copy(simParaThree(cx, cy, 0));
      const baseC = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.55, 8), matFerro);
      baseC.position.y = 0.275;
      const hasteC = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 2.35, 8), matFerro);
      hasteC.position.y = 1.65;
      const lanterna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.34, 6), matVidroCandeeiro);
      lanterna.position.y = 2.95;
      const chapeu = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), matFerro);
      chapeu.position.y = 3.18;
      cand.add(baseC, hasteC, lanterna, chapeu);
      grupo.add(cand);
    });

    [
      [-7.8, 5.2, Math.PI / 2],
      [7.8, 5.2, -Math.PI / 2],
    ].forEach(([bx, by, rot]) => {
      const banco = new THREE.Group();
      banco.position.copy(simParaThree(bx, by, 0));
      banco.rotation.y = rot;
      const assento = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.45), matMadeiraBanco);
      assento.position.y = 0.42;
      const encosto = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 0.06), matMadeiraBanco);
      encosto.position.set(0, 0.68, -0.2);
      [-0.55, 0.55].forEach((px) => {
        const pe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.42), matFerro);
        pe.position.set(px, 0.21, 0);
        banco.add(pe);
      });
      banco.add(assento, encosto);
      grupo.add(banco);
    });
  }

  // Animação da água da fonte (sem alocações por fotograma)
  const atualizar = (_dt: number, agoraMs: number) => {
    const tSeg = agoraMs * 0.001;
    const posAttr = gotasGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < numGotas; i++) {
      const v = gotasVel[i];
      const ciclo = (v.fase + tSeg * 0.95) % 1;
      const dist = ciclo * v.velR;
      const yAlt = 1.94 + ciclo * 0.45 - ciclo * ciclo * 1.15;
      posAttr.setXYZ(i, Math.cos(v.ang) * dist, Math.max(0.5, yAlt), Math.sin(v.ang) * dist);
    }
    posAttr.needsUpdate = true;
    agua.position.y = 0.48 + Math.sin(tSeg * 3.1) * 0.006;
  };

  return { grupo, colisores, atualizar };
}

