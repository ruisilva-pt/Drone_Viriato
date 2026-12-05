// API de controlo do drone em português e motores de execução (Pyodide CDN + fallback em JS)

import { gestorAudio } from './audio';
import { DroneSimulado } from './drone';
import { Mundo3D } from './mundo';

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/pyodide.js';

interface PyodideInstance {
  globals: {
    set: (name: string, value: unknown) => void;
  };
  runPythonAsync: (code: string) => Promise<unknown>;
}

declare global {
  interface Window {
    loadPyodide?: (opts: { indexURL: string }) => Promise<PyodideInstance>;
  }
}

let instanciaPyodide: PyodideInstance | null = null;
let promessaPyodide: Promise<PyodideInstance | null> | null = null;
let pyodideFalhou = false;

export async function carregarPyodideSePossivel(): Promise<PyodideInstance | null> {
  if (instanciaPyodide) return instanciaPyodide;
  if (pyodideFalhou) return null;
  if (promessaPyodide) return promessaPyodide;

  promessaPyodide = new Promise((resolve) => {
    const limite = setTimeout(() => {
      pyodideFalhou = true;
      resolve(null);
    }, 15000);

    const script = document.createElement('script');
    script.src = PYODIDE_URL;
    script.async = true;
    script.onload = async () => {
      try {
        if (typeof window.loadPyodide !== 'function') {
          throw new Error('loadPyodide indisponível');
        }
        const py = await window.loadPyodide({
          indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
        });
        clearTimeout(limite);
        instanciaPyodide = py;
        resolve(py);
      } catch {
        clearTimeout(limite);
        pyodideFalhou = true;
        resolve(null);
      }
    };
    script.onerror = () => {
      clearTimeout(limite);
      pyodideFalhou = true;
      resolve(null);
    };
    document.head.appendChild(script);
  });

  return promessaPyodide;
}

export interface EventoAlerta {
  tipo: string;
  mensagem: string;
  falsoAlarme: boolean;
  temperatura?: number;
  etiqueta?: string;
}

export interface ApiDrone {
  descolar: (altura?: number) => Promise<void>;
  aterrar: () => Promise<void>;
  frente: (metros?: number) => Promise<void>;
  tras: (metros?: number) => Promise<void>;
  direita: (metros?: number) => Promise<void>;
  esquerda: (metros?: number) => Promise<void>;
  subir: (metros?: number) => Promise<void>;
  descer: (metros?: number) => Promise<void>;
  rodar_dir: (graus?: number) => Promise<void>;
  rodar_esq: (graus?: number) => Promise<void>;
  ir_para: (x: number, y: number, z: number) => Promise<void>;
  velocidade: (v: number) => Promise<void>;
  esperar: (segundos?: number) => Promise<void>;
  led: (cor: string) => Promise<void>;
  inclinar: (graus: number) => Promise<void>;
  zoom: (fator: number) => Promise<void>;
  foto: () => Promise<void>;
  camara_termica: (ativa?: boolean) => Promise<void>;
  inspecionar: () => Promise<Record<string, unknown> | null>;
  alerta: (tipo: string, mensagem?: string) => Promise<void>;
  detetar_objetos: (
    raio?: number
  ) => Array<{
    tipo: string;
    etiqueta: string;
    cor: string;
    distancia: number;
    temperatura: number;
    falso_alarme: boolean;
    x: number;
    y: number;
    z: number;
  }>;
  detetar_cor: (cor: string) => boolean;
  temperatura_alvo: () => number;
  tipo_detetado: () => string;
  contar_objetos: (tipo?: string) => number;
  enxame_iniciar: (quantidade?: number) => Promise<void>;
  enxame_formacao: (formacao?: string, altura?: number, escala?: number) => Promise<void>;
  enxame_cor: (cor?: string) => Promise<void>;
  enxame_mover: (dx?: number, dy?: number, dz?: number) => Promise<void>;
  enxame_aterrar: () => Promise<void>;
  x: () => number;
  y: () => number;
  altitude: () => number;
  bateria: () => number;
  distancia: (direcao?: string) => number;
}

export interface HooksApi {
  aoAtualizarEstado: () => void;
  abortSignal?: AbortSignal;
  aoImprimir?: (texto: string) => void;
  aoFotografar?: () => void;
  aoDispararAlerta?: (alerta: EventoAlerta) => void;
  multiplicadorTempo?: number;
  modoSilencioso?: boolean;
}

export function criarApiDrone(drone: DroneSimulado, mundo: Mundo3D, hooks: HooksApi): ApiDrone {
  const {
    aoAtualizarEstado,
    abortSignal,
    aoImprimir,
    aoFotografar,
    aoDispararAlerta,
    multiplicadorTempo = 1,
    modoSilencioso = false,
  } = hooks;
  const fatorTempo = Math.max(1, Math.min(20, Number(multiplicadorTempo) || 1));

  function esperarProximoPasso(): Promise<number> {
    if (fatorTempo > 1) {
      return new Promise((resolve) => window.setTimeout(() => resolve(0.05 * fatorTempo), 8));
    }
    return new Promise((resolve) => requestAnimationFrame(() => resolve(0)));
  }

  function verificarCancelamento() {
    if (abortSignal?.aborted) {
      throw new Error('INTERROMPIDO');
    }
  }

  async function animarDeslocamento(destinoX: number, destinoY: number, destinoZ: number) {
    verificarCancelamento();
    const vel = Math.max(0.5, Math.min(12, drone.velocidadeAlvo));
    const dx = destinoX - drone.pos.x;
    const dy = destinoY - drone.pos.y;
    const dz = destinoZ - drone.pos.z;
    const dist = Math.hypot(dx, dy, dz);

    if (dist < 0.01) return;

    const duracao = dist / vel;
    const inicioX = drone.pos.x;
    const inicioY = drone.pos.y;
    const inicioZ = drone.pos.z;
    let decorrido = 0;
    let ultimo = performance.now();

    drone.velocidadeAtual = vel;
    if (!modoSilencioso) gestorAudio.atualizarHelices(vel, drone.emVoo);

    while (decorrido < duracao) {
      verificarCancelamento();
      const dtSimulado = await esperarProximoPasso();
      const agora = performance.now();
      const dt = dtSimulado > 0 ? dtSimulado : Math.min(0.05, (agora - ultimo) / 1000) * fatorTempo;
      ultimo = agora;
      decorrido += dt;

      const t = Math.min(1, decorrido / duracao);
      const proxX = Math.max(-14.5, Math.min(14.5, inicioX + dx * t));
      const proxY = Math.max(-14.5, Math.min(14.5, inicioY + dy * t));
      const proxZ = Math.max(0, Math.min(16, inicioZ + dz * t));

      const colisor = mundo.verificarColisaoDrone(proxX, proxY, proxZ);
      if (colisor) {
        drone.colidiu = true;
        drone.velocidadeAtual = 0;
        drone.inclinacaoVisual = { pitch: 0, roll: 0 };
        if (!modoSilencioso) {
          gestorAudio.tocarColisao();
          gestorAudio.atualizarHelices(0, drone.emVoo);
        }
        aoImprimir?.(`Colisão detetada com "${colisor}"! Movimento interrompido.`);
        aoAtualizarEstado();
        return;
      }

      drone.pos.x = proxX;
      drone.pos.y = proxY;
      drone.pos.z = proxZ;

      const passoLocalFrente =
        (dx * Math.sin(drone.guinadaRad) + dy * Math.cos(drone.guinadaRad)) / (dist || 1);
      const passoLocalDir =
        (dx * Math.cos(drone.guinadaRad) - dy * Math.sin(drone.guinadaRad)) / (dist || 1);
      drone.inclinacaoVisual.pitch = -passoLocalFrente * 0.14;
      drone.inclinacaoVisual.roll = -passoLocalDir * 0.14;

      aoAtualizarEstado();
    }

    drone.pos.x = Math.max(-14.5, Math.min(14.5, destinoX));
    drone.pos.y = Math.max(-14.5, Math.min(14.5, destinoY));
    drone.pos.z = Math.max(0, Math.min(16, destinoZ));
    drone.velocidadeAtual = 0;
    drone.inclinacaoVisual = { pitch: 0, roll: 0 };
    if (!modoSilencioso) gestorAudio.atualizarHelices(0, drone.emVoo);
    aoAtualizarEstado();
  }

  const api: ApiDrone = {
    async descolar(altura = 1.5) {
      verificarCancelamento();
      const alt = Math.max(0.5, Math.min(15, Number(altura) || 1.5));
      drone.emVoo = true;
      if (!modoSilencioso) gestorAudio.atualizarHelices(drone.velocidadeAlvo, true);
      await animarDeslocamento(drone.pos.x, drone.pos.y, Math.max(drone.pos.z, alt));
    },

    async aterrar() {
      verificarCancelamento();
      await animarDeslocamento(drone.pos.x, drone.pos.y, 0);
      drone.emVoo = false;
      drone.velocidadeAtual = 0;
      if (!modoSilencioso) gestorAudio.silenciarHelices();
      aoAtualizarEstado();
    },

    async frente(metros = 1) {
      if (!drone.emVoo) await api.descolar(1.5);
      const d = Number(metros) || 0;
      const nx = drone.pos.x + Math.sin(drone.guinadaRad) * d;
      const ny = drone.pos.y + Math.cos(drone.guinadaRad) * d;
      await animarDeslocamento(nx, ny, drone.pos.z);
    },

    async tras(metros = 1) {
      await api.frente(-(Number(metros) || 0));
    },

    async direita(metros = 1) {
      if (!drone.emVoo) await api.descolar(1.5);
      const d = Number(metros) || 0;
      const nx = drone.pos.x + Math.cos(drone.guinadaRad) * d;
      const ny = drone.pos.y - Math.sin(drone.guinadaRad) * d;
      await animarDeslocamento(nx, ny, drone.pos.z);
    },

    async esquerda(metros = 1) {
      await api.direita(-(Number(metros) || 0));
    },

    async subir(metros = 1) {
      if (!drone.emVoo) await api.descolar(Math.max(1, Number(metros) || 1));
      else await animarDeslocamento(drone.pos.x, drone.pos.y, drone.pos.z + (Number(metros) || 0));
    },

    async descer(metros = 1) {
      const novoZ = Math.max(0.15, drone.pos.z - (Number(metros) || 0));
      await animarDeslocamento(drone.pos.x, drone.pos.y, novoZ);
    },

    async rodar_dir(graus = 90) {
      verificarCancelamento();
      const alvoRad = drone.guinadaRad + ((Number(graus) || 0) * Math.PI) / 180;
      const inicio = drone.guinadaRad;
      const delta = alvoRad - inicio;
      const duracao = Math.max(0.15, Math.abs(Number(graus) || 0) / 140);
      let decorrido = 0;
      let ultimo = performance.now();

      while (decorrido < duracao) {
        verificarCancelamento();
        const dtSim = await esperarProximoPasso();
        const agora = performance.now();
        decorrido += dtSim > 0 ? dtSim : Math.min(0.05, (agora - ultimo) / 1000) * fatorTempo;
        ultimo = agora;
        const t = Math.min(1, decorrido / duracao);
        drone.guinadaRad = inicio + delta * t;
        aoAtualizarEstado();
      }
      drone.guinadaRad = alvoRad;
      aoAtualizarEstado();
    },

    async rodar_esq(graus = 90) {
      await api.rodar_dir(-(Number(graus) || 0));
    },

    async ir_para(x, y, z) {
      if (!drone.emVoo && Number(z) > 0) drone.emVoo = true;
      await animarDeslocamento(Number(x) || 0, Number(y) || 0, Number(z) || 0);
    },

    async velocidade(v) {
      verificarCancelamento();
      drone.velocidadeAlvo = Math.max(0.5, Math.min(12, Number(v) || 2));
      aoAtualizarEstado();
    },

    async esperar(segundos = 1) {
      const ms = Math.max(0, ((Number(segundos) || 0) * 1000) / fatorTempo);
      const fim = performance.now() + ms;
      while (performance.now() < fim) {
        verificarCancelamento();
        await new Promise((r) => setTimeout(r, 15));
      }
    },

    async led(cor) {
      verificarCancelamento();
      drone.definirLed(String(cor || '#00a3ad'));
      aoAtualizarEstado();
    },

    async inclinar(graus) {
      verificarCancelamento();
      drone.definirInclinacaoCamara(graus);
      aoAtualizarEstado();
    },

    async zoom(fator) {
      verificarCancelamento();
      drone.definirZoom(fator);
      aoAtualizarEstado();
    },

    async foto() {
      verificarCancelamento();
      drone.fotosCaptadas += 1;
      aoFotografar?.();
      aoImprimir?.('Fotografia captada pela câmara de bordo.');
      aoAtualizarEstado();
    },

    async camara_termica(ativa = true) {
      verificarCancelamento();
      drone.definirModoTermico(Boolean(ativa));
      aoImprimir?.(
        drone.modoTermico ? 'Câmara térmica ativada.' : 'Câmara térmica desativada (modo normal).'
      );
      aoAtualizarEstado();
    },

    async inspecionar() {
      verificarCancelamento();
      const alvo = mundo.inspecionarAlvo();
      if (!alvo) {
        aoImprimir?.('Visão: nenhum alvo próximo à frente da câmara.');
        aoAtualizarEstado();
        return null;
      }
      aoImprimir?.(
        `Inspeção: ${alvo.etiqueta} [${alvo.tipo}] · cor ${alvo.cor} · ${alvo.temperatura.toFixed(1)}°C${
          alvo.falsoAlarme ? ' (Falso alarme)' : ''
        }`
      );
      aoAtualizarEstado();
      return {
        tipo: alvo.tipo,
        etiqueta: alvo.etiqueta,
        cor: alvo.cor,
        temperatura: alvo.temperatura,
        falso_alarme: alvo.falsoAlarme,
        distancia: alvo.distancia,
      };
    },

    async alerta(tipo = 'perigo', mensagem = '') {
      verificarCancelamento();
      const tipoNorm = String(tipo || 'perigo').trim();
      const lista = mundo.analisarVisao(8.0);
      const alvo = lista[0];
      const ehFalsoAlarme =
        tipoNorm.toLowerCase().includes('falso') || Boolean(alvo?.falsoAlarme);

      if (alvo) {
        const reg = mundo.objetosMissao.visao.find((v) => v.id === alvo.id);
        if (reg) reg.alertado = true;
      }

      drone.alertasEmitidos.push({
        tipo: tipoNorm,
        falsoAlarme: ehFalsoAlarme,
        alvoId: alvo?.id,
        temperatura: alvo?.temperatura,
      });

      const msgFinal =
        String(mensagem || '').trim() ||
        (ehFalsoAlarme
          ? `Falso alarme identificado${alvo ? ` (${alvo.etiqueta}, ${alvo.temperatura.toFixed(0)}°C)` : ''}.`
          : `Ocorrência detetada${alvo ? `: ${alvo.etiqueta} (${alvo.temperatura.toFixed(0)}°C)` : '.'}`);

      aoDispararAlerta?.({
        tipo: tipoNorm,
        mensagem: msgFinal,
        falsoAlarme: ehFalsoAlarme,
        temperatura: alvo?.temperatura,
        etiqueta: alvo?.etiqueta,
      });

      aoImprimir?.(
        ehFalsoAlarme
          ? `AVISO GRAVE (Falso alarme): ${msgFinal}`
          : `ALERTA [${tipoNorm.toUpperCase()}]: ${msgFinal}`
      );
      aoAtualizarEstado();
    },

    detetar_objetos(raio = 12) {
      return mundo.analisarVisao(Number(raio) || 12).map((o) => ({
        tipo: o.tipo,
        etiqueta: o.etiqueta,
        cor: o.cor,
        distancia: o.distancia,
        temperatura: o.temperatura,
        falso_alarme: o.falsoAlarme,
        x: o.x,
        y: o.y,
        z: o.z,
      }));
    },

    detetar_cor(cor: string) {
      const alvo = String(cor || '').trim().toLowerCase();
      if (!alvo) return false;
      return mundo.analisarVisao(10).some((o) => o.cor.toLowerCase() === alvo);
    },

    temperatura_alvo: () => Number(mundo.obterTemperaturaCentro().toFixed(1)),

    tipo_detetado: () => {
      const lista = mundo.analisarVisao(10);
      return lista[0]?.tipo || 'nenhum';
    },

    contar_objetos: (tipo = 'todos') => {
      const alvo = String(tipo || 'todos').trim().toLowerCase();
      const lista = mundo.analisarVisao(14);
      if (alvo === 'todos' || alvo === '') return lista.length;
      return lista.filter((o) => o.tipo.toLowerCase() === alvo).length;
    },

    async enxame_iniciar(quantidade = 12) {
      verificarCancelamento();
      const total = await mundo.enxame.iniciar(Number(quantidade) || 12);
      aoImprimir?.(`Enxame iniciado com ${total} drones (modelo LOD Viriato).`);
      await api.esperar(0.8);
      aoAtualizarEstado();
    },

    async enxame_formacao(formacao = 'circulo', altura = 4.2, escala = 3.6) {
      verificarCancelamento();
      if (!mundo.enxame.ativo) {
        await mundo.enxame.iniciar(12);
      }
      const aplicada = mundo.enxame.definirFormacao(
        String(formacao || 'circulo'),
        Number(altura) || 4.2,
        Number(escala) || 3.6
      );
      aoImprimir?.(`Formação do enxame: ${aplicada}.`);
      await api.esperar(1.2);
      aoAtualizarEstado();
    },

    async enxame_cor(cor = 'azul') {
      verificarCancelamento();
      const nomeCor = String(cor || 'azul');
      mundo.enxame.definirCor(nomeCor);
      aoImprimir?.(`Cor do enxame alterada para ${nomeCor}.`);
      await api.esperar(0.35);
      aoAtualizarEstado();
    },

    async enxame_mover(dx = 0, dy = 0, dz = 0) {
      verificarCancelamento();
      mundo.enxame.mover(Number(dx) || 0, Number(dy) || 0, Number(dz) || 0);
      await api.esperar(0.9);
      aoAtualizarEstado();
    },

    async enxame_aterrar() {
      verificarCancelamento();
      mundo.enxame.aterrar();
      aoImprimir?.('Enxame a aterrar em segurança.');
      await api.esperar(1.1);
      aoAtualizarEstado();
    },

    x: () => Number(drone.pos.x.toFixed(2)),
    y: () => Number(drone.pos.y.toFixed(2)),
    altitude: () => Number(drone.pos.z.toFixed(2)),
    bateria: () => Number(drone.bateria.toFixed(1)),
    distancia: (direcao = 'frente') => mundo.medirDistancia(direcao),
  };

  return api;
}

const COMANDOS_ASSINCRONOS = new Set([
  'descolar',
  'aterrar',
  'frente',
  'tras',
  'esquerda',
  'direita',
  'subir',
  'descer',
  'rodar_dir',
  'rodar_esq',
  'ir_para',
  'velocidade',
  'esperar',
  'led',
  'inclinar',
  'foto',
  'zoom',
  'camara_termica',
  'inspecionar',
  'alerta',
  'enxame_iniciar',
  'enxame_formacao',
  'enxame_cor',
  'enxame_mover',
  'enxame_aterrar',
]);

export type MotorPython = 'a-preparar' | 'pyodide' | 'js-local';

export interface HooksExecucao {
  aoMudarLinha?: (linha: number) => void;
  aoImprimir?: (texto: string) => void;
  abortSignal?: AbortSignal;
  aoContarComando?: () => void;
  aoMudarMotor?: (motor: MotorPython) => void;
}

export async function executarCodigoPython(
  codigo: string,
  api: ApiDrone,
  hooks: HooksExecucao
): Promise<void> {
  const { aoMudarLinha, aoImprimir, abortSignal, aoContarComando, aoMudarMotor } = hooks;

  const pyodide = await carregarPyodideSePossivel();

  if (pyodide) {
    aoMudarMotor?.('pyodide');
    await _executarComPyodide(pyodide, codigo, api, {
      aoMudarLinha,
      aoImprimir,
      abortSignal,
      aoContarComando,
    });
    return;
  }

  aoMudarMotor?.('js-local');
  aoImprimir?.(
    'Pyodide indisponível ou sem ligação. A executar no interpretador Python local (JS).'
  );
  await _executarComInterpretadorJS(codigo, api, {
    aoMudarLinha,
    aoImprimir,
    abortSignal,
    aoContarComando,
  });
}

async function _executarComPyodide(
  pyodide: PyodideInstance,
  codigo: string,
  api: ApiDrone,
  hooks: HooksExecucao
): Promise<void> {
  const { aoMudarLinha, aoImprimir, abortSignal, aoContarComando } = hooks;

  const envolver =
    <T extends unknown[], R = void>(fn: (...args: T) => Promise<R>) =>
    async (...args: T): Promise<R> => {
      if (abortSignal?.aborted) throw new Error('INTERROMPIDO');
      aoContarComando?.();
      return fn(...args);
    };

  const ponte = {
    descolar: envolver(api.descolar),
    aterrar: envolver(api.aterrar),
    frente: envolver(api.frente),
    tras: envolver(api.tras),
    esquerda: envolver(api.esquerda),
    direita: envolver(api.direita),
    subir: envolver(api.subir),
    descer: envolver(api.descer),
    rodar_dir: envolver(api.rodar_dir),
    rodar_esq: envolver(api.rodar_esq),
    ir_para: envolver(api.ir_para),
    velocidade: envolver(api.velocidade),
    esperar: envolver(api.esperar),
    led: envolver(api.led),
    inclinar: envolver(api.inclinar),
    foto: envolver(api.foto),
    zoom: envolver(api.zoom),
    camara_termica: envolver(api.camara_termica),
    inspecionar: envolver(api.inspecionar),
    alerta: envolver(api.alerta),
    enxame_iniciar: envolver(api.enxame_iniciar),
    enxame_formacao: envolver(api.enxame_formacao),
    enxame_cor: envolver(api.enxame_cor),
    enxame_mover: envolver(api.enxame_mover),
    enxame_aterrar: envolver(api.enxame_aterrar),
    detetar_objetos: api.detetar_objetos,
    detetar_cor: api.detetar_cor,
    temperatura_alvo: api.temperatura_alvo,
    tipo_detetado: api.tipo_detetado,
    contar_objetos: api.contar_objetos,
    x: api.x,
    y: api.y,
    altitude: api.altitude,
    bateria: api.bateria,
    distancia: api.distancia,
    __passo__: async (linha: number) => {
      if (abortSignal?.aborted) throw new Error('INTERROMPIDO');
      aoMudarLinha?.(linha);
    },
    __escrever__: (texto: unknown) => {
      aoImprimir?.(String(texto));
    },
  };

  pyodide.globals.set('__viriato_ponte__', ponte);
  pyodide.globals.set('__viriato_codigo__', codigo);

  const scriptTransformador = `
import ast

_p = __viriato_ponte__

class _DroneProxy:
    def __getattr__(self, nome):
        return getattr(_p, nome)

drone = _DroneProxy()
for _nome in [
    'descolar','aterrar','frente','tras','esquerda','direita','subir','descer',
    'rodar_dir','rodar_esq','ir_para','velocidade','esperar','led','inclinar',
    'foto','zoom','camara_termica','inspecionar','alerta',
    'enxame_iniciar','enxame_formacao','enxame_cor','enxame_mover','enxame_aterrar',
    'detetar_objetos','detetar_cor','temperatura_alvo','tipo_detetado','contar_objetos',
    'x','y','altitude','bateria','distancia'
]:
    globals()[_nome] = getattr(_p, _nome)

def print(*args, **kwargs):
    _p.__escrever__(' '.join(str(a) for a in args))

_async_names = {
    'descolar','aterrar','frente','tras','esquerda','direita','subir','descer',
    'rodar_dir','rodar_esq','ir_para','velocidade','esperar','led','inclinar',
    'foto','zoom','camara_termica','inspecionar','alerta',
    'enxame_iniciar','enxame_formacao','enxame_cor','enxame_mover','enxame_aterrar'
}

_tree = ast.parse(__viriato_codigo__)
for _n in _tree.body:
    if isinstance(_n, ast.FunctionDef):
        _async_names.add(_n.name)

class _AsyncTransformer(ast.NodeTransformer):
    def visit_FunctionDef(self, node):
        self.generic_visit(node)
        novo = ast.AsyncFunctionDef(
            name=node.name,
            args=node.args,
            body=self._instrumentar_bloco(node.body),
            decorator_list=node.decorator_list,
            returns=node.returns,
            type_comment=getattr(node, 'type_comment', None),
        )
        return ast.copy_location(novo, node)

    def visit_For(self, node):
        self.generic_visit(node)
        node.body = self._instrumentar_bloco(node.body)
        node.orelse = self._instrumentar_bloco(node.orelse)
        return node

    def visit_While(self, node):
        self.generic_visit(node)
        node.body = self._instrumentar_bloco(node.body)
        node.orelse = self._instrumentar_bloco(node.orelse)
        return node

    def visit_If(self, node):
        self.generic_visit(node)
        node.body = self._instrumentar_bloco(node.body)
        node.orelse = self._instrumentar_bloco(node.orelse)
        return node

    def visit_Call(self, node):
        self.generic_visit(node)
        eh_async = False
        if isinstance(node.func, ast.Name) and node.func.id in _async_names:
            eh_async = True
        elif (
            isinstance(node.func, ast.Attribute)
            and isinstance(node.func.value, ast.Name)
            and node.func.value.id == 'drone'
            and node.func.attr in _async_names
        ):
            eh_async = True
        if eh_async:
            return ast.copy_location(ast.Await(value=node), node)
        return node

    def _instrumentar_bloco(self, stmts):
        res = []
        for s in stmts:
            linha = getattr(s, 'lineno', 1)
            passo = ast.Expr(
                value=ast.Await(
                    value=ast.Call(
                        func=ast.Attribute(
                            value=ast.Name(id='__viriato_ponte__', ctx=ast.Load()),
                            attr='__passo__',
                            ctx=ast.Load(),
                        ),
                        args=[ast.Constant(value=linha)],
                        keywords=[],
                    )
                )
            )
            res.append(ast.copy_location(passo, s))
            res.append(s)
        return res

_t = _AsyncTransformer()
_tree = _t.visit(_tree)
_corpo_main = _t._instrumentar_bloco(_tree.body)
if not _corpo_main:
    _corpo_main = [ast.Pass()]

_func_main = ast.AsyncFunctionDef(
    name='__viriato_main__',
    args=ast.arguments(posonlyargs=[], args=[], kwonlyargs=[], kw_defaults=[], defaults=[]),
    body=_corpo_main,
    decorator_list=[],
)
_mod = ast.Module(body=[_func_main], type_ignores=[])
ast.fix_missing_locations(_mod)
exec(compile(_mod, '<codigo_aluno>', 'exec'), globals())
await __viriato_main__()
`;

  await pyodide.runPythonAsync(scriptTransformador);
}

interface InstrucaoRaw {
  numeroLinha: number;
  indent: number;
  texto: string;
}

type NoAST =
  | { tipo: 'bloco'; cabecalho: string; corpo: NoAST[]; linha: number }
  | { tipo: 'simples'; texto: string; linha: number };

async function _executarComInterpretadorJS(
  codigo: string,
  api: ApiDrone,
  hooks: HooksExecucao
): Promise<void> {
  const { aoMudarLinha, aoImprimir, abortSignal, aoContarComando } = hooks;
  const linhasBrutas = codigo.replace(/\r\n/g, '\n').split('\n');

  const instrucoes: InstrucaoRaw[] = [];
  linhasBrutas.forEach((raw, idx) => {
    const semComentario = raw.replace(/#.*$/, '');
    if (!semComentario.trim()) return;
    const indent = (semComentario.match(/^(\s*)/)?.[1] || '').replace(/\t/g, '    ').length;
    instrucoes.push({
      numeroLinha: idx + 1,
      indent,
      texto: semComentario.trim(),
    });
  });

  function construirArvore(inicio: number, indentMin: number): { nos: NoAST[]; proximo: number } {
    const nos: NoAST[] = [];
    let i = inicio;
    while (i < instrucoes.length) {
      const atual = instrucoes[i];
      if (atual.indent < indentMin) break;

      if (atual.texto.endsWith(':')) {
        const cabecalho = atual.texto.slice(0, -1).trim();
        const filho = construirArvore(i + 1, atual.indent + 1);
        nos.push({ tipo: 'bloco', cabecalho, corpo: filho.nos, linha: atual.numeroLinha });
        i = filho.proximo;
      } else {
        nos.push({ tipo: 'simples', texto: atual.texto, linha: atual.numeroLinha });
        i += 1;
      }
    }
    return { nos, proximo: i };
  }

  const arvore = construirArvore(0, 0).nos;
  const escopoGlobal: Record<string, unknown> = {};
  const funcoesUsuario: Record<string, { params: string[]; corpo: NoAST[] }> = {};

  function traduzirExpressao(expr: string): string {
    let e = expr.trim();
    e = e.replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/\bNone\b/g, 'null');
    e = e.replace(/\band\b/g, '&&').replace(/\bor\b/g, '||').replace(/\bnot\s+/g, '!');
    return e;
  }

  async function avaliar(expr: string, escopo: Record<string, unknown>): Promise<unknown> {
    const traduzida = traduzirExpressao(expr);
    const nomes = Object.keys(escopo);
    const valores = Object.values(escopo);

    const helpers = {
      drone: api,
      x: api.x,
      y: api.y,
      altitude: api.altitude,
      bateria: api.bateria,
      distancia: api.distancia,
      detetar_objetos: api.detetar_objetos,
      detetar_cor: api.detetar_cor,
      temperatura_alvo: api.temperatura_alvo,
      tipo_detetado: api.tipo_detetado,
      contar_objetos: api.contar_objetos,
      range: (a: number, b?: number, c = 1) => {
        const ini = b === undefined ? 0 : a;
        const fim = b === undefined ? a : b;
        const lista: number[] = [];
        for (let k = ini; c > 0 ? k < fim : k > fim; k += c) lista.push(k);
        return lista;
      },
      abs: Math.abs,
      round: Math.round,
      min: Math.min,
      max: Math.max,
    };

    const chaves = [...Object.keys(helpers), ...nomes];
    const args = [...Object.values(helpers), ...valores];
    const fn = new Function(...chaves, `return (${traduzida});`);
    return fn(...args);
  }

  async function chamarFuncao(
    nome: string,
    argsBrutos: string,
    escopo: Record<string, unknown>
  ): Promise<unknown> {
    const nomeLimpo = nome.startsWith('drone.') ? nome.slice(6) : nome;
    const args: unknown[] = [];
    if (argsBrutos.trim()) {
      const partes = argsBrutos.split(',');
      for (const p of partes) {
        args.push(await avaliar(p, escopo));
      }
    }

    if (nomeLimpo === 'print') {
      aoImprimir?.(args.join(' '));
      return undefined;
    }

    if (COMANDOS_ASSINCRONOS.has(nomeLimpo)) {
      aoContarComando?.();
      const metodo = (api as unknown as Record<string, (...a: unknown[]) => Promise<void>>)[
        nomeLimpo
      ];
      return await metodo(...args);
    }

    const metodoSync = (api as unknown as Record<string, unknown>)[nomeLimpo];
    if (typeof metodoSync === 'function') {
      return (metodoSync as (...a: unknown[]) => unknown)(...args);
    }

    if (funcoesUsuario[nomeLimpo]) {
      const def = funcoesUsuario[nomeLimpo];
      const escopoLocal: Record<string, unknown> = { ...escopo };
      def.params.forEach((p, idx) => {
        escopoLocal[p] = args[idx];
      });
      return await executarLista(def.corpo, escopoLocal);
    }

    throw new Error(`Comando desconhecido: ${nome}`);
  }

  async function executarLista(lista: NoAST[], escopo: Record<string, unknown>): Promise<unknown> {
    for (let idx = 0; idx < lista.length; idx++) {
      if (abortSignal?.aborted) throw new Error('INTERROMPIDO');
      const no = lista[idx];
      aoMudarLinha?.(no.linha);

      if (no.tipo === 'simples') {
        const txt = no.texto;
        if (txt === 'pass') continue;
        if (txt.startsWith('return ')) {
          return await avaliar(txt.slice(7), escopo);
        }

        const matchAtrib = txt.match(/^([a-zA-Z_]\w*)\s*([+\-*/]?=)\s*(.+)$/);
        if (matchAtrib) {
          const [, varNome, op, expr] = matchAtrib;
          const val = await avaliar(expr, escopo);
          if (op === '=') escopo[varNome] = val;
          else if (op === '+=') escopo[varNome] = (Number(escopo[varNome]) || 0) + Number(val);
          else if (op === '-=') escopo[varNome] = (Number(escopo[varNome]) || 0) - Number(val);
          else if (op === '*=') escopo[varNome] = (Number(escopo[varNome]) || 0) * Number(val);
          else if (op === '/=') escopo[varNome] = (Number(escopo[varNome]) || 0) / Number(val);
          continue;
        }

        const matchChamada = txt.match(/^([\w.]+)\((.*)\)$/);
        if (matchChamada) {
          await chamarFuncao(matchChamada[1], matchChamada[2], escopo);
          continue;
        }

        throw new Error(`Linha ${no.linha}: instrução não reconhecida "${txt}"`);
      }

      if (no.tipo === 'bloco') {
        const cab = no.cabecalho;

        if (cab.startsWith('def ')) {
          const m = cab.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)$/);
          if (!m) throw new Error(`Linha ${no.linha}: definição de função inválida.`);
          const params = m[2]
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
          funcoesUsuario[m[1]] = { params, corpo: no.corpo };
        } else if (cab.startsWith('for ')) {
          const m = cab.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+)$/);
          if (!m) throw new Error(`Linha ${no.linha}: ciclo for inválido.`);
          const iteravel = (await avaliar(m[2], escopo)) as Iterable<unknown>;
          for (const item of iteravel) {
            if (abortSignal?.aborted) throw new Error('INTERROMPIDO');
            escopo[m[1]] = item;
            await executarLista(no.corpo, escopo);
          }
        } else if (cab.startsWith('while ')) {
          const cond = cab.slice(6);
          let guard = 0;
          while (await avaliar(cond, escopo)) {
            if (abortSignal?.aborted) throw new Error('INTERROMPIDO');
            if (++guard > 500) throw new Error('Ciclo while excedeu 500 iterações.');
            await executarLista(no.corpo, escopo);
          }
        } else if (cab.startsWith('if ')) {
          let executado = false;
          if (await avaliar(cab.slice(3), escopo)) {
            await executarLista(no.corpo, escopo);
            executado = true;
          }
          while (
            idx + 1 < lista.length &&
            lista[idx + 1].tipo === 'bloco' &&
            ((lista[idx + 1] as { cabecalho: string }).cabecalho.startsWith('elif ') ||
              (lista[idx + 1] as { cabecalho: string }).cabecalho === 'else')
          ) {
            idx += 1;
            const ramo = lista[idx] as { tipo: 'bloco'; cabecalho: string; corpo: NoAST[] };
            if (!executado) {
              if (ramo.cabecalho === 'else' || (await avaliar(ramo.cabecalho.slice(5), escopo))) {
                await executarLista(ramo.corpo, escopo);
                executado = true;
              }
            }
          }
        }
      }
    }
    return undefined;
  }

  await executarLista(arvore, escopoGlobal);
}
