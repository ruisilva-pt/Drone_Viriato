import * as THREE from 'three';

// Conversão entre coordenadas do simulador (X=direita, Y=frente, Z=cima)
// e coordenadas do Three.js (x=X, y=Z, z=-Y)
export function simParaThree(
  x: number,
  y: number,
  z: number,
  out = new THREE.Vector3()
): THREE.Vector3 {
  return out.set(x, z, -y);
}

const _posTmp = new THREE.Vector3();

function criarTexturaLogoViriato(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);

    ctx.save();
    ctx.translate(155, 65);
    ctx.scale(1.65, 1.65);

    // Perna direita laranja
    ctx.fillStyle = '#F57B20';
    ctx.beginPath();
    ctx.moveTo(28, 106);
    ctx.lineTo(86, 24);
    ctx.bezierCurveTo(92, 16, 104, 22, 99, 32);
    ctx.lineTo(50, 110);
    ctx.bezierCurveTo(43, 119, 23, 114, 28, 106);
    ctx.closePath();
    ctx.fill();

    // Braço superior amarelo
    ctx.fillStyle = '#FECA1D';
    ctx.beginPath();
    ctx.moveTo(28, 14);
    ctx.lineTo(92, 14);
    ctx.bezierCurveTo(102, 14, 104, 30, 92, 32);
    ctx.lineTo(34, 36);
    ctx.bezierCurveTo(20, 37, 16, 14, 28, 14);
    ctx.closePath();
    ctx.fill();

    // Perna esquerda verde-azulado
    ctx.globalAlpha = 0.93;
    ctx.fillStyle = '#008C99';
    ctx.beginPath();
    ctx.moveTo(18, 28);
    ctx.bezierCurveTo(18, 14, 40, 12, 42, 26);
    ctx.lineTo(48, 98);
    ctx.bezierCurveTo(49, 114, 20, 116, 16, 100);
    ctx.closePath();
    ctx.fill();

    // Sobreposição menta
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = '#79C4A3';
    ctx.beginPath();
    ctx.ellipse(30, 26, 13, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sombra de interseção inferior
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#006670';
    ctx.beginPath();
    ctx.moveTo(18, 82);
    ctx.lineTo(45, 48);
    ctx.lineTo(47, 98);
    ctx.bezierCurveTo(44, 114, 20, 112, 17, 98);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Texto institucional abaixo do símbolo
    ctx.textAlign = 'center';
    ctx.fillStyle = '#007680';
    ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('escola secundária', 256, 315);

    ctx.fillStyle = '#006E78';
    ctx.font = '800 56px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('VIRIATO', 256, 372);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function criarTexturaFaceCamara(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#181c20';
    ctx.fillRect(0, 0, 256, 256);

    // Moldura interior subtil
    ctx.strokeStyle = '#2c333a';
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, 228, 228);

    // Inscrição lateral da objetiva
    ctx.fillStyle = '#b9c2c9';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('E 24', 24, 122);
    ctx.fillText('F 1.8', 24, 144);

    // Inscrição inferior 1-INCH
    ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#a4aeb6';
    ctx.fillText('1-INCH', 128, 226);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function criarTexturaBracoMini5(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 64);
    ctx.fillStyle = '#6f777d';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MINI 5 PRO', 128, 32);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function criarGeometriaPaHelice(): THREE.ExtrudeGeometry {
  const forma = new THREE.Shape();
  forma.moveTo(0.012, -0.004);
  forma.quadraticCurveTo(0.055, -0.014, 0.112, -0.008);
  forma.quadraticCurveTo(0.128, -0.004, 0.128, 0.002);
  forma.quadraticCurveTo(0.125, 0.008, 0.106, 0.009);
  forma.quadraticCurveTo(0.05, 0.011, 0.012, 0.004);
  forma.closePath();

  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: 0.0022,
    bevelEnabled: true,
    bevelThickness: 0.0007,
    bevelSize: 0.0007,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function criarGeometriaPontaLaranja(): THREE.ExtrudeGeometry {
  const forma = new THREE.Shape();
  forma.moveTo(0.108, -0.0078);
  forma.quadraticCurveTo(0.128, -0.004, 0.128, 0.002);
  forma.quadraticCurveTo(0.125, 0.008, 0.108, 0.0086);
  forma.closePath();

  const geo = new THREE.ExtrudeGeometry(forma, {
    depth: 0.0026,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export class DroneSimulado {
  public readonly grupo: THREE.Group;
  public helices: THREE.Object3D[] = [];
  private malhaLed: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial> | null = null;
  private ledsBateria: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>[] = [];
  private readonly noCardan: THREE.Group;
  private grupoProcedural!: THREE.Group;
  public readonly camaraBordo: THREE.PerspectiveCamera;

  public pos = { x: 0, y: 0, z: 0 };
  public guinadaRad = 0; // 0 = virado para +Y (frente)
  public inclinacaoCamara = 0; // 0 a -90 graus
  public fatorZoom = 1;
  public modoTermico = false;
  public velocidadeAlvo = 2; // m/s (normal = 2, máximo = 12)
  public velocidadeAtual = 0;
  public bateria = 100;
  public corLed = '#00a3ad';
  public emVoo = false;
  public colidiu = false;
  public fotosCaptadas = 0;
  public alertasEmitidos: Array<{
    tipo: string;
    falsoAlarme: boolean;
    alvoId?: number;
    temperatura?: number;
  }> = [];
  public inclinacaoVisual = { pitch: 0, roll: 0 };

  constructor() {
    this.grupo = new THREE.Group();
    this.grupo.name = 'DJI_Mini_5_Pro';

    this.noCardan = new THREE.Group();
    this.camaraBordo = new THREE.PerspectiveCamera(62, 16 / 10, 0.08, 180);
    this.noCardan.add(this.camaraBordo);

    this._construirModeloProcedural();
    this.repor();
  }

  private _construirModeloProcedural(): void {
    const grupoProcedural = new THREE.Group();
    grupoProcedural.name = 'ModeloProcedural';

    // Materiais PBR calibrados com base na imagem do DJI Mini 5 Pro Viriato
    const matCinzaCorpo = new THREE.MeshStandardMaterial({
      color: 0xb1b7bc,
      roughness: 0.48,
      metalness: 0.12,
    });
    const matCinzaBraco = new THREE.MeshStandardMaterial({
      color: 0xa2a8ae,
      roughness: 0.5,
      metalness: 0.14,
    });
    const matPretoFosco = new THREE.MeshStandardMaterial({
      color: 0x1c2024,
      roughness: 0.65,
      metalness: 0.2,
    });
    const matMotorMetal = new THREE.MeshStandardMaterial({
      color: 0x20252a,
      roughness: 0.3,
      metalness: 0.72,
    });
    const matLenteVidro = new THREE.MeshPhysicalMaterial({
      color: 0x09161b,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.95,
    });
    const matBorracha = new THREE.MeshStandardMaterial({
      color: 0x131618,
      roughness: 0.9,
      metalness: 0.02,
    });
    const matPaPreta = new THREE.MeshStandardMaterial({
      color: 0x22262a,
      roughness: 0.42,
      metalness: 0.15,
    });
    const matPontaLaranja = new THREE.MeshStandardMaterial({
      color: 0xf57b20,
      roughness: 0.35,
      metalness: 0.05,
    });

    // 1. Fuselagem principal esculpida (perfil lateral arredondado extrudido e suavizado)
    const perfilFuselagem = new THREE.Shape();
    perfilFuselagem.moveTo(-0.125, 0.045);
    perfilFuselagem.quadraticCurveTo(-0.145, 0.082, -0.105, 0.102);
    perfilFuselagem.quadraticCurveTo(-0.02, 0.115, 0.08, 0.112);
    perfilFuselagem.quadraticCurveTo(0.138, 0.106, 0.148, 0.072);
    perfilFuselagem.quadraticCurveTo(0.145, 0.038, 0.105, 0.028);
    perfilFuselagem.lineTo(-0.06, 0.026);
    perfilFuselagem.quadraticCurveTo(-0.115, 0.028, -0.125, 0.045);

    const geoFuselagem = new THREE.ExtrudeGeometry(perfilFuselagem, {
      depth: 0.096,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 5,
      curveSegments: 20,
    });
    // Rodar para alinhar o comprimento no eixo Z (-Z = nariz, +Z = cauda)
    geoFuselagem.center();
    geoFuselagem.rotateY(-Math.PI / 2);

    const fuselagem = new THREE.Mesh(geoFuselagem, matCinzaCorpo);
    fuselagem.position.set(0, 0.076, 0.005);
    fuselagem.castShadow = true;
    fuselagem.receiveShadow = true;
    grupoProcedural.add(fuselagem);

    // Sub-chassi inferior escuro (bateria/barriga aerodinâmica)
    const chassiInferior = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.046, 0.16, 8, 16),
      matPretoFosco
    );
    chassiInferior.rotation.x = Math.PI / 2;
    chassiInferior.scale.set(1.05, 0.65, 1.0);
    chassiInferior.position.set(0, 0.046, 0.02);
    chassiInferior.castShadow = true;
    grupoProcedural.add(chassiInferior);

    // Pequenas barbatanas estabilizadoras inferiores (logo atrás do cardan)
    [-0.032, 0.032].forEach((fx) => {
      const formaBarbatana = new THREE.Shape();
      formaBarbatana.moveTo(0, 0);
      formaBarbatana.lineTo(0.028, 0);
      formaBarbatana.lineTo(0.016, -0.026);
      formaBarbatana.lineTo(0.004, -0.026);
      formaBarbatana.closePath();

      const geoBarb = new THREE.ExtrudeGeometry(formaBarbatana, {
        depth: 0.005,
        bevelEnabled: true,
        bevelSize: 0.001,
        bevelThickness: 0.001,
      });
      geoBarb.rotateY(-Math.PI / 2);
      const barbatana = new THREE.Mesh(geoBarb, matCinzaBraco);
      barbatana.position.set(fx, 0.036, -0.068);
      grupoProcedural.add(barbatana);
    });

    // Pés de borracha traseiros encostados a y = 0 para assentamento perfeito no solo
    [-0.038, 0.038].forEach((px) => {
      const peTras = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.011, 0.026, 12),
        matBorracha
      );
      peTras.position.set(px, 0.013, 0.095);
      grupoProcedural.add(peTras);
    });

    // Grelhas laterais de arrefecimento (esquerda e direita)
    [-1, 1].forEach((lado) => {
      for (let i = 0; i < 6; i++) {
        const ranhura = new THREE.Mesh(
          new THREE.BoxGeometry(0.004, 0.014, 0.004),
          matPretoFosco
        );
        ranhura.position.set(lado * 0.064, 0.066, 0.015 + i * 0.009);
        ranhura.rotation.x = 0.2;
        grupoProcedural.add(ranhura);
      }
    });

    // 2. Logótipo Escola Secundária Viriato no topo da fuselagem
    const texLogo = criarTexturaLogoViriato();
    const decalLogo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.092, 0.092),
      new THREE.MeshStandardMaterial({
        map: texLogo,
        transparent: true,
        roughness: 0.42,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    decalLogo.rotation.x = -Math.PI / 2;
    decalLogo.rotation.z = Math.PI - 0.22; // Orientação igual à imagem de referência
    decalLogo.position.set(0, 0.132, -0.022);
    grupoProcedural.add(decalLogo);

    // Botão de ligar + 4 LEDs indicadores de bateria no topo traseiro
    const botaoPower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.006, 16),
      matCinzaBraco
    );
    botaoPower.scale.set(1.3, 1, 0.85);
    botaoPower.position.set(0, 0.125, 0.095);
    grupoProcedural.add(botaoPower);

    for (let i = 0; i < 4; i++) {
      const matLedBat = new THREE.MeshStandardMaterial({
        color: 0x79c4a3,
        emissive: 0x79c4a3,
        emissiveIntensity: 1.1,
      });
      const ledBat = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0022, 0.0022, 0.003, 8),
        matLedBat
      );
      ledBat.position.set(-0.012 + i * 0.008, 0.126, 0.08);
      grupoProcedural.add(ledBat);
      this.ledsBateria.push(ledBat);
    }

    // Alojamentos superiores pretos (junto às dobradiças traseiras / sensores superiores)
    [-0.044, 0.044].forEach((sx) => {
      const alojamento = new THREE.Mesh(
        new THREE.CylinderGeometry(0.011, 0.013, 0.01, 16),
        matPretoFosco
      );
      alojamento.position.set(sx, 0.12, 0.04);
      alojamento.rotation.z = sx > 0 ? -0.35 : 0.35;
      grupoProcedural.add(alojamento);

      const lenteSup = new THREE.Mesh(
        new THREE.SphereGeometry(0.005, 12, 12),
        matLenteVidro
      );
      lenteSup.position.set(sx * 1.04, 0.124, 0.04);
      grupoProcedural.add(lenteSup);
    });

    // 3. Cápsulas frontais duplas com sensores óticos e LiDAR (esquerda e direita do nariz)
    [-1, 1].forEach((lado) => {
      const gx = lado * 0.046;
      const pod = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.042, 8, 16),
        matCinzaCorpo
      );
      pod.rotation.x = Math.PI / 2;
      pod.scale.set(1.08, 1, 0.85);
      pod.position.set(gx, 0.088, -0.126);
      pod.castShadow = true;
      grupoProcedural.add(pod);

      // Lente grande angular exterior
      const aroLente = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.013, 0.008, 20),
        matPretoFosco
      );
      aroLente.rotation.x = Math.PI / 2;
      aroLente.position.set(gx + lado * 0.008, 0.088, -0.16);
      grupoProcedural.add(aroLente);

      const olhoSensor = new THREE.Mesh(
        new THREE.SphereGeometry(0.009, 16, 12),
        matLenteVidro
      );
      olhoSensor.scale.set(1, 1, 0.5);
      olhoSensor.position.set(gx + lado * 0.008, 0.088, -0.163);
      grupoProcedural.add(olhoSensor);

      // Janela vertical infravermelhos/ToF interior
      const janelaIR = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.006, 0.011, 6, 12),
        matPretoFosco
      );
      janelaIR.scale.set(1, 1, 0.55);
      janelaIR.position.set(gx - lado * 0.011, 0.087, -0.158);
      grupoProcedural.add(janelaIR);
    });

    // Radiador frontal central entre os dois olhos
    for (let i = -3; i <= 3; i++) {
      const alheta = new THREE.Mesh(
        new THREE.BoxGeometry(0.0025, 0.024, 0.014),
        matPretoFosco
      );
      alheta.position.set(i * 0.0045, 0.072, -0.145);
      grupoProcedural.add(alheta);
    }

    // LED frontal de estado (controlado pela API led(cor))
    const matLed = new THREE.MeshStandardMaterial({
      color: 0x00a3ad,
      emissive: 0x00a3ad,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    this.malhaLed = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 12, 12), matLed);
    this.malhaLed.position.set(0, 0.095, -0.148);
    grupoProcedural.add(this.malhaLed);

    // 4. Cardan (Gimbal) de 3 eixos e Câmara 1-INCH (f/1.8 E24)
    const suporteGimbal = new THREE.Mesh(
      new THREE.BoxGeometry(0.044, 0.014, 0.036),
      matPretoFosco
    );
    suporteGimbal.position.set(0, 0.052, -0.132);
    grupoProcedural.add(suporteGimbal);

    // Forquilha em U fixa sob o nariz
    const forquilhaDir = new THREE.Mesh(
      new THREE.BoxGeometry(0.007, 0.044, 0.012),
      matPretoFosco
    );
    forquilhaDir.position.set(0.032, 0.034, -0.132);
    const forquilhaEsq = forquilhaDir.clone();
    forquilhaEsq.position.x = -0.032;
    const baseForquilha = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.008, 0.014),
      matPretoFosco
    );
    baseForquilha.position.set(0, 0.011, -0.132);
    grupoProcedural.add(forquilhaDir, forquilhaEsq, baseForquilha);

    // Bloco móvel do cardan (noCardan roda em X quando inclinar(graus) é chamado)
    this.noCardan.position.set(0, 0.036, -0.136);

    const formaCorpoCam = new THREE.Shape();
    const s = 0.025;
    const r = 0.007;
    formaCorpoCam.moveTo(-s + r, -s);
    formaCorpoCam.lineTo(s - r, -s);
    formaCorpoCam.quadraticCurveTo(s, -s, s, -s + r);
    formaCorpoCam.lineTo(s, s - r);
    formaCorpoCam.quadraticCurveTo(s, s, s - r, s);
    formaCorpoCam.lineTo(-s + r, s);
    formaCorpoCam.quadraticCurveTo(-s, s, -s, s - r);
    formaCorpoCam.lineTo(-s, -s + r);
    formaCorpoCam.quadraticCurveTo(-s, -s, -s + r, -s);

    const geoCorpoCam = new THREE.ExtrudeGeometry(formaCorpoCam, {
      depth: 0.038,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 3,
    });
    geoCorpoCam.center();
    const blocoCamara = new THREE.Mesh(geoCorpoCam, matPretoFosco);
    blocoCamara.castShadow = true;

    // Painel frontal com inscrições "E 24 F 1.8" e "1-INCH"
    const texFaceCam = criarTexturaFaceCamara();
    const faceCam = new THREE.Mesh(
      new THREE.PlaneGeometry(0.048, 0.048),
      new THREE.MeshStandardMaterial({
        map: texFaceCam,
        roughness: 0.45,
        metalness: 0.2,
      })
    );
    faceCam.rotation.y = Math.PI; // Virar para -Z (frente)
    faceCam.position.set(0, 0, -0.0225);

    // Anéis da objetiva e vidro ótico
    const anelObjExt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.017, 0.008, 24),
      matMotorMetal
    );
    anelObjExt.rotation.x = Math.PI / 2;
    anelObjExt.position.set(0, 0, -0.024);

    const anelObjInt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.005, 24),
      matPretoFosco
    );
    anelObjInt.rotation.x = Math.PI / 2;
    anelObjInt.position.set(0, 0, -0.027);

    const vidroLente = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 20, 14),
      matLenteVidro
    );
    vidroLente.scale.set(1, 1, 0.38);
    vidroLente.position.set(0, 0, -0.0285);

    // Motores laterais do cardan
    [-0.031, 0.031].forEach((mx) => {
      const mCam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.009, 0.009, 0.008, 16),
        matPretoFosco
      );
      mCam.rotation.z = Math.PI / 2;
      mCam.position.set(mx, 0, 0);
      this.noCardan.add(mCam);
    });

    this.noCardan.add(blocoCamara, faceCam, anelObjExt, anelObjInt, vidroLente);
    grupoProcedural.add(this.noCardan);

    // 5. Quatro Braços Articulados, Trem de Aterragem Frontal, Motores e Hélices
    const texMini5 = criarTexturaBracoMini5();
    const geoPa = criarGeometriaPaHelice();
    const geoPonta = criarGeometriaPontaLaranja();

    const configBracos = [
      {
        nome: 'FE',
        lado: -1,
        frente: true,
        origem: new THREE.Vector3(-0.056, 0.068, -0.045),
        motorPos: new THREE.Vector3(-0.215, 0.088, -0.175),
      },
      {
        nome: 'FD',
        lado: 1,
        frente: true,
        origem: new THREE.Vector3(0.056, 0.068, -0.045),
        motorPos: new THREE.Vector3(0.215, 0.088, -0.175),
      },
      {
        nome: 'TE',
        lado: -1,
        frente: false,
        origem: new THREE.Vector3(-0.046, 0.064, 0.062),
        motorPos: new THREE.Vector3(-0.195, 0.066, 0.172),
      },
      {
        nome: 'TD',
        lado: 1,
        frente: false,
        origem: new THREE.Vector3(0.046, 0.064, 0.062),
        motorPos: new THREE.Vector3(0.195, 0.066, 0.172),
      },
    ];

    configBracos.forEach((b, idx) => {
      // Articulação (dobradiça) junto à fuselagem
      const dobradica = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.017, 0.026, 16),
        matCinzaBraco
      );
      dobradica.position.copy(b.origem);
      dobradica.castShadow = true;
      grupoProcedural.add(dobradica);

      // Segmento do braço cónico entre dobradiça e motor
      const delta = new THREE.Vector3().subVectors(b.motorPos, b.origem);
      const comp = delta.length();
      const geoBraco = new THREE.CylinderGeometry(0.011, 0.016, comp, 14);
      geoBraco.translate(0, comp / 2, 0);
      geoBraco.rotateX(Math.PI / 2);

      const braco = new THREE.Mesh(geoBraco, matCinzaBraco);
      braco.position.copy(b.origem);
      braco.lookAt(b.motorPos);
      braco.scale.set(0.95, 1.15, 1);
      braco.castShadow = true;
      grupoProcedural.add(braco);

      // Inscrição "MINI 5 PRO" no braço frontal
      if (b.frente) {
        const placaTexto = new THREE.Mesh(
          new THREE.PlaneGeometry(0.056, 0.014),
          new THREE.MeshBasicMaterial({
            map: texMini5,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          })
        );
        const meio = new THREE.Vector3().lerpVectors(b.origem, b.motorPos, 0.56);
        placaTexto.position.set(meio.x + b.lado * 0.012, meio.y + 0.004, meio.z - 0.012);
        placaTexto.lookAt(meio.x + b.lado * 0.4, meio.y + 0.08, meio.z - 0.4);
        grupoProcedural.add(placaTexto);
      }

      // Trem de aterragem frontal descendo até y = 0
      if (b.frente) {
        const alturaPerna = b.motorPos.y - 0.016;
        const perna = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0075, 0.0055, alturaPerna, 12),
          matCinzaBraco
        );
        perna.scale.set(0.85, 1, 1.35);
        perna.position.set(b.motorPos.x, 0.005 + alturaPerna / 2, b.motorPos.z);
        perna.castShadow = true;
        grupoProcedural.add(perna);

        // Sapata de borracha assente em y = 0
        const sapata = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0065, 0.0075, 0.006, 12),
          matBorracha
        );
        sapata.position.set(b.motorPos.x, 0.003, b.motorPos.z);
        grupoProcedural.add(sapata);
      }

      // Carcaça do motor brushless
      const baseMotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.016, 0.01, 20),
        matCinzaBraco
      );
      baseMotor.position.set(b.motorPos.x, b.motorPos.y - 0.004, b.motorPos.z);
      grupoProcedural.add(baseMotor);

      const sinoMotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0175, 0.0185, 0.016, 20),
        matMotorMetal
      );
      sinoMotor.position.set(b.motorPos.x, b.motorPos.y + 0.008, b.motorPos.z);
      sinoMotor.castShadow = true;
      grupoProcedural.add(sinoMotor);

      // Grupo rotativo da hélice dupla com pontas laranja
      const rotor = new THREE.Group();
      rotor.position.set(b.motorPos.x, b.motorPos.y + 0.019, b.motorPos.z);
      rotor.userData.sentido = idx % 2 === 0 ? 1 : -1;

      const cuboRotor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.015, 0.006, 16),
        matPretoFosco
      );
      rotor.add(cuboRotor);

      [0, Math.PI].forEach((angPa) => {
        const conjuntoPa = new THREE.Group();
        conjuntoPa.rotation.y = angPa;

        const pa = new THREE.Mesh(geoPa, matPaPreta);
        pa.rotation.x = rotor.userData.sentido * 0.11; // Passo aerodinâmico da pá
        pa.castShadow = true;

        const ponta = new THREE.Mesh(geoPonta, matPontaLaranja);
        ponta.rotation.x = rotor.userData.sentido * 0.11;

        conjuntoPa.add(pa, ponta);
        rotor.add(conjuntoPa);
      });

      grupoProcedural.add(rotor);
      this.helices.push(rotor);
    });

    this.grupoProcedural = grupoProcedural;
    this.grupo.add(grupoProcedural);
  }

  public definirLed(cor: string): void {
    this.corLed = cor || '#00a3ad';
    if (this.malhaLed) {
      this.malhaLed.material.color.set(this.corLed);
      this.malhaLed.material.emissive.set(this.corLed);
    }
  }

  public definirInclinacaoCamara(graus: number): void {
    const limitado = Math.max(-90, Math.min(0, Number(graus) || 0));
    this.inclinacaoCamara = limitado;
    this.noCardan.rotation.x = THREE.MathUtils.degToRad(limitado);
  }

  public definirZoom(fator: number): void {
    const z = Math.max(1, Math.min(4, Number(fator) || 1));
    this.fatorZoom = z;
    this.camaraBordo.fov = 62 / z;
    this.camaraBordo.updateProjectionMatrix();
  }

  public definirModoTermico(ativo: boolean): void {
    this.modoTermico = Boolean(ativo);
  }

  public repor(): void {
    this.pos = { x: 0, y: 0, z: 0 };
    this.guinadaRad = 0;
    this.velocidadeAlvo = 2;
    this.velocidadeAtual = 0;
    this.bateria = 100;
    this.emVoo = false;
    this.colidiu = false;
    this.fotosCaptadas = 0;
    this.alertasEmitidos = [];
    this.inclinacaoVisual = { pitch: 0, roll: 0 };
    this.definirLed('#00a3ad');
    this.definirInclinacaoCamara(0);
    this.definirZoom(1);
    this.definirModoTermico(false);
    this.sincronizarTransformacao(0.016);
  }

  public sincronizarTransformacao(dt: number): void {
    this.grupo.position.copy(simParaThree(this.pos.x, this.pos.y, this.pos.z, _posTmp));
    this.grupo.rotation.order = 'YXZ';
    this.grupo.rotation.y = -this.guinadaRad;
    this.grupo.rotation.x = this.inclinacaoVisual.pitch;
    this.grupo.rotation.z = this.inclinacaoVisual.roll;

    if (this.emVoo) {
      const velAngular = 26 + this.velocidadeAtual * 5.5;
      for (const helice of this.helices) {
        helice.rotation.y += velAngular * dt * (Number(helice.userData.sentido) || 1);
      }
      this.bateria = Math.max(0, this.bateria - dt * (0.28 + this.velocidadeAtual * 0.04));

      // Atualizar os 4 LEDs de bateria no topo do drone
      this.ledsBateria.forEach((led, idx) => {
        const limiar = (idx + 1) * 25;
        const aceso = this.bateria >= limiar - 15;
        led.material.emissiveIntensity = aceso ? 1.1 : 0.1;
      });
    }
  }
}
