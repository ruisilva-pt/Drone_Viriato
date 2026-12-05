import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Square,
  RotateCcw,
  Volume2,
  VolumeX,
  ChevronLeft,
  Type,
  Trophy,
  AlertTriangle,
  UserCheck,
  Trash2,
  Cpu,
  X,
  Award,
  GraduationCap,
  Hand,
} from 'lucide-react';

import { LogoViriato } from './components/LogoViriato';
import { EcraArranque } from './components/EcraArranque';
import {
  EditorBlocos,
  converterBlocosParaPreEscolar,
  converterPythonParaBlocos,
} from './components/EditorBlocos';
import { EditorPython } from './components/EditorPython';
import { CamaraDrone } from './components/CamaraDrone';
import { PainelTelemetria, TelemetriaDrone } from './components/PainelTelemetria';
import { ControlosManuais, AcaoManual } from './components/ControlosManuais';
import { AcoesGestosMap, ControloGestosWebcam } from './components/ControloGestosWebcam';
import { TutorArgos } from './components/TutorArgos';
import { ModalConsentimento } from './components/ModalConsentimento';
import { ModalReportarProfessor } from './components/ModalReportarProfessor';
import { ModalProgressoMedalhas } from './components/ModalProgressoMedalhas';
import { ModalModoProfessor } from './components/ModalModoProfessor';
import { DadosImpressaoA4, FolhaImpressaoA4 } from './components/DocumentosImpressaoA4';
import { JanelaAlerta } from './components/JanelaAlerta';
import { Rodape } from './components/Rodape';

import { gestorAudio } from './audio';
import { DroneSimulado } from './drone';
import { detectarDispositivoFraco, Mundo3D } from './mundo';
import { EstadoRossio } from './rossio';
import { EstadoVerificacao, MISSOES_FASE_1 } from './missoes';
import { criarApiDrone, EventoAlerta, executarCodigoPython, MotorPython } from './api';
import {
  avaliarMedalhas,
  EstadoProgresso,
  obterEstadoInicial,
  guardarEstado,
  obterNivelPorId,
} from './progresso';
import {
  calcularHashCodigo,
  DefinicoesProfessor,
  guardarTesteSolucao,
  obterDefinicoesProfessor,
  obterTestesSolucoes,
  obterTurma,
  RegistoAlunoTurma,
  ResultadoTesteSolucao,
  sincronizarAlunoNaTurma,
} from './professor';
import { SOLUCOES_PROFESSOR } from './solucoesProfessor';

export default function App() {
  const [progresso, setProgresso] = useState<EstadoProgresso>(() => obterEstadoInicial());
  const [noArranque, setNoArranque] = useState(true);
  const [missaoIdx, setMissaoIdx] = useState(0);

  const missaoAtual = MISSOES_FASE_1[missaoIdx];
  const nivelAtual = obterNivelPorId(progresso.nivelId);

  const [codigoPython, setCodigoPython] = useState('');
  const [revisaoBlocos, setRevisaoBlocos] = useState(0);
  const [aExecutar, setAExecutar] = useState(false);
  const [linhaAtiva, setLinhaAtiva] = useState<number | null>(null);
  const [motorPython, setMotorPython] = useState<MotorPython>('a-preparar');
  const [consola, setConsola] = useState<string[]>([]);
  const [argosAberto, setArgosAberto] = useState(false);
  const [consentimentoAberto, setConsentimentoAberto] = useState(false);
  const [reportarAberto, setReportarAberto] = useState(false);
  const [progressoAberto, setProgressoAberto] = useState(false);
  const [professorAberto, setProfessorAberto] = useState(false);
  const [professorDesbloqueado, setProfessorDesbloqueado] = useState(false);
  const [tokenProfessor, setTokenProfessor] = useState<string | null>(null);
  const [definicoesProf, setDefinicoesProf] = useState<DefinicoesProfessor>(() =>
    obterDefinicoesProfessor()
  );
  const [turmaProf, setTurmaProf] = useState<RegistoAlunoTurma[]>(() => obterTurma());
  const [testesSolucoes, setTestesSolucoes] = useState<Record<string, ResultadoTesteSolucao>>(() =>
    obterTestesSolucoes()
  );
  const [aTestarSolucaoId, setATestarSolucaoId] = useState<string | null>(null);
  const [progressoTesteLote, setProgressoTesteLote] = useState<{
    atual: number;
    total: number;
  } | null>(null);
  const [documentoImpressao, setDocumentoImpressao] = useState<DadosImpressaoA4 | null>(null);
  const [alertaAtivo, setAlertaAtivo] = useState<EventoAlerta | null>(null);
  const [modoSimplificado, setModoSimplificado] = useState<boolean>(
    () => detectarDispositivoFraco(false).fraco
  );
  const [avisoDispositivoFraco, setAvisoDispositivoFraco] = useState<string | null>(() => {
    const det = detectarDispositivoFraco(false);
    return det.fraco ? det.motivo || 'Dispositivo com recursos limitados detetado.' : null;
  });
  const [estadoRossio, setEstadoRossio] = useState<EstadoRossio>({
    aCarregar: false,
    progresso: 0,
    mensagem: '',
    fonte: 'nenhuma',
    totalColisores: 0,
  });

  const [telemetria, setTelemetria] = useState<TelemetriaDrone>({
    x: 0,
    y: 0,
    altitude: 0,
    velocidade: 0,
    bateria: 100,
    emVoo: false,
    inclinacao: 0,
    zoom: 1,
    modoTermico: false,
    enxameQtd: 0,
  });

  const [estadoTarefas, setEstadoTarefas] = useState<boolean[]>([false, false, false]);
  const [missaoConcluidaMsg, setMissaoConcluidaMsg] = useState<string | null>(null);

  const [velocidadeManual, setVelocidadeManual] = useState(4);
  const [gestosAtivos, setGestosAtivos] = useState(false);
  const acoesManuaisRef = useRef<Record<AcaoManual, boolean>>({
    frente: false,
    tras: false,
    esquerda: false,
    direita: false,
    subir: false,
    descer: false,
    rodar_esq: false,
    rodar_dir: false,
  });
  const acoesGestosRef = useRef<Record<AcaoManual, boolean>>({
    frente: false,
    tras: false,
    esquerda: false,
    direita: false,
    subir: false,
    descer: false,
    rodar_esq: false,
    rodar_dir: false,
  });
  const contentor3DRef = useRef<HTMLDivElement | null>(null);
  const droneRef = useRef<DroneSimulado | null>(null);
  const mundoRef = useRef<Mundo3D | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const estadoVerifRef = useRef<EstadoVerificacao | null>(null);
  const comandosCountRef = useRef(0);
  const modoSimplificadoRef = useRef(modoSimplificado);
  modoSimplificadoRef.current = modoSimplificado;
  const missaoAtualRef = useRef(missaoAtual);
  missaoAtualRef.current = missaoAtual;
  const solucaoEmTesteVivoRef = useRef<{
    missaoId: string;
    hashCodigo: string;
    inicioMs: number;
  } | null>(null);

  // Aplicar escala de texto acessível, áudio e sincronizar aluno na turma
  useEffect(() => {
    document.documentElement.style.setProperty('--escala-texto', String(progresso.escalaTexto || 1));
    gestorAudio.definirSomAtivo(progresso.somAtivo);
    guardarEstado(progresso);
    setTurmaProf(sincronizarAlunoNaTurma(progresso));
  }, [progresso]);

  const guardadoMissao = progresso.missoes[missaoAtual.id];
  const estadoBlocosParaEditor =
    nivelAtual.id === 'pre-escolar'
      ? guardadoMissao?.estadoBlocosPre ?? converterBlocosParaPreEscolar(missaoAtual.blocosIniciais)
      : guardadoMissao?.estadoBlocos ?? missaoAtual.blocosIniciais;

  // Carregar código Python guardado para a missão ativa
  useEffect(() => {
    const guardado = progresso.missoes[missaoAtual.id];
    setCodigoPython(guardado?.codigoPython ?? missaoAtual.codigoInicialPython);
    setMissaoConcluidaMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missaoAtual.id, nivelAtual.id]);

  const adicionarConsola = useCallback((texto: string) => {
    setConsola((prev) => [...prev.slice(-18), texto]);
  }, []);

  const atualizarTelemetriaEVerificar = useCallback(() => {
    const drone = droneRef.current;
    const mundo = mundoRef.current;
    const missao = missaoAtualRef.current;
    if (!drone || !mundo) return;

    setTelemetria({
      x: drone.pos.x,
      y: drone.pos.y,
      altitude: drone.pos.z,
      velocidade: drone.velocidadeAtual,
      bateria: drone.bateria,
      emVoo: drone.emVoo,
      inclinacao: drone.inclinacaoCamara,
      zoom: drone.fatorZoom,
      modoTermico: drone.modoTermico,
      enxameQtd: mundo.enxame.quantidade,
    });

    if (!estadoVerifRef.current) return;

    const res = missao.verificar(
      drone,
      mundo.objetosMissao,
      estadoVerifRef.current,
      comandosCountRef.current,
      () => gestorAudio.tocarEstrela(),
      {
        quantidade: mundo.enxame.quantidade,
        formacoesExecutadas: mundo.enxame.formacoesExecutadas,
        coresUsadas: mundo.enxame.coresUsadas,
        ativo: mundo.enxame.ativo,
      }
    );
    setEstadoTarefas(res.concluidas);

    if (res.terminada && !estadoVerifRef.current._celebrada) {
      estadoVerifRef.current._celebrada = true;
      gestorAudio.tocarTarefa();
      setMissaoConcluidaMsg(
        `Missão "${missao.titulo}" concluída com ${res.estrelas} estrela(s)!`
      );
      const vivo = solucaoEmTesteVivoRef.current;
      if (vivo && vivo.missaoId === missao.id) {
        setTestesSolucoes(
          guardarTesteSolucao({
            missaoId: missao.id,
            testada: true,
            aprovada: true,
            estrelas: res.estrelas,
            duracaoMs: Math.round(performance.now() - vivo.inicioMs),
            motor: motorPython,
            testadaEm: new Date().toISOString(),
            hashCodigo: vivo.hashCodigo,
          })
        );
        solucaoEmTesteVivoRef.current = null;
      }
      setProgresso((prev) => {
        const ant = prev.missoes[missao.id] || {};
        const melhoresEstrelas = Math.max(ant.estrelas || 0, res.estrelas);
        const ganhoXp = ant.concluida ? 0 : res.estrelas * 50;
        return {
          ...prev,
          xp: prev.xp + ganhoXp,
          missoes: {
            ...prev.missoes,
            [missao.id]: {
              ...ant,
              estrelas: melhoresEstrelas,
              concluida: true,
              tentativas: (ant.tentativas || 0) + 1,
            },
          },
        };
      });
    }
  }, [motorPython]);

  const reporSimulacao = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setAExecutar(false);
    setLinhaAtiva(null);
    setAlertaAtivo(null);
    gestorAudio.silenciarHelices();
    gestorAudio.pararSirene();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    const missao = missaoAtualRef.current;
    if (droneRef.current && mundoRef.current) {
      droneRef.current.repor();
      mundoRef.current.carregarObjetosMissao(missao.objetos);
      estadoVerifRef.current = missao.criarEstadoVerificacao();
      comandosCountRef.current = 0;
      setMissaoConcluidaMsg(null);
      setEstadoTarefas([false, false, false]);
      atualizarTelemetriaEVerificar();
    }
  }, [atualizarTelemetriaEVerificar]);

  // Inicializar mundo 3D ao sair do ecrã de arranque
  useEffect(() => {
    if (noArranque || !contentor3DRef.current) return;

    const drone = new DroneSimulado();
    const mundo = new Mundo3D(contentor3DRef.current, drone, {
      modoSimplificado: modoSimplificadoRef.current,
      aoEstadoRossio: setEstadoRossio,
      aoDetetarDispositivoFraco: (motivo) => setAvisoDispositivoFraco(motivo),
    });
    droneRef.current = drone;
    mundoRef.current = mundo;

    if (mundo.isSoftwareGl) {
      setModoSimplificado(true);
      setAvisoDispositivoFraco('Renderização gráfica por software detetada (WebGL lento).');
    }

    return () => {
      gestorAudio.silenciarHelices();
      mundo.destruir();
      droneRef.current = null;
      mundoRef.current = null;
    };
  }, [noArranque]);

  // Sincronizar Versão Simplificada com o motor 3D sem recriar a cena
  useEffect(() => {
    mundoRef.current?.definirModoSimplificado(modoSimplificado);
  }, [modoSimplificado]);

  // Preparar objetos 3D quando muda a missão ou entra no simulador
  useEffect(() => {
    if (noArranque || !mundoRef.current || !droneRef.current) return;
    reporSimulacao();
  }, [missaoAtual.id, noArranque, reporSimulacao]);

  const definirAcaoManual = useCallback((acao: AcaoManual, ativo: boolean) => {
    acoesManuaisRef.current[acao] = ativo;
  }, []);

  const alternarVooManual = useCallback(() => {
    const drone = droneRef.current;
    if (!drone || aExecutar) return;

    if (!drone.emVoo) {
      drone.emVoo = true;
      drone.pos.z = Math.max(1.5, drone.pos.z);
      drone.velocidadeAlvo = velocidadeManual;
      gestorAudio.atualizarHelices(0, true);
    } else {
      drone.pos.z = 0;
      drone.emVoo = false;
      drone.velocidadeAtual = 0;
      drone.inclinacaoVisual = { pitch: 0, roll: 0 };
      gestorAudio.silenciarHelices();
    }
    atualizarTelemetriaEVerificar();
  }, [aExecutar, atualizarTelemetriaEVerificar, velocidadeManual]);

  const atualizarAcoesGestos = useCallback((acoes: AcoesGestosMap) => {
    const g = acoesGestosRef.current;
    g.frente = Boolean(acoes.frente);
    g.tras = Boolean(acoes.tras);
    g.esquerda = Boolean(acoes.esquerda);
    g.direita = Boolean(acoes.direita);
    g.subir = Boolean(acoes.subir);
    g.descer = Boolean(acoes.descer);
    g.rodar_esq = Boolean(acoes.rodar_esq);
    g.rodar_dir = Boolean(acoes.rodar_dir);
  }, []);

  const descolarPorGesto = useCallback(() => {
    const drone = droneRef.current;
    if (!drone || aExecutar || drone.emVoo) return;
    drone.emVoo = true;
    drone.pos.z = Math.max(1.5, drone.pos.z);
    drone.velocidadeAlvo = velocidadeManual;
    gestorAudio.atualizarHelices(0, true);
    atualizarTelemetriaEVerificar();
  }, [aExecutar, atualizarTelemetriaEVerificar, velocidadeManual]);

  // Pilotagem manual em direto (teclado + botões no Voo Livre, e gestos da mão por webcam)
  useEffect(() => {
    const podePilotarManual = missaoAtual.modoLivre || gestosAtivos;
    if (noArranque || !podePilotarManual || aExecutar) {
      (Object.keys(acoesManuaisRef.current) as AcaoManual[]).forEach((k) => {
        acoesManuaisRef.current[k] = false;
        acoesGestosRef.current[k] = false;
      });
      return;
    }

    const mapaTeclas: Record<string, AcaoManual> = {
      KeyW: 'frente',
      ArrowUp: 'frente',
      KeyS: 'tras',
      ArrowDown: 'tras',
      KeyA: 'esquerda',
      KeyD: 'direita',
      KeyQ: 'rodar_esq',
      ArrowLeft: 'rodar_esq',
      KeyE: 'rodar_dir',
      ArrowRight: 'rodar_dir',
      Space: 'subir',
      KeyR: 'subir',
      ShiftLeft: 'descer',
      ShiftRight: 'descer',
      KeyF: 'descer',
    };

    const estaEmCampoTexto = (alvo: EventTarget | null) => {
      if (!(alvo instanceof HTMLElement)) return false;
      const tag = alvo.tagName;
      return tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || alvo.isContentEditable;
    };

    const aoPremir = (e: KeyboardEvent) => {
      if (!missaoAtual.modoLivre || estaEmCampoTexto(e.target)) return;
      if (e.code === 'KeyV' && !e.repeat) {
        e.preventDefault();
        alternarVooManual();
        return;
      }
      const acao = mapaTeclas[e.code];
      if (acao) {
        e.preventDefault();
        acoesManuaisRef.current[acao] = true;
      }
    };

    const aoSoltar = (e: KeyboardEvent) => {
      const acao = mapaTeclas[e.code];
      if (acao) {
        acoesManuaisRef.current[acao] = false;
      }
    };

    window.addEventListener('keydown', aoPremir);
    window.addEventListener('keyup', aoSoltar);

    let rafId = 0;
    let ultimo = performance.now();
    let ultimoSyncUi = 0;

    const cicloManual = (agora: number) => {
      rafId = requestAnimationFrame(cicloManual);
      const dt = Math.min(0.05, Math.max(0.001, (agora - ultimo) / 1000));
      ultimo = agora;

      const drone = droneRef.current;
      if (!drone) return;

      const a = acoesManuaisRef.current;
      const g = acoesGestosRef.current;
      const frenteAtivo = a.frente || g.frente;
      const trasAtivo = a.tras || g.tras;
      const dirAtivo = a.direita || g.direita;
      const esqAtivo = a.esquerda || g.esquerda;
      const subirAtivo = a.subir || g.subir;
      const descerAtivo = a.descer || g.descer;
      const rodarDirAtivo = a.rodar_dir || g.rodar_dir;
      const rodarEsqAtivo = a.rodar_esq || g.rodar_esq;

      const eixoFrente = (frenteAtivo ? 1 : 0) - (trasAtivo ? 1 : 0);
      const eixoDir = (dirAtivo ? 1 : 0) - (esqAtivo ? 1 : 0);
      const eixoVert = (subirAtivo ? 1 : 0) - (descerAtivo ? 1 : 0);
      const eixoYaw = (rodarDirAtivo ? 1 : 0) - (rodarEsqAtivo ? 1 : 0);

      const haEntrada = eixoFrente !== 0 || eixoDir !== 0 || eixoVert !== 0 || eixoYaw !== 0;

      if (haEntrada) {
        if (!drone.emVoo && (eixoVert > 0 || eixoFrente !== 0 || eixoDir !== 0)) {
          drone.emVoo = true;
          if (drone.pos.z < 0.4) drone.pos.z = 0.4;
        }

        const vel = Math.max(1, Math.min(12, velocidadeManual));
        drone.velocidadeAlvo = vel;

        if (eixoYaw !== 0) {
          drone.guinadaRad += eixoYaw * 2.2 * dt;
        }

        if (drone.emVoo) {
          const magHoriz = Math.hypot(eixoFrente, eixoDir);
          const normF = magHoriz > 0 ? eixoFrente / magHoriz : 0;
          const normD = magHoriz > 0 ? eixoDir / magHoriz : 0;

          const dx = (Math.sin(drone.guinadaRad) * normF + Math.cos(drone.guinadaRad) * normD) * vel * dt;
          const dy = (Math.cos(drone.guinadaRad) * normF - Math.sin(drone.guinadaRad) * normD) * vel * dt;
          const dz = eixoVert * Math.min(6, vel * 0.75) * dt;

          drone.pos.x = Math.max(-14.5, Math.min(14.5, drone.pos.x + dx));
          drone.pos.y = Math.max(-14.5, Math.min(14.5, drone.pos.y + dy));
          drone.pos.z = Math.max(0, Math.min(16, drone.pos.z + dz));

          if (drone.pos.z <= 0.02 && eixoVert < 0) {
            drone.pos.z = 0;
            drone.emVoo = false;
            drone.velocidadeAtual = 0;
            gestorAudio.silenciarHelices();
          } else {
            const velMov = magHoriz > 0 || eixoVert !== 0 ? vel : 0.4;
            drone.velocidadeAtual = velMov;
            gestorAudio.atualizarHelices(velMov, drone.emVoo);
          }

          drone.inclinacaoVisual.pitch = -normF * 0.16;
          drone.inclinacaoVisual.roll = -normD * 0.16;
        }

        if (agora - ultimoSyncUi > 50) {
          ultimoSyncUi = agora;
          atualizarTelemetriaEVerificar();
        }
      } else if (
        drone.velocidadeAtual !== 0 ||
        Math.abs(drone.inclinacaoVisual.pitch) > 0.002 ||
        Math.abs(drone.inclinacaoVisual.roll) > 0.002
      ) {
        drone.velocidadeAtual = 0;
        drone.inclinacaoVisual.pitch *= 0.8;
        drone.inclinacaoVisual.roll *= 0.8;
        if (Math.abs(drone.inclinacaoVisual.pitch) <= 0.002) drone.inclinacaoVisual.pitch = 0;
        if (Math.abs(drone.inclinacaoVisual.roll) <= 0.002) drone.inclinacaoVisual.roll = 0;
        gestorAudio.atualizarHelices(0, drone.emVoo);
        atualizarTelemetriaEVerificar();
      }
    };

    rafId = requestAnimationFrame(cicloManual);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', aoPremir);
      window.removeEventListener('keyup', aoSoltar);
    };
  }, [
    noArranque,
    missaoAtual.modoLivre,
    gestosAtivos,
    aExecutar,
    velocidadeManual,
    alternarVooManual,
    atualizarTelemetriaEVerificar,
  ]);

  const guardarCodigoNoProgresso = useCallback(
    (novoPython?: string, novoBlocos?: Record<string, unknown>) => {
      const ehPre = nivelAtual.id === 'pre-escolar';
      setProgresso((prev) => ({
        ...prev,
        missoes: {
          ...prev.missoes,
          [missaoAtual.id]: {
            ...(prev.missoes[missaoAtual.id] || {}),
            codigoPython: novoPython ?? prev.missoes[missaoAtual.id]?.codigoPython,
            estadoBlocos: !ehPre
              ? novoBlocos ?? prev.missoes[missaoAtual.id]?.estadoBlocos
              : prev.missoes[missaoAtual.id]?.estadoBlocos,
            estadoBlocosPre: ehPre
              ? novoBlocos ?? prev.missoes[missaoAtual.id]?.estadoBlocosPre
              : prev.missoes[missaoAtual.id]?.estadoBlocosPre,
          },
        },
      }));
    },
    [missaoAtual.id, nivelAtual.id]
  );

  async function executarPrograma() {
    if (!droneRef.current || !mundoRef.current || aExecutar) return;
    reporSimulacao();

    const controlador = new AbortController();
    abortRef.current = controlador;
    setAExecutar(true);
    setConsola([]);

    const api = criarApiDrone(droneRef.current, mundoRef.current, {
      abortSignal: controlador.signal,
      aoAtualizarEstado: atualizarTelemetriaEVerificar,
      aoImprimir: adicionarConsola,
      aoDispararAlerta: (alerta) => setAlertaAtivo(alerta),
      aoFotografar: () => {
        const canvas = document.querySelector<HTMLCanvasElement>(
          'canvas[aria-label*="câmara"]'
        );
        if (canvas) {
          const link = document.createElement('a');
          link.download = `foto-${missaoAtual.id}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
        }
      },
    });

    try {
      await executarCodigoPython(codigoPython, api, {
        abortSignal: controlador.signal,
        aoMudarLinha: (l) => setLinhaAtiva(l),
        aoImprimir: adicionarConsola,
        aoContarComando: () => {
          comandosCountRef.current += 1;
        },
        aoMudarMotor: setMotorPython,
      });
      atualizarTelemetriaEVerificar();
    } catch (erro: unknown) {
      const msg = erro instanceof Error ? erro.message : String(erro);
      if (!msg.includes('INTERROMPIDO')) {
        adicionarConsola(`Erro: ${msg}`);
        gestorAudio.tocarColisao();
      }
    } finally {
      setAExecutar(false);
      setLinhaAtiva(null);
      if (!droneRef.current?.emVoo) {
        gestorAudio.silenciarHelices();
      }
    }
  }

  function pararExecucao() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    setAExecutar(false);
    setLinhaAtiva(null);
    setAlertaAtivo(null);
    gestorAudio.silenciarHelices();
    gestorAudio.pararSirene();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  const idsRossio = ['missao-19', 'missao-20', 'missao-21', 'missao-22'];
  const rossioConcluidas = idsRossio.filter((id) => progresso.missoes[id]?.concluida).length;
  const rossioPctMissoes = Math.round((rossioConcluidas / idsRossio.length) * 100);
  const emCenarioRossio = missaoAtual.cenario === 'rossio';
  const emCenarioEspetaculo = missaoAtual.cenario === 'espetaculo';

  const nomeConsentido =
    progresso.consentimentoNome && progresso.nomeAluno ? progresso.nomeAluno : undefined;
  const identificacaoAluno = nomeConsentido
    ? `${nomeConsentido} (${progresso.codigoAluno})`
    : progresso.codigoAluno;

  const guardarNomeConsentido = (novoNome: string) => {
    setProgresso((p) => ({
      ...p,
      nomeAluno: novoNome,
      consentimentoNome: true,
    }));
  };

  const apagarNomeConsentido = () => {
    setProgresso((p) => ({
      ...p,
      nomeAluno: undefined,
      consentimentoNome: false,
    }));
  };

  const imprimirDocumentoA4 = useCallback((dados: DadosImpressaoA4) => {
    setDocumentoImpressao(dados);
    window.setTimeout(() => {
      window.print();
    }, 80);
  }, []);

  const executarTesteRealSolucao = useCallback(
    async (
      missaoId: string,
      codigo: string,
      mundoExistente?: Mundo3D,
      droneExistente?: DroneSimulado
    ): Promise<ResultadoTesteSolucao> => {
      const missao = MISSOES_FASE_1.find((m) => m.id === missaoId);
      const hashCodigo = calcularHashCodigo(codigo);
      if (!missao) {
        return {
          missaoId,
          testada: true,
          aprovada: false,
          estrelas: 0,
          duracaoMs: 0,
          motor: 'js-fallback',
          testadaEm: new Date().toISOString(),
          hashCodigo,
          erro: 'Missão não encontrada.',
        };
      }

      let divTemp: HTMLDivElement | null = null;
      let mundoTemp: Mundo3D | null = null;
      const drone = droneExistente || new DroneSimulado();
      let mundo = mundoExistente || null;

      if (!mundo) {
        divTemp = document.createElement('div');
        divTemp.style.cssText =
          'position:fixed;left:-9999px;top:0;width:320px;height:240px;pointer-events:none;';
        document.body.appendChild(divTemp);
        mundoTemp = new Mundo3D(divTemp, drone, { modoSimplificado: true });
        mundo = mundoTemp;
      }

      const inicio = performance.now();
      let motorUsado = 'js-fallback';
      let cmds = 0;

      try {
        drone.repor();
        mundo.carregarObjetosMissao(missao.objetos);
        if (missao.objetos.cenario === 'rossio') {
          await mundo.carregarCenarioRossio();
        }
        const estadoTeste = missao.criarEstadoVerificacao();
        let ultimoResultado = missao.verificar(drone, mundo.objetosMissao, estadoTeste, 0);

        const verificarPasso = () => {
          ultimoResultado = missao.verificar(
            drone,
            mundo!.objetosMissao,
            estadoTeste,
            cmds,
            undefined,
            {
              quantidade: mundo!.enxame.quantidade,
              formacoesExecutadas: mundo!.enxame.formacoesExecutadas,
              coresUsadas: mundo!.enxame.coresUsadas,
              ativo: mundo!.enxame.ativo,
            }
          );
        };

        const api = criarApiDrone(drone, mundo, {
          aoAtualizarEstado: verificarPasso,
          multiplicadorTempo: 16,
          modoSilencioso: true,
        });

        await executarCodigoPython(codigo, api, {
          aoMudarLinha: () => {},
          aoImprimir: () => {},
          aoContarComando: () => {
            cmds += 1;
          },
          aoMudarMotor: (m) => {
            motorUsado = m;
          },
        });
        verificarPasso();

        const resultado: ResultadoTesteSolucao = {
          missaoId,
          testada: true,
          aprovada: Boolean(ultimoResultado.terminada && !drone.colidiu),
          estrelas: ultimoResultado.terminada ? ultimoResultado.estrelas : 0,
          duracaoMs: Math.round(performance.now() - inicio),
          motor: motorUsado,
          testadaEm: new Date().toISOString(),
          hashCodigo,
          erro: drone.colidiu
            ? 'Colisão detetada'
            : ultimoResultado.terminada
            ? undefined
            : 'Objetivos da missão não ficaram concluídos',
        };
        setTestesSolucoes(guardarTesteSolucao(resultado));
        return resultado;
      } catch (err) {
        const resultado: ResultadoTesteSolucao = {
          missaoId,
          testada: true,
          aprovada: false,
          estrelas: 0,
          duracaoMs: Math.round(performance.now() - inicio),
          motor: motorUsado,
          testadaEm: new Date().toISOString(),
          hashCodigo,
          erro: err instanceof Error ? err.message : 'Erro de execução',
        };
        setTestesSolucoes(guardarTesteSolucao(resultado));
        return resultado;
      } finally {
        if (mundoTemp) {
          mundoTemp.destruir();
        }
        if (divTemp && divTemp.parentNode) {
          divTemp.parentNode.removeChild(divTemp);
        }
      }
    },
    []
  );

  const testarSolucaoIndividual = useCallback(
    async (missaoId: string, codigo: string) => {
      setATestarSolucaoId(missaoId);
      try {
        await executarTesteRealSolucao(
          missaoId,
          codigo,
          mundoRef.current || undefined,
          droneRef.current || undefined
        );
      } finally {
        if (mundoRef.current && droneRef.current) {
          reporSimulacao();
        }
        setATestarSolucaoId(null);
      }
    },
    [executarTesteRealSolucao, reporSimulacao]
  );

  const testarTodasSolucoes = useCallback(async () => {
    const total = SOLUCOES_PROFESSOR.length;
    setProgressoTesteLote({ atual: 0, total });
    try {
      for (let i = 0; i < total; i++) {
        const sol = SOLUCOES_PROFESSOR[i];
        setATestarSolucaoId(sol.missaoId);
        await executarTesteRealSolucao(
          sol.missaoId,
          sol.codigoPython,
          mundoRef.current || undefined,
          droneRef.current || undefined
        );
        setProgressoTesteLote({ atual: i + 1, total });
      }
    } finally {
      if (mundoRef.current && droneRef.current) {
        reporSimulacao();
      }
      setATestarSolucaoId(null);
      setProgressoTesteLote(null);
    }
  }, [executarTesteRealSolucao, reporSimulacao]);

  const carregarSolucaoNo3D = useCallback(
    (missaoId: string, codigo: string) => {
      const idx = MISSOES_FASE_1.findIndex((m) => m.id === missaoId);
      if (idx < 0) return;
      const jaEstavaNaMissao = missaoAtualRef.current.id === missaoId;
      pararExecucao();

      const estadoBlocosPadrao = converterPythonParaBlocos(codigo, false);
      const estadoBlocosPre = converterPythonParaBlocos(codigo, true);

      setProgresso((prev) => ({
        ...prev,
        missoes: {
          ...prev.missoes,
          [missaoId]: {
            ...(prev.missoes[missaoId] || {}),
            codigoPython: codigo,
            estadoBlocos: estadoBlocosPadrao,
            estadoBlocosPre,
          },
        },
      }));

      setProfessorAberto(false);
      setNoArranque(false);
      setMissaoIdx(idx);
      setCodigoPython(codigo);
      setRevisaoBlocos((r) => r + 1);
      solucaoEmTesteVivoRef.current = {
        missaoId,
        hashCodigo: calcularHashCodigo(codigo),
        inicioMs: performance.now(),
      };

      if (jaEstavaNaMissao) {
        reporSimulacao();
      }
    },
    [reporSimulacao]
  );

  const medalhasDesbloqueadas = avaliarMedalhas(progresso);

  return (
    <>
      <div className="viriato-app-shell min-h-screen flex flex-col bg-[#0c1216] text-[#eef5f7]">
        {noArranque ? (
          <EcraArranque
            codigoAluno={progresso.codigoAluno}
            nomeAluno={nomeConsentido}
            xpTotal={progresso.xp}
            nivelSelecionado={progresso.nivelId}
            aoEscolherNivel={(id) => setProgresso((p) => ({ ...p, nivelId: id }))}
            aoAbrirConsentimento={() => setConsentimentoAberto(true)}
            aoApagarNome={apagarNomeConsentido}
            aoAbrirProgresso={() => setProgressoAberto(true)}
            aoAbrirProfessor={() => setProfessorAberto(true)}
            aoIniciar={() => setNoArranque(false)}
          />
        ) : (
        <>
          {/* Barra superior */}
          <header className="bg-[#131c22] border-b border-[#273844] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  pararExecucao();
                  setNoArranque(true);
                }}
                className="inline-flex items-center gap-1 bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.85rem] whitespace-nowrap shrink-0 transition-colors"
              >
                <ChevronLeft size={16} /> Níveis
              </button>
              <LogoViriato compacto />
              <div>
                <strong className="text-[0.98rem] block leading-tight">
                  Simulador Drone Viriato
                </strong>
                <div className="text-[0.76rem] text-[#9cb3be] tabular-nums flex flex-wrap items-center gap-1.5">
                  <span>
                    {nivelAtual.nome} · {identificacaoAluno} · {progresso.xp} XP
                  </span>
                  {nomeConsentido && (
                    <button
                      type="button"
                      onClick={apagarNomeConsentido}
                      title="Apagar nome guardado"
                      aria-label="Apagar nome guardado"
                      className="inline-flex items-center gap-0.5 text-[#ef4444] hover:underline bg-transparent border-0 p-0 cursor-pointer text-[0.72rem]"
                    >
                      <Trash2 size={11} /> apagar nome
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Seleção das missões + ações rápidas */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Selecionar missão"
                value={missaoIdx}
                onChange={(e) => setMissaoIdx(Number(e.target.value))}
                className="bg-[#1a262e] text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1.5 text-[0.85rem] cursor-pointer"
              >
                {MISSOES_FASE_1.map((m, i) => (
                  <option key={m.id} value={i}>
                    {m.modoLivre ? 'Voo Livre (Exploração)' : `Missão ${m.numero}: ${m.titulo}`}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setModoSimplificado((v) => !v)}
                title="Alternar Versão Simplificada para dispositivos menos potentes"
                className={`inline-flex items-center gap-1.5 border rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.82rem] whitespace-nowrap shrink-0 transition-colors ${
                  modoSimplificado
                    ? 'bg-[#f57b20]/20 border-[#f57b20] text-[#feca1d]'
                    : 'bg-[#1a262e] border-[#273844] text-[#eef5f7] hover:border-[#00a3ad]/60'
                }`}
              >
                <Cpu size={14} /> {modoSimplificado ? 'Simplificada ON' : 'Modo Normal'}
              </button>

              <button
                type="button"
                onClick={() => setProgresso((p) => ({ ...p, somAtivo: !p.somAtivo }))}
                aria-label={progresso.somAtivo ? 'Desligar som' : 'Ligar som'}
                className={`inline-flex items-center gap-1.5 text-white border border-[#273844] rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.82rem] whitespace-nowrap shrink-0 transition-colors ${
                  progresso.somAtivo ? 'bg-[#007680]' : 'bg-[#1a262e]'
                }`}
              >
                {progresso.somAtivo ? <Volume2 size={15} /> : <VolumeX size={15} />}
                {progresso.somAtivo ? 'Som' : 'Sem som'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setProgresso((p) => ({
                    ...p,
                    escalaTexto:
                      p.escalaTexto >= 1.2 ? 0.9 : Number((p.escalaTexto + 0.1).toFixed(1)),
                  }))
                }
                aria-label="Ajustar tamanho do texto"
                title="Aumentar/ajustar tamanho do texto"
                className="inline-flex items-center gap-1 bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.82rem] whitespace-nowrap shrink-0 transition-colors"
              >
                <Type size={14} /> A±
              </button>

              <button
                type="button"
                onClick={() => setConsentimentoAberto(true)}
                title="Usa só o teu código. Não escrevas o teu nome completo."
                className="inline-flex items-center gap-1 bg-[#1a262e] hover:border-[#79c4a3]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.82rem] whitespace-nowrap shrink-0 transition-colors"
              >
                <UserCheck size={14} color="#79C4A3" /> {nomeConsentido ? 'Nome' : 'Identificar'}
              </button>

              <button
                type="button"
                onClick={() => setProgressoAberto(true)}
                title="XP, Medalhas, Exportar/Importar e Fichas A4"
                className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#feca1d]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.82rem] whitespace-nowrap shrink-0 transition-colors tabular-nums"
              >
                <Award size={14} color="#FECA1D" /> {progresso.xp} XP · {medalhasDesbloqueadas.length}
              </button>

              <button
                type="button"
                onClick={() => setProfessorAberto(true)}
                title="Modo Professor (PIN, Turma, Soluções, Impressão A4 e Definições)"
                className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#79c4a3]/60 text-[#79c4a3] border border-[#273844] rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.82rem] font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                <GraduationCap size={15} /> Professor
              </button>

              <button
                type="button"
                onClick={() => setReportarAberto(true)}
                title="Reportar um problema ao professor"
                className="inline-flex items-center gap-1 bg-[#1a262e] hover:border-[#f57b20]/60 text-[#feca1d] border border-[#273844] rounded-lg px-2.5 py-1.5 cursor-pointer text-[0.82rem] whitespace-nowrap shrink-0 transition-colors"
              >
                <AlertTriangle size={14} color="#F57B20" /> Reportar ao Professor
              </button>
            </div>
          </header>

          {/* Área de trabalho principal: programação equilibrada à esquerda com telemetria em baixo, simulador 3D amplo à direita */}
          <main className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(380px,41%)_1fr] gap-3 p-3 items-stretch">
            {/* Coluna esquerda: Controlos, Editor maior, Consola e Painel de Missão/Telemetria mais abaixo */}
            <section className="flex flex-col gap-2.5 h-full">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={executarPrograma}
                  disabled={aExecutar}
                  className={`inline-flex items-center gap-1.5 border-0 rounded-lg px-4 py-2 font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                    aExecutar
                      ? 'bg-[#2c3f4c] text-[#9cb3be] cursor-not-allowed'
                      : 'bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] cursor-pointer'
                  }`}
                >
                  <Play size={16} fill="currentColor" /> Executar
                </button>

                <button
                  type="button"
                  onClick={pararExecucao}
                  disabled={!aExecutar}
                  className={`inline-flex items-center gap-1.5 bg-[#1a262e] border border-[#273844] rounded-lg px-3.5 py-2 font-bold whitespace-nowrap shrink-0 transition-colors ${
                    aExecutar
                      ? 'text-[#ef4444] cursor-pointer hover:border-[#ef4444]/60'
                      : 'text-[#9cb3be] cursor-not-allowed'
                  }`}
                >
                  <Square size={15} fill="currentColor" /> Parar
                </button>

                <button
                  type="button"
                  onClick={reporSimulacao}
                  className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-3.5 py-2 font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <RotateCcw size={15} /> Repor
                </button>
              </div>

              {/* Editor conforme o nível */}
              <div
                className={`flex-1 grid gap-2 ${
                  nivelAtual.modo === 'blocos-python'
                    ? 'grid-cols-1 grid-rows-[1.35fr_1fr] min-h-[460px] lg:min-h-[500px]'
                    : 'grid-cols-1 min-h-[420px] lg:min-h-[470px]'
                }`}
              >
                {(nivelAtual.modo === 'blocos' || nivelAtual.modo === 'blocos-python') && (
                  <EditorBlocos
                    nivelId={nivelAtual.id}
                    chaveMissao={`${nivelAtual.id}-${missaoAtual.id}-${revisaoBlocos}`}
                    estadoInicial={estadoBlocosParaEditor}
                    aoAlterar={(novoCodigo, novoEstadoBlocos) => {
                      setCodigoPython(novoCodigo);
                      guardarCodigoNoProgresso(novoCodigo, novoEstadoBlocos);
                    }}
                  />
                )}

                {(nivelAtual.modo === 'python' || nivelAtual.modo === 'blocos-python') && (
                  <EditorPython
                    codigo={codigoPython}
                    somenteLeitura={nivelAtual.modo === 'blocos-python'}
                    linhaAtiva={linhaAtiva}
                    motorAtivo={motorPython}
                    aoAlterar={(novoCodigo) => {
                      setCodigoPython(novoCodigo);
                      guardarCodigoNoProgresso(novoCodigo, undefined);
                    }}
                  />
                )}
              </div>

              {/* Consola de saída */}
              {consola.length > 0 && (
                <div className="bg-[#0b1116] border border-[#273844] rounded-lg px-2.5 py-2 font-mono-code text-[0.78rem] max-h-[85px] overflow-y-auto text-[#79c4a3]">
                  {consola.map((linha, i) => (
                    <div key={i}>{linha}</div>
                  ))}
                </div>
              )}

              {/* Telemetria e objetivos da missão ancorados mais abaixo */}
              <div className="mt-auto pt-1">
                <PainelTelemetria
                  telemetria={telemetria}
                  missao={missaoAtual}
                  estadoTarefas={estadoTarefas}
                  estrelasObtidas={progresso.missoes[missaoAtual.id]?.estrelas || 0}
                />
              </div>
            </section>

            {/* Coluna direita: Simulador 3D amplo em destaque + Câmara de bordo / Controlo manual */}
            <section className="flex flex-col gap-3">
              {avisoDispositivoFraco && (
                <div
                  role="status"
                  className="bg-[#23190f] border border-[#f57b20] rounded-[10px] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[0.82rem]"
                >
                  <div className="flex items-center gap-2 text-[#fde68a]">
                    <Cpu size={16} color="#F57B20" className="shrink-0" />
                    <span>
                      <strong>Aviso de desempenho:</strong> {avisoDispositivoFraco}{' '}
                      {modoSimplificado
                        ? 'A Versão Simplificada está ativa para garantir fluidez.'
                        : 'Recomendamos ativar a Versão Simplificada.'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setModoSimplificado((v) => !v)}
                      className="bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] font-bold rounded-md px-2.5 py-1 text-[0.76rem] border-0 cursor-pointer whitespace-nowrap"
                    >
                      {modoSimplificado ? 'Usar Modo Normal' : 'Ativar Versão Simplificada'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvisoDispositivoFraco(null)}
                      aria-label="Fechar aviso de desempenho"
                      className="bg-transparent border border-[#f57b20]/40 text-[#fde68a] rounded-md p-1 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              )}

              {(estadoRossio.aCarregar || emCenarioRossio || emCenarioEspetaculo) && (
                <div className="bg-[#131c22] border border-[#273844] rounded-[10px] px-3.5 py-2 flex flex-col gap-2">
                  {(estadoRossio.aCarregar || emCenarioRossio) && (
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.78rem] text-[#9cb3be] gap-2">
                        <span className="truncate">
                          {estadoRossio.mensagem || 'Cenário do Rossio de Viseu'}
                        </span>
                        <span className="font-bold text-[#00a3ad] tabular-nums shrink-0">
                          {estadoRossio.progresso}%
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label="Progresso de carregamento do cenário 3D"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={estadoRossio.progresso}
                        className="w-full h-2 rounded-full bg-[#0c1216] overflow-hidden border border-[#273844]"
                      >
                        <div
                          className="h-full bg-[#00a3ad] transition-all duration-300"
                          style={{ width: `${estadoRossio.progresso}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {emCenarioRossio && (
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[0.78rem] text-[#eef5f7] gap-2">
                        <span>Progresso das Missões do Rossio de Viseu</span>
                        <span className="font-bold text-[#79c4a3] tabular-nums shrink-0">
                          {rossioConcluidas}/4 ({rossioPctMissoes}%)
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label="Progresso das 4 missões do Rossio de Viseu"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={rossioPctMissoes}
                        className="w-full h-2 rounded-full bg-[#0c1216] overflow-hidden border border-[#273844]"
                      >
                        <div
                          className="h-full bg-[#79c4a3] transition-all duration-300"
                          style={{ width: `${rossioPctMissoes}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {missaoConcluidaMsg && (
                <div
                  role="status"
                  className="bg-[#79c4a3]/16 border border-[#79c4a3] rounded-[10px] px-3.5 py-2.5 flex items-center gap-2.5 text-[#eef5f7]"
                >
                  <Trophy size={20} color="#FECA1D" className="shrink-0" />
                  <strong>{missaoConcluidaMsg}</strong>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.84rem] text-[#9cb3be] font-medium">
                  Vista 3D —{' '}
                  {emCenarioRossio
                    ? 'Rossio de Viseu'
                    : emCenarioEspetaculo
                    ? 'Espetáculo de Drones (Enxame LOD)'
                    : 'DJI Mini 5 Pro Viriato'}
                  {modoSimplificado ? ' · Versão Simplificada' : ''}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGestosAtivos((v) => !v)}
                    title="Controlar o drone por gestos da mão na webcam (com desfoque facial RGPD)"
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[0.78rem] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors border ${
                      gestosAtivos
                        ? 'bg-[#007680] border-[#00a3ad] text-white'
                        : 'bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#79c4a3] border-[#273844]'
                    }`}
                  >
                    <Hand size={14} /> {gestosAtivos ? 'Gestos Ativos' : 'Gestos (Webcam)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => mundoRef.current?.focarDrone()}
                    className="bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1 text-[0.78rem] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    Focar Drone
                  </button>
                  <button
                    type="button"
                    onClick={() => mundoRef.current?.vistaCampo()}
                    className="bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1 text-[0.78rem] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    Vista Geral
                  </button>
                </div>
              </div>

              <div
                ref={contentor3DRef}
                className="w-full h-[460px] sm:h-[520px] lg:h-[62vh] min-h-[480px] max-h-[680px] rounded-xl overflow-hidden border border-[#273844] bg-[#0c141a]"
                aria-label="Simulador 3D do Drone Viriato"
              />

              <div className="grid gap-3 items-start grid-cols-1 xl:grid-cols-[1fr_280px]">
                <div className="flex flex-col gap-3">
                  {missaoAtual.modoLivre && (
                    <ControlosManuais
                      emVoo={telemetria.emVoo}
                      velocidadeAlvo={velocidadeManual}
                      inclinacaoCamara={telemetria.inclinacao}
                      desativado={aExecutar}
                      aoDefinirAcao={definirAcaoManual}
                      aoAlternarVoo={alternarVooManual}
                      aoAlterarVelocidade={(v) => {
                        setVelocidadeManual(v);
                        if (droneRef.current) droneRef.current.velocidadeAlvo = v;
                      }}
                      aoAlterarInclinacao={(graus) => {
                        if (droneRef.current) {
                          droneRef.current.definirInclinacaoCamara(graus);
                          atualizarTelemetriaEVerificar();
                        }
                      }}
                    />
                  )}

                  <ControloGestosWebcam
                    ativo={gestosAtivos}
                    emVoo={telemetria.emVoo}
                    desativado={aExecutar}
                    aoAlternarAtivo={setGestosAtivos}
                    aoAtualizarAcoes={atualizarAcoesGestos}
                    aoPedirDescolar={descolarPorGesto}
                  />
                </div>

                <CamaraDrone
                  mundoRef={mundoRef}
                  inclinacao={telemetria.inclinacao}
                  zoom={telemetria.zoom}
                  modoTermico={telemetria.modoTermico}
                  aoAlternarTermico={() => {
                    if (droneRef.current) {
                      droneRef.current.definirModoTermico(!droneRef.current.modoTermico);
                      atualizarTelemetriaEVerificar();
                    }
                  }}
                  aoTirarFoto={(canvas) => {
                    if (!canvas) return;
                    const link = document.createElement('a');
                    link.download = `foto-${missaoAtual.id}.png`;
                    link.href = canvas.toDataURL('image/png');
                    link.click();
                  }}
                />
              </div>
            </section>
          </main>
        </>
      )}

      {/* Tutor Argos (botão flutuante + tecla T) */}
      <TutorArgos
        aberto={argosAberto}
        aoAlternar={() => setArgosAberto((v) => !v)}
        aoFechar={() => setArgosAberto(false)}
        missao={missaoAtual}
        nivelId={nivelAtual.id}
        nivelNome={nivelAtual.nome}
        codigoAtual={codigoPython}
        estadoTarefas={estadoTarefas}
        identificacao={identificacaoAluno}
        aoAbrirConsentimento={() => setConsentimentoAberto(true)}
        aoAbrirReportar={() => setReportarAberto(true)}
      />

      {/* Janela de Alerta com sirene e voz do Argos (Fase 3) */}
      <JanelaAlerta alerta={alertaAtivo} aoFechar={() => setAlertaAtivo(null)} />

      {/* Janela de Consentimento Informado para nome opcional */}
      <ModalConsentimento
        aberto={consentimentoAberto}
        codigoAluno={progresso.codigoAluno}
        nomeAtual={nomeConsentido}
        consentimentoAtual={Boolean(progresso.consentimentoNome)}
        aoFechar={() => setConsentimentoAberto(false)}
        aoGuardarNome={guardarNomeConsentido}
        aoApagarNome={apagarNomeConsentido}
      />

      {/* Janela para reportar problema ao professor */}
      <ModalReportarProfessor
        aberto={reportarAberto}
        missaoId={missaoAtual.id}
        missaoTitulo={missaoAtual.titulo}
        nivelNome={nivelAtual.nome}
        nivelId={nivelAtual.id}
        identificacao={identificacaoAluno}
        codigoAtual={codigoPython}
        aoFechar={() => setReportarAberto(false)}
      />

      {/* Janela de Progresso, XP, Medalhas, Exportação/Importação e Fichas A4 do Aluno */}
      <ModalProgressoMedalhas
        aberto={progressoAberto}
        progresso={progresso}
        missaoAtual={missaoAtual}
        codigoAtual={codigoPython}
        definicoesProfessor={definicoesProf}
        turma={turmaProf}
        aoFechar={() => setProgressoAberto(false)}
        aoImportarProgresso={(novo) => setProgresso(novo)}
        aoImprimirDocumento={imprimirDocumentoA4}
      />

      {/* Modo Professor protegido por PIN (Turma, Soluções, Impressão A4 e Definições) */}
      <ModalModoProfessor
        aberto={professorAberto}
        desbloqueado={professorDesbloqueado}
        missaoAtual={missaoAtual}
        progresso={progresso}
        codigoAtual={codigoPython}
        definicoes={definicoesProf}
        turma={turmaProf}
        testesSolucoes={testesSolucoes}
        aTestarSolucaoId={aTestarSolucaoId}
        progressoTesteLote={progressoTesteLote}
        tokenProfessor={tokenProfessor}
        aoDesbloquear={(token) => {
          setTokenProfessor(token || null);
          setProfessorDesbloqueado(true);
        }}
        aoBloquear={() => {
          setTokenProfessor(null);
          setProfessorDesbloqueado(false);
        }}
        aoFechar={() => setProfessorAberto(false)}
        aoAtualizarDefinicoes={(novas) => setDefinicoesProf(novas)}
        aoAtualizarTurma={(nova) => setTurmaProf(nova)}
        aoTestarSolucao={testarSolucaoIndividual}
        aoTestarTodasSolucoes={testarTodasSolucoes}
        aoCarregarSolucaoNo3D={carregarSolucaoNo3D}
        aoLimparTestes={() => setTestesSolucoes({})}
        aoReporProgressoAluno={() => {
          setProgresso((p) => ({ ...p, xp: 0, missoes: {} }));
          reporSimulacao();
        }}
        aoImprimirDocumento={imprimirDocumentoA4}
      />

      <Rodape />
      </div>

      {/* Área isolada para impressão A4 limpa */}
      <div id="zona-impressao-a4" className="hidden print:block">
        {documentoImpressao && <FolhaImpressaoA4 dados={documentoImpressao} />}
      </div>
    </>
  );
}
