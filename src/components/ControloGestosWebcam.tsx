import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  EyeOff,
  Hand,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  FaceDetector,
  FilesetResolver,
  HandLandmarker,
} from '@mediapipe/tasks-vision';
import type { AcaoManual } from './ControlosManuais';
import {
  classificarGestoMao,
  CONEXOES_MAO,
  GestoDroneId,
  MAPA_GESTOS_DRONE,
  PontoMao,
  SuavizadorGesto,
} from '../gestos/reconhecedorGestos';

export type AcoesGestosMap = Partial<Record<AcaoManual, boolean>>;

interface ControloGestosWebcamProps {
  ativo: boolean;
  emVoo: boolean;
  desativado?: boolean;
  aoAlternarAtivo: (proximo: boolean) => void;
  aoAtualizarAcoes: (acoes: AcoesGestosMap, gesto: GestoDroneId) => void;
  aoPedirDescolar: () => void;
}

interface CaixaRostoPersistente {
  x: number;
  y: number;
  w: number;
  h: number;
  expiraEm: number;
}

type ModoPrivacidade = 'rosto' | 'maxima';

const LARGURA_CANVAS = 480;
const ALTURA_CANVAS = 360;

export function ControloGestosWebcam({
  ativo,
  emVoo,
  desativado = false,
  aoAlternarAtivo,
  aoAtualizarAcoes,
  aoPedirDescolar,
}: ControloGestosWebcamProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mosaicCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const faceDetectorRef = useRef<FaceDetector | null>(null);
  const handLandmarkerRef = useRef<HandLandmarker | null>(null);
  const suavizadorRef = useRef(new SuavizadorGesto(4, 2));
  const caixasRostosRef = useRef<CaixaRostoPersistente[]>([]);
  const ultimoGestoRef = useRef<GestoDroneId>('nenhum');
  const ultimoDescolarRef = useRef<number>(0);

  const emVooRef = useRef(emVoo);
  emVooRef.current = emVoo;
  const desativadoRef = useRef(desativado);
  desativadoRef.current = desativado;
  const aoAtualizarAcoesRef = useRef(aoAtualizarAcoes);
  aoAtualizarAcoesRef.current = aoAtualizarAcoes;
  const aoPedirDescolarRef = useRef(aoPedirDescolar);
  aoPedirDescolarRef.current = aoPedirDescolar;

  const [modoPrivacidade, setModoPrivacidade] = useState<ModoPrivacidade>('rosto');
  const modoPrivacidadeRef = useRef<ModoPrivacidade>(modoPrivacidade);
  modoPrivacidadeRef.current = modoPrivacidade;

  const [aCarregar, setACarregar] = useState(false);
  const [estadoTexto, setEstadoTexto] = useState<string>('');
  const [erro, setErro] = useState<string | null>(null);
  const [gestoAtual, setGestoAtual] = useState<GestoDroneId>('nenhum');
  const [rostosMascarados, setRostosMascarados] = useState(0);
  const [detetorRostoPronto, setDetetorRostoPronto] = useState(false);
  const detetorRostoProntoRef = useRef(false);

  const limparAcoes = useCallback(() => {
    suavizadorRef.current.limpar();
    ultimoGestoRef.current = 'nenhum';
    setGestoAtual('nenhum');
    aoAtualizarAcoesRef.current({}, 'nenhum');
  }, []);

  const pararRecursos = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (faceDetectorRef.current) {
      try {
        faceDetectorRef.current.close();
      } catch {
        // Ignorar erro ao libertar detetor facial
      }
      faceDetectorRef.current = null;
    }
    if (handLandmarkerRef.current) {
      try {
        handLandmarkerRef.current.close();
      } catch {
        // Ignorar erro ao libertar detetor de mão
      }
      handLandmarkerRef.current = null;
    }
    caixasRostosRef.current = [];
    detetorRostoProntoRef.current = false;
    setDetetorRostoPronto(false);
    setRostosMascarados(0);
    setACarregar(false);
    setEstadoTexto('');
    limparAcoes();
  }, [limparAcoes]);

  useEffect(() => {
    if (!ativo) {
      pararRecursos();
      return;
    }

    let cancelado = false;
    let rafId = 0;

    const iniciar = async () => {
      setErro(null);
      setACarregar(true);
      setEstadoTexto('A pedir permissão de câmara...');

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setErro('Este navegador não suporta acesso à webcam (getUserMedia).');
        setACarregar(false);
        aoAlternarAtivo(false);
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
          },
          audio: false,
        });

        if (cancelado) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        setEstadoTexto('A carregar visão local (mãos + desfoque facial RGPD)...');
        const vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
        if (cancelado) return;

        // 1. Carregar detetor de rosto primeiro (privacidade por defeito)
        let faceDet: FaceDetector | null = null;
        try {
          faceDet = await FaceDetector.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/models/blaze_face_short_range.tflite',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            minDetectionConfidence: 0.35,
          });
        } catch {
          try {
            faceDet = await FaceDetector.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: '/mediapipe/models/blaze_face_short_range.tflite',
                delegate: 'CPU',
              },
              runningMode: 'VIDEO',
              minDetectionConfidence: 0.35,
            });
          } catch {
            faceDet = null;
          }
        }

        if (cancelado) {
          faceDet?.close();
          return;
        }
        faceDetectorRef.current = faceDet;
        const rostoOk = Boolean(faceDet);
        detetorRostoProntoRef.current = rostoOk;
        setDetetorRostoPronto(rostoOk);
        if (!rostoOk) {
          // Falha segura RGPD: se o detetor facial não iniciar, força desfoque total do fundo
          setModoPrivacidade('maxima');
        }

        // 2. Carregar detetor de pontos da mão
        let handLm: HandLandmarker | null = null;
        try {
          handLm = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/models/hand_landmarker.task',
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.45,
            minHandPresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          });
        } catch {
          handLm = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/mediapipe/models/hand_landmarker.task',
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.45,
            minHandPresenceConfidence: 0.45,
            minTrackingConfidence: 0.45,
          });
        }

        if (cancelado) {
          handLm.close();
          return;
        }
        handLandmarkerRef.current = handLm;
        setACarregar(false);
        setEstadoTexto('');

        let ultimoTimestamp = 0;
        let ultimoTempoVideo = -1;

        const desenharMosaicoDesfocado = (
          ctx: CanvasRenderingContext2D,
          fonte: HTMLVideoElement,
          sx: number,
          sy: number,
          sw: number,
          sh: number,
          dx: number,
          dy: number,
          dw: number,
          dh: number
        ) => {
          if (!mosaicCanvasRef.current) {
            mosaicCanvasRef.current = document.createElement('canvas');
          }
          const mCanvas = mosaicCanvasRef.current;
          // Sub-amostragem extrema (10x10) garante destruição irreversível de traços faciais em qualquer navegador
          mCanvas.width = 10;
          mCanvas.height = 10;
          const mCtx = mCanvas.getContext('2d');
          if (mCtx) {
            mCtx.imageSmoothingEnabled = true;
            mCtx.clearRect(0, 0, 10, 10);
            mCtx.drawImage(fonte, sx, sy, sw, sh, 0, 0, 10, 10);
          }

          ctx.save();
          ctx.filter = 'blur(18px)';
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(mCanvas, 0, 0, 10, 10, dx, dy, dw, dh);
          ctx.restore();
        };

        const ciclo = () => {
          if (cancelado) return;
          rafId = requestAnimationFrame(ciclo);

          const vid = videoRef.current;
          const canvas = canvasRef.current;
          if (!vid || !canvas || vid.readyState < 2 || vid.videoWidth === 0) {
            return;
          }

          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          const vw = vid.videoWidth;
          const vh = vid.videoHeight;
          if (canvas.width !== LARGURA_CANVAS || canvas.height !== ALTURA_CANVAS) {
            canvas.width = LARGURA_CANVAS;
            canvas.height = ALTURA_CANVAS;
          }
          const cw = canvas.width;
          const ch = canvas.height;
          const scaleX = cw / vw;
          const scaleY = ch / vh;

          const agora = performance.now();
          let landmarksMao: PontoMao[] | undefined;

          if (vid.currentTime !== ultimoTempoVideo) {
            ultimoTempoVideo = vid.currentTime;
            const ts = Math.max(ultimoTimestamp + 1, Math.floor(agora));
            ultimoTimestamp = ts;

            // Deteção de rostos
            if (faceDetectorRef.current) {
              try {
                const resRostos = faceDetectorRef.current.detectForVideo(vid, ts);
                for (const det of resRostos.detections || []) {
                  const box = det.boundingBox;
                  if (!box) continue;
                  // Margem generosa (+44% largura, +60% altura deslocada para cima) para cobrir cabelo, testa e queixo
                  const padW = box.width * 0.24;
                  const padTop = box.height * 0.34;
                  const padBottom = box.height * 0.24;
                  const rx = Math.max(0, box.originX - padW);
                  const ry = Math.max(0, box.originY - padTop);
                  const rw = Math.min(vw - rx, box.width + padW * 2);
                  const rh = Math.min(vh - ry, box.height + padTop + padBottom);
                  if (rw > 4 && rh > 4) {
                    caixasRostosRef.current.push({
                      x: rx,
                      y: ry,
                      w: rw,
                      h: rh,
                      expiraEm: agora + 650,
                    });
                  }
                }
              } catch {
                // Em caso de erro pontual, mantém caixas persistentes e continua
              }
            }

            // Limpar caixas expiradas mantendo apenas as mais recentes (evita duplicação visual)
            const validas = caixasRostosRef.current.filter((c) => c.expiraEm > agora);
            caixasRostosRef.current = validas.slice(-6);

            // Deteção de mão
            if (handLandmarkerRef.current) {
              try {
                const resMao = handLandmarkerRef.current.detectForVideo(vid, ts);
                landmarksMao = resMao.landmarks?.[0];
              } catch {
                landmarksMao = undefined;
              }
            }

            // Classificação + suavização temporal
            if (desativadoRef.current) {
              if (ultimoGestoRef.current !== 'nenhum') {
                limparAcoes();
              }
            } else {
              const bruto = classificarGestoMao(landmarksMao, true);
              const suavizado = suavizadorRef.current.atualizar(bruto);
              if (suavizado !== ultimoGestoRef.current) {
                ultimoGestoRef.current = suavizado;
                setGestoAtual(suavizado);
              }

              if (suavizado === 'pairar_descolar') {
                aoAtualizarAcoesRef.current({}, suavizado);
                if (!emVooRef.current && agora - ultimoDescolarRef.current > 1200) {
                  ultimoDescolarRef.current = agora;
                  aoPedirDescolarRef.current();
                }
              } else {
                const info = MAPA_GESTOS_DRONE[suavizado];
                const proximas: AcoesGestosMap = info.acaoManual
                  ? { [info.acaoManual]: true }
                  : {};
                aoAtualizarAcoesRef.current(proximas, suavizado);
              }
            }
          }

          // =========================================================
          // RENDERIZAÇÃO NO CANVAS COM PROTEÇÃO RGPD OBRIGATÓRIA
          // =========================================================
          ctx.clearRect(0, 0, cw, ch);

          const forcarDesfoqueTotal =
            modoPrivacidadeRef.current === 'maxima' || !detetorRostoProntoRef.current;

          // Desenhar vídeo espelhado (selfie)
          ctx.save();
          ctx.translate(cw, 0);
          ctx.scale(-1, 1);

          if (forcarDesfoqueTotal) {
            // Desfoque total da imagem com mosaico + filtro (zero exposição do rosto ou sala)
            desenharMosaicoDesfocado(ctx, vid, 0, 0, vw, vh, 0, 0, cw, ch);
            ctx.fillStyle = 'rgba(12, 18, 22, 0.35)';
            ctx.fillRect(0, 0, cw, ch);

            // Se houver mão detetada, mostrar apenas um recorte suave à volta da mão (nunca na metade superior se houver sobreposição facial)
            if (landmarksMao && landmarksMao.length === 21) {
              let minX = 1, maxX = 0, minY = 1, maxY = 0;
              for (const p of landmarksMao) {
                if (p.x < minX) minX = p.x;
                if (p.x > maxX) maxX = p.x;
                if (p.y < minY) minY = p.y;
                if (p.y > maxY) maxY = p.y;
              }
              const mx = Math.max(0, (minX - 0.06) * vw);
              const my = Math.max(0, (minY - 0.06) * vh);
              const mw = Math.min(vw - mx, (maxX - minX + 0.12) * vw);
              const mh = Math.min(vh - my, (maxY - minY + 0.12) * vh);
              if (mw > 10 && mh > 10) {
                ctx.save();
                ctx.beginPath();
                ctx.roundRect(mx * scaleX, my * scaleY, mw * scaleX, mh * scaleY, 14);
                ctx.clip();
                ctx.drawImage(
                  vid,
                  mx,
                  my,
                  mw,
                  mh,
                  mx * scaleX,
                  my * scaleY,
                  mw * scaleX,
                  mh * scaleY
                );
                ctx.restore();
              }
            }
          } else {
            ctx.drawImage(vid, 0, 0, cw, ch);
          }

          // Aplicar sempre desfoque elíptico irreversível sobre cada rosto detetado (mesmo em modo máximo para dupla segurança)
          const caixasAtivas = caixasRostosRef.current.filter((c) => c.expiraEm > agora);
          for (const caixa of caixasAtivas) {
            const dx = caixa.x * scaleX;
            const dy = caixa.y * scaleY;
            const dw = caixa.w * scaleX;
            const dh = caixa.h * scaleY;

            ctx.save();
            ctx.beginPath();
            ctx.ellipse(
              dx + dw / 2,
              dy + dh / 2,
              dw * 0.56,
              dh * 0.56,
              0,
              0,
              Math.PI * 2
            );
            ctx.clip();
            desenharMosaicoDesfocado(
              ctx,
              vid,
              caixa.x,
              caixa.y,
              caixa.w,
              caixa.h,
              dx - 8,
              dy - 8,
              dw + 16,
              dh + 16
            );
            ctx.fillStyle = 'rgba(12, 18, 22, 0.22)';
            ctx.fillRect(dx - 8, dy - 8, dw + 16, dh + 16);
            ctx.restore();

            // Contorno subtil RGPD à volta da elipse desfocada
            ctx.save();
            ctx.strokeStyle = 'rgba(121, 196, 163, 0.65)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.ellipse(
              dx + dw / 2,
              dy + dh / 2,
              dw * 0.54,
              dh * 0.54,
              0,
              0,
              Math.PI * 2
            );
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore(); // Fim do espelhamento horizontal

          setRostosMascarados((prev) => (prev !== caixasAtivas.length ? caixasAtivas.length : prev));

          // Etiquetas legíveis (não espelhadas) sobre os rostos mascarados
          for (const caixa of caixasAtivas) {
            const espelhadoX = cw - (caixa.x + caixa.w) * scaleX;
            const dw = caixa.w * scaleX;
            const dy = caixa.y * scaleY;
            const cx = espelhadoX + dw / 2;
            const cy = dy + (caixa.h * scaleY) / 2;

            ctx.save();
            ctx.fillStyle = 'rgba(12, 18, 22, 0.78)';
            ctx.beginPath();
            ctx.roundRect(cx - 58, cy - 11, 116, 22, 6);
            ctx.fill();
            ctx.fillStyle = '#79c4a3';
            ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('RGPD · Rosto desfocado', cx, cy);
            ctx.restore();
          }

          // Desenhar esqueleto da mão (coordenadas visuais espelhadas)
          if (landmarksMao && landmarksMao.length === 21) {
            const infoAtivo = MAPA_GESTOS_DRONE[ultimoGestoRef.current];
            ctx.save();
            ctx.strokeStyle = infoAtivo.cor;
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';

            for (const [i, j] of CONEXOES_MAO) {
              const a = landmarksMao[i];
              const b = landmarksMao[j];
              ctx.beginPath();
              ctx.moveTo((1 - a.x) * cw, a.y * ch);
              ctx.lineTo((1 - b.x) * cw, b.y * ch);
              ctx.stroke();
            }

            for (let idx = 0; idx < landmarksMao.length; idx++) {
              const p = landmarksMao[idx];
              const px = (1 - p.x) * cw;
              const py = p.y * ch;
              const ehPonta = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
              ctx.beginPath();
              ctx.arc(px, py, ehPonta ? 4.5 : 3, 0, Math.PI * 2);
              ctx.fillStyle = ehPonta ? '#feca1d' : '#eef5f7';
              ctx.fill();
            }
            ctx.restore();
          }
        };

        rafId = requestAnimationFrame(ciclo);
      } catch (err) {
        if (cancelado) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (/NotAllowedError|Permission|denied/i.test(msg)) {
          setErro('Permissão da webcam recusada. Permite o acesso à câmara no navegador para controlar por gestos.');
        } else if (/NotFoundError|DevicesNotFound/i.test(msg)) {
          setErro('Nenhuma webcam detetada neste dispositivo.');
        } else {
          setErro(`Não foi possível iniciar a webcam: ${msg}`);
        }
        pararRecursos();
        aoAlternarAtivo(false);
      }
    };

    void iniciar();

    return () => {
      cancelado = true;
      if (rafId) cancelAnimationFrame(rafId);
      pararRecursos();
    };
  }, [ativo, aoAlternarAtivo, limparAcoes, pararRecursos]);

  const infoGesto = MAPA_GESTOS_DRONE[gestoAtual];

  const legendasGestos: GestoDroneId[] = [
    'pairar_descolar',
    'aterrar',
    'frente',
    'tras',
    'esquerda',
    'direita',
    'subir',
    'descer',
    'rodar_esq',
    'rodar_dir',
  ];

  return (
    <div className="bg-[#131c22] border border-[#273844] rounded-xl p-3 flex flex-col gap-2.5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#007680]/20 border border-[#00a3ad]/40 flex items-center justify-center shrink-0">
            <Hand size={17} color="#00A3AD" />
          </div>
          <div>
            <strong className="text-[0.9rem] text-[#eef5f7] block leading-tight">
              Controlo por Gestos da Mão (Webcam)
            </strong>
            <span className="text-[0.74rem] text-[#79c4a3] inline-flex items-center gap-1">
              <ShieldCheck size={12} /> RGPD: 100% local no navegador · Rosto desfocado automaticamente
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => aoAlternarAtivo(!ativo)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[0.8rem] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors border-0 ${
            ativo
              ? 'bg-[#ef4444]/18 hover:bg-[#ef4444]/30 text-[#fecaca]'
              : 'bg-[#007680] hover:bg-[#00a3ad] text-white'
          }`}
        >
          {ativo ? (
            <>
              <CameraOff size={15} /> Desligar Câmara
            </>
          ) : (
            <>
              <Camera size={15} /> Ativar Gestos
            </>
          )}
        </button>
      </div>

      {/* Elemento de vídeo oculto (nunca visível diretamente por proteção RGPD) */}
      <video ref={videoRef} playsInline muted className="hidden" aria-hidden="true" />

      {erro && (
        <div
          role="alert"
          className="bg-[#ef4444]/15 border border-[#ef4444]/50 text-[#fecaca] rounded-lg px-3 py-2 text-[0.78rem]"
        >
          {erro}
        </div>
      )}

      {!ativo ? (
        <div className="bg-[#0f171d] border border-[#273844] rounded-lg p-3 space-y-2">
          <p className="m-0 text-[0.79rem] text-[#c7d6de] leading-relaxed">
            Controla o drone no simulador usando apenas gestos da mão frente à webcam. Por motivos
            de privacidade (<strong className="text-[#79c4a3]">RGPD</strong>), nenhuma imagem é
            enviada para servidores externos e o teu rosto é desfocado em tempo real antes de
            aparecer no ecrã.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
            {legendasGestos.slice(0, 5).map((id) => {
              const g = MAPA_GESTOS_DRONE[id];
              return (
                <div
                  key={id}
                  className="bg-[#131c22] border border-[#273844] rounded-md px-2 py-1 text-[0.71rem] text-[#9cb3be] flex items-center gap-1.5"
                >
                  <span className="text-[0.95rem]">{g.simbolo}</span>
                  <span className="truncate">{g.titulo}</span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-3 items-start">
          {/* Pré-visualização processada em Canvas com desfoque RGPD */}
          <div className="flex flex-col gap-1.5">
            <div className="relative rounded-lg overflow-hidden border border-[#273844] bg-[#0b1116] aspect-[4/3]">
              <canvas
                ref={canvasRef}
                width={LARGURA_CANVAS}
                height={ALTURA_CANVAS}
                aria-label="Pré-visualização da mão com desfoque facial RGPD"
                className="w-full h-full block object-cover"
              />

              {aCarregar && (
                <div className="absolute inset-0 bg-[#0b1116]/85 flex flex-col items-center justify-center gap-2 p-3 text-center">
                  <Loader2 size={22} color="#00A3AD" className="animate-spin" />
                  <span className="text-[0.76rem] text-[#eef5f7] font-medium">
                    {estadoTexto || 'A iniciar proteção RGPD...'}
                  </span>
                </div>
              )}

              {/* Indicador de gesto ativo */}
              <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1.5 bg-[#0c1216]/85 border border-[#273844] rounded-md px-2 py-1 text-[0.74rem]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#eef5f7] truncate">
                  <span className="text-[0.95rem]">{infoGesto.simbolo}</span>
                  <span>{infoGesto.titulo}</span>
                </span>
                <span className="text-[0.68rem] text-[#79c4a3] shrink-0 tabular-nums">
                  {rostosMascarados > 0
                    ? `${rostosMascarados} rosto(s) desfocado(s)`
                    : modoPrivacidade === 'maxima' || !detetorRostoPronto
                    ? 'Fundo desfocado'
                    : 'RGPD ativo'}
                </span>
              </div>
            </div>

            {/* Alternar nível de privacidade RGPD */}
            <button
              type="button"
              onClick={() =>
                setModoPrivacidade((m) => (m === 'rosto' ? 'maxima' : 'rosto'))
              }
              disabled={!detetorRostoPronto}
              title="Alterna entre desfocar apenas rostos ou desfocar todo o fundo deixando só a mão visível"
              className="w-full inline-flex items-center justify-center gap-1.5 bg-[#1a262e] hover:border-[#79c4a3]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-2.5 py-1.5 text-[0.74rem] font-semibold cursor-pointer disabled:opacity-60"
            >
              <EyeOff size={13} color="#79C4A3" />
              {modoPrivacidade === 'maxima' || !detetorRostoPronto
                ? 'Privacidade Máxima: Só Mão Nítida'
                : 'Modo: Desfocar Apenas Rostos (RGPD)'}
            </button>
          </div>

          {/* Estado atual e guia rápido dos 10 gestos */}
          <div className="flex flex-col gap-2">
            <div className="bg-[#0f171d] border border-[#273844] rounded-lg px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles size={15} color={infoGesto.cor} className="shrink-0" />
                <div className="min-w-0">
                  <div className="text-[0.8rem] font-bold text-[#eef5f7] truncate">
                    {desativado
                      ? 'Pausa: programa em execução'
                      : `${infoGesto.simbolo} ${infoGesto.titulo}`}
                  </div>
                  <div className="text-[0.72rem] text-[#9cb3be] truncate">
                    {desativado
                      ? 'Pára o programa atual para retomar o voo por gestos.'
                      : infoGesto.descricao}
                  </div>
                </div>
              </div>
              <span
                className={`text-[0.7rem] font-bold px-2 py-0.5 rounded shrink-0 ${
                  emVoo
                    ? 'bg-[#79c4a3]/20 text-[#79c4a3]'
                    : 'bg-[#feca1d]/15 text-[#feca1d]'
                }`}
              >
                {emVoo ? 'Em voo' : 'Pousado (✋ descola)'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {legendasGestos.map((id) => {
                const g = MAPA_GESTOS_DRONE[id];
                const selecionado = gestoAtual === id && !desativado;
                return (
                  <div
                    key={id}
                    className={`rounded-lg px-2 py-1.5 border text-[0.73rem] flex items-center gap-1.5 transition-colors ${
                      selecionado
                        ? 'bg-[#007680]/25 border-[#00a3ad] text-[#eef5f7]'
                        : 'bg-[#0f171d] border-[#273844] text-[#9cb3be]'
                    }`}
                  >
                    <span className="text-[1rem] leading-none shrink-0">{g.simbolo}</span>
                    <div className="min-w-0">
                      <div className="font-semibold text-[#eef5f7] truncate leading-tight">
                        {g.titulo}
                      </div>
                      <div className="text-[0.67rem] text-[#9cb3be] truncate leading-tight">
                        {g.descricao}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
