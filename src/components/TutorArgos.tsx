import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LogoArgos } from './LogoArgos';
import { Missao } from '../missoes';
import { OrigemRespostaArgos, perguntarAoArgos } from '../tutor/argosCliente';

interface MensagemChat {
  id: string;
  papel: 'aluno' | 'argos';
  texto: string;
  grauPista?: 1 | 2 | 3;
  origem?: OrigemRespostaArgos;
  solucaoFiltrada?: boolean;
}

interface TutorArgosProps {
  aberto: boolean;
  aoAlternar: () => void;
  aoFechar: () => void;
  missao: Missao;
  nivelId: string;
  nivelNome: string;
  codigoAtual: string;
  estadoTarefas: boolean[];
  identificacao: string;
  aoAbrirConsentimento: () => void;
  aoAbrirReportar: () => void;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function obterSpeechRecognition(): (new () => BrowserSpeechRecognition) | null {
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

const ETIQUETAS_GRAU: Record<1 | 2 | 3, { titulo: string; resumo: string }> = {
  1: { titulo: 'Grau 1', resumo: 'Orientação' },
  2: { titulo: 'Grau 2', resumo: 'Comandos' },
  3: { titulo: 'Grau 3', resumo: 'Passo guiado' },
};

export function TutorArgos({
  aberto,
  aoAlternar,
  aoFechar,
  missao,
  nivelId,
  nivelNome,
  codigoAtual,
  estadoTarefas,
  identificacao,
  aoAbrirConsentimento,
  aoAbrirReportar,
}: TutorArgosProps) {
  const [grauPista, setGrauPista] = useState<1 | 2 | 3>(1);
  const [mensagens, setMensagens] = useState<MensagemChat[]>([
    {
      id: 'boas-vindas',
      papel: 'argos',
      texto:
        'Olá! Sou o Argos, o teu tutor de voo em Português de Portugal. Posso dar-te pistas por graus sem revelar a solução completa. Em que passo precisas de ajuda ?',
      grauPista: 1,
    },
  ]);
  const [textoInput, setTextoInput] = useState('');
  const [aPensar, setAPensar] = useState(false);
  const [avisoPrivacidade, setAvisoPrivacidade] = useState<string | null>(null);
  const [vozAtiva, setVozAtiva] = useState(true);
  const [confirmarMicAberto, setConfirmarMicAberto] = useState(false);
  const [aOuvirMic, setAOuvirMic] = useState(false);
  const [avisoMic, setAvisoMic] = useState<string | null>(null);

  const listaRef = useRef<HTMLDivElement | null>(null);
  const reconhecimentoRef = useRef<BrowserSpeechRecognition | null>(null);

  // Atalho de teclado T para abrir/fechar o tutor Argos (e Escape para fechar)
  useEffect(() => {
    const aoPremirTecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const alvo = e.target;
      if (alvo instanceof HTMLElement) {
        const tag = alvo.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || alvo.isContentEditable) {
          return;
        }
      }

      if (e.code === 'KeyT' && !e.repeat) {
        e.preventDefault();
        aoAlternar();
      } else if (e.key === 'Escape' && aberto) {
        aoFechar();
      }
    };

    window.addEventListener('keydown', aoPremirTecla);
    return () => window.removeEventListener('keydown', aoPremirTecla);
  }, [aberto, aoAlternar, aoFechar]);

  useEffect(() => {
    if (listaRef.current) {
      listaRef.current.scrollTop = listaRef.current.scrollHeight;
    }
  }, [mensagens, aPensar, aberto]);

  useEffect(() => {
    return () => {
      reconhecimentoRef.current?.stop();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const falarTextoPt = (texto: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const textoParaVoz = texto.replace(/\bArgos\b/gi, 'Árgos');
    const fala = new SpeechSynthesisUtterance(textoParaVoz);
    fala.lang = 'pt-PT';
    const vozes = window.speechSynthesis.getVoices();
    const vozPtPt =
      vozes.find((v) => v.lang.toLowerCase() === 'pt-pt') ||
      vozes.find((v) => v.lang.toLowerCase().startsWith('pt-pt')) ||
      vozes.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (vozPtPt) fala.voice = vozPtPt;
    fala.rate = 0.98;
    window.speechSynthesis.speak(fala);
  };

  const enviarPergunta = async (perguntaBruta: string, grauForcado?: 1 | 2 | 3) => {
    const pergunta = perguntaBruta.trim();
    if (!pergunta || aPensar) return;

    const grauUsado = grauForcado ?? grauPista;
    setTextoInput('');
    setAvisoPrivacidade(null);

    const idAluno = `a-${Date.now()}`;
    const novasMensagens: MensagemChat[] = [
      ...mensagens,
      { id: idAluno, papel: 'aluno', texto: pergunta },
    ];
    setMensagens(novasMensagens);
    setAPensar(true);

    try {
      const resp = await perguntarAoArgos({
        mensagem: pergunta,
        missaoId: missao.id,
        missaoTitulo: missao.titulo,
        missaoObjetivo: missao.objetivo,
        nivelId,
        grauPista: grauUsado,
        codigoAtual,
        estadoTarefas,
        historico: novasMensagens.slice(-6).map((m) => ({
          papel: m.papel,
          texto: m.texto,
        })),
      });

      if (resp.dadosFiltrados.length > 0) {
        setAvisoPrivacidade(
          `Dados pessoais protegidos antes do envio (${resp.dadosFiltrados.join(', ')}).`
        );
      }

      const msgArgos: MensagemChat = {
        id: `g-${Date.now()}`,
        papel: 'argos',
        texto: resp.resposta,
        grauPista: grauUsado,
        origem: resp.origem,
        solucaoFiltrada: resp.solucaoFiltrada,
      };
      setMensagens((prev) => [...prev, msgArgos]);

      if (vozAtiva) {
        falarTextoPt(resp.resposta);
      }
    } finally {
      setAPensar(false);
    }
  };

  const pedirPistaGradual = () => {
    const proximoGrau = grauPista;
    const pergunta =
      nivelId === 'pre-escolar'
        ? `Preciso de uma pista (grau ${proximoGrau}) para esta missão.`
        : `Podes dar-me uma pista de grau ${proximoGrau} para "${missao.titulo}" sem me dares a solução?`;
    void enviarPergunta(pergunta, proximoGrau);
    if (grauPista < 3) {
      setGrauPista((g) => (g === 1 ? 2 : 3));
    }
  };

  const iniciarReconhecimentoVoz = () => {
    setConfirmarMicAberto(false);
    setAvisoMic(null);

    const SpeechRec = obterSpeechRecognition();
    if (!SpeechRec) {
      setAvisoMic('Este navegador não suporta ditado por voz em Português. Escreve a tua pergunta.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'pt-PT';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcricao = ev.results?.[0]?.[0]?.transcript || '';
        if (transcricao.trim()) {
          setTextoInput((atual) => (atual ? `${atual} ${transcricao}` : transcricao));
        }
      };
      rec.onerror = () => {
        setAOuvirMic(false);
        setAvisoMic('Não foi possível captar áudio do microfone.');
      };
      rec.onend = () => {
        setAOuvirMic(false);
      };
      reconhecimentoRef.current = rec;
      setAOuvirMic(true);
      rec.start();
    } catch {
      setAOuvirMic(false);
      setAvisoMic('Não foi possível ativar o microfone.');
    }
  };

  const pararMicrofone = () => {
    reconhecimentoRef.current?.stop();
    setAOuvirMic(false);
  };

  const etiquetaOrigem = (origem?: OrigemRespostaArgos) => {
    if (origem === 'gemini-leve') return 'Gemini Lite (alternativa)';
    if (origem === 'regras-locais') return 'Regras locais';
    if (origem === 'gemini-principal') return 'Gemini';
    return null;
  };

  return (
    <>
      {/* Botão flutuante para abrir/fechar o Tutor Argos (atalho T) */}
      <button
        type="button"
        onClick={aoAlternar}
        aria-expanded={aberto}
        aria-label={aberto ? 'Fechar tutor Argos (tecla T)' : 'Abrir tutor Argos (tecla T)'}
        title="Tutor Argos (tecla T)"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 bg-[#131c22] hover:bg-[#1a262e] border-2 border-[#00a3ad] hover:border-[#feca1d] text-[#eef5f7] rounded-full pl-2.5 pr-4 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)] cursor-pointer transition-colors"
      >
        <LogoArgos tamanho={34} ativo={aberto} aPensar={aPensar} />
        <div className="text-left leading-tight">
          <span className="font-extrabold text-[0.9rem] block">Argos</span>
          <span className="text-[0.7rem] text-[#79c4a3] font-semibold">Tutor · Tecla T</span>
        </div>
      </button>

      {/* Janela do Tutor Argos */}
      {aberto && (
        <aside
          aria-label="Tutor Argos de Inteligência Artificial"
          className="fixed bottom-20 right-4 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[420px] max-h-[80vh] flex flex-col bg-[#131c22] border border-[#00a3ad]/70 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.65)] overflow-hidden"
        >
          {/* Cabeçalho com logótipo animado e ações */}
          <div className="bg-[#1a262e] border-b border-[#273844] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <LogoArgos tamanho={36} ativo aPensar={aPensar} />
              <div className="min-w-0">
                <strong className="text-[0.96rem] text-[#eef5f7] block truncate">
                  Tutor Argos
                </strong>
                <span className="text-[0.72rem] text-[#9cb3be] block truncate">
                  {identificacao} · {nivelNome}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const proximo = !vozAtiva;
                  setVozAtiva(proximo);
                  if (!proximo && 'speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                  }
                }}
                title={vozAtiva ? 'Desligar voz em pt-PT' : 'Ligar voz em pt-PT'}
                aria-label={vozAtiva ? 'Desligar voz em português' : 'Ligar voz em português'}
                className={`p-1.5 rounded-lg border cursor-pointer ${
                  vozAtiva
                    ? 'bg-[#007680] border-[#00a3ad] text-white'
                    : 'bg-[#131c22] border-[#273844] text-[#9cb3be]'
                }`}
              >
                {vozAtiva ? <Volume2 size={15} /> : <VolumeX size={15} />}
              </button>

              <button
                type="button"
                onClick={aoAbrirConsentimento}
                title="Identificação opcional e consentimento"
                aria-label="Gerir identificação opcional"
                className="p-1.5 rounded-lg border border-[#273844] bg-[#131c22] hover:border-[#00a3ad]/60 text-[#79c4a3] cursor-pointer"
              >
                <UserCheck size={15} />
              </button>

              <button
                type="button"
                onClick={aoAbrirReportar}
                title="Reportar problema ao professor"
                aria-label="Reportar problema ao professor"
                className="p-1.5 rounded-lg border border-[#273844] bg-[#131c22] hover:border-[#f57b20]/60 text-[#f57b20] cursor-pointer"
              >
                <AlertTriangle size={15} />
              </button>

              <button
                type="button"
                onClick={aoFechar}
                aria-label="Fechar Argos"
                className="p-1.5 rounded-lg border border-[#273844] bg-[#131c22] text-[#9cb3be] hover:text-[#eef5f7] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Aviso permanente obrigatório de que é uma Inteligência Artificial */}
          <div
            role="note"
            className="bg-[#feca1d]/12 border-b border-[#feca1d]/35 px-3.5 py-2 flex items-start gap-2 text-[0.75rem] text-[#f9e79f]"
          >
            <Bot size={15} className="shrink-0 mt-0.5 text-[#feca1d]" />
            <span>
              <strong>Aviso permanente (IA):</strong> O Argos é uma Inteligência Artificial
              educativa. Pode cometer erros e não substitui o teu professor.
            </span>
          </div>

          {/* Pistas por Graus */}
          <div className="bg-[#0f171d] border-b border-[#273844] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1" role="group" aria-label="Grau das pistas">
              {([1, 2, 3] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrauPista(g)}
                  className={`px-2 py-1 rounded-md text-[0.72rem] font-semibold cursor-pointer border transition-colors ${
                    grauPista === g
                      ? 'bg-[#007680] border-[#00a3ad] text-white'
                      : 'bg-[#131c22] border-[#273844] text-[#9cb3be] hover:text-[#eef5f7]'
                  }`}
                >
                  {ETIQUETAS_GRAU[g].titulo}: {ETIQUETAS_GRAU[g].resumo}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={pedirPistaGradual}
              disabled={aPensar}
              className="inline-flex items-center gap-1 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-md px-2.5 py-1 text-[0.74rem] font-extrabold cursor-pointer disabled:opacity-60"
            >
              <Sparkles size={13} /> Pedir pista
            </button>
          </div>

          {/* Lista de mensagens */}
          <div
            ref={listaRef}
            className="flex-1 overflow-y-auto p-3 space-y-2.5 min-h-[210px] max-h-[340px]"
          >
            {mensagens.map((msg) => {
              const fonte = etiquetaOrigem(msg.origem);
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.papel === 'aluno' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3 py-2 text-[0.84rem] whitespace-pre-wrap ${
                      msg.papel === 'aluno'
                        ? 'bg-[#007680] text-white'
                        : 'bg-[#1a262e] border border-[#273844] text-[#eef5f7]'
                    }`}
                  >
                    {msg.texto}
                  </div>
                  {msg.papel === 'argos' && (
                    <div className="flex items-center gap-2 mt-1 text-[0.68rem] text-[#9cb3be]">
                      {msg.grauPista && <span>Grau {msg.grauPista}</span>}
                      {fonte && <span>· {fonte}</span>}
                      {msg.solucaoFiltrada && (
                        <span className="text-[#feca1d]">· Solução completa bloqueada</span>
                      )}
                      <button
                        type="button"
                        onClick={() => falarTextoPt(msg.texto)}
                        className="text-[#00a3ad] hover:underline bg-transparent border-0 p-0 cursor-pointer text-[0.68rem]"
                      >
                        Ouvir (pt-PT)
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {aPensar && (
              <div className="text-[0.8rem] text-[#79c4a3] italic">
                O Argos está a preparar uma pista...
              </div>
            )}
          </div>

          {/* Avisos de privacidade / microfone */}
          {avisoPrivacidade && (
            <div className="mx-3 mb-2 px-2.5 py-1.5 rounded-lg bg-[#79c4a3]/15 border border-[#79c4a3]/50 text-[0.74rem] text-[#79c4a3] flex items-center gap-1.5">
              <ShieldAlert size={14} className="shrink-0" />
              <span>{avisoPrivacidade}</span>
            </div>
          )}

          {avisoMic && (
            <div className="mx-3 mb-2 px-2.5 py-1.5 rounded-lg bg-[#f57b20]/15 border border-[#f57b20]/50 text-[0.74rem] text-[#feca1d]">
              {avisoMic}
            </div>
          )}

          {/* Confirmação explícita antes de ativar o microfone */}
          {confirmarMicAberto && (
            <div
              role="alertdialog"
              aria-label="Confirmar ativação do microfone"
              className="mx-3 mb-2 p-2.5 rounded-xl bg-[#0f171d] border border-[#00a3ad] text-[0.78rem] text-[#eef5f7] space-y-2"
            >
              <p className="m-0">
                <strong>Confirmar microfone (pt-PT):</strong> O microfone será ativado apenas para
                transcrever a tua pergunta ao Argos em português de Portugal. Nenhum áudio é gravado.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmarMicAberto(false)}
                  className="bg-[#1a262e] text-[#eef5f7] border border-[#273844] rounded-md px-2.5 py-1 text-[0.75rem] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={iniciarReconhecimentoVoz}
                  className="bg-[#007680] hover:bg-[#00a3ad] text-white border-0 rounded-md px-2.5 py-1 text-[0.75rem] font-bold cursor-pointer"
                >
                  Confirmar e Ativar Microfone
                </button>
              </div>
            </div>
          )}

          {/* Barra de envio */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void enviarPergunta(textoInput);
            }}
            className="border-t border-[#273844] p-2.5 bg-[#0f171d] flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => {
                if (aOuvirMic) {
                  pararMicrofone();
                } else {
                  setConfirmarMicAberto(true);
                }
              }}
              aria-label={aOuvirMic ? 'Parar microfone' : 'Falar com o Argos (pedir confirmação)'}
              title={aOuvirMic ? 'Parar microfone' : 'Perguntar por voz em pt-PT'}
              className={`p-2 rounded-lg border cursor-pointer shrink-0 transition-colors ${
                aOuvirMic
                  ? 'bg-[#ef4444]/20 border-[#ef4444] text-[#ef4444]'
                  : 'bg-[#1a262e] border-[#273844] text-[#9cb3be] hover:text-[#eef5f7]'
              }`}
            >
              {aOuvirMic ? <MicOff size={16} /> : <Mic size={16} />}
            </button>

            <input
              type="text"
              maxLength={600}
              value={textoInput}
              onChange={(e) => setTextoInput(e.target.value)}
              placeholder={
                aOuvirMic ? 'A ouvir em português de Portugal...' : 'Pergunta algo ao Argos...'
              }
              className="flex-1 bg-[#131c22] border border-[#273844] focus:border-[#00a3ad] rounded-lg px-2.5 py-2 text-[0.84rem] text-[#eef5f7] outline-none min-w-0"
            />

            <button
              type="submit"
              disabled={aPensar || !textoInput.trim()}
              aria-label="Enviar pergunta ao Argos"
              className="p-2 rounded-lg bg-[#007680] hover:bg-[#00a3ad] text-white border-0 cursor-pointer shrink-0 disabled:opacity-50"
            >
              <Send size={16} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
