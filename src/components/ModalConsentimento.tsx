import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';

interface ModalConsentimentoProps {
  aberto: boolean;
  codigoAluno: string;
  nomeAtual?: string;
  consentimentoAtual?: boolean;
  aoFechar: () => void;
  aoGuardarNome: (nome: string) => void;
  aoApagarNome: () => void;
}

export function ModalConsentimento({
  aberto,
  codigoAluno,
  nomeAtual = '',
  consentimentoAtual = false,
  aoFechar,
  aoGuardarNome,
  aoApagarNome,
}: ModalConsentimentoProps) {
  const [nome, setNome] = useState(nomeAtual);
  const [consentiu, setConsentiu] = useState(consentimentoAtual);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (aberto) {
      setNome(nomeAtual);
      setConsentiu(consentimentoAtual);
      setErro('');
    }
  }, [aberto, nomeAtual, consentimentoAtual]);

  if (!aberto) return null;

  const submeter = (e: React.FormEvent) => {
    e.preventDefault();
    const limpo = nome.trim();
    if (!consentiu) {
      setErro('Assinala a caixa de consentimento informado para guardar o nome.');
      return;
    }
    if (limpo.length < 2) {
      setErro('Escreve pelo menos 2 caracteres para o teu código ou alcunha curta.');
      return;
    }
    aoGuardarNome(limpo.slice(0, 40));
    aoFechar();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-consentimento"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-[#131c22] border border-[#273844] rounded-2xl max-w-[520px] w-full p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-3 border-b border-[#273844] pb-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={22} color="#79C4A3" className="shrink-0" />
            <div>
              <h2 id="titulo-consentimento" className="m-0 text-[1.05rem] font-bold text-[#eef5f7]">
                Consentimento Informado — Identificação Opcional
              </h2>
              <p className="m-0 text-[0.78rem] text-[#9cb3be]">
                Código anónimo ativo: <strong className="text-[#feca1d]">{codigoAluno}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar janela de consentimento"
            className="bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#9cb3be] hover:text-[#eef5f7] border border-[#273844] rounded-lg p-1.5 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="bg-[#0f171d] border border-[#273844] rounded-xl p-3.5 text-[0.83rem] text-[#c7d6de] space-y-2 mb-4">
          <p className="m-0">
            <strong className="text-[#eef5f7]">1. Totalmente opcional:</strong> Podes usar todo o
            simulador e o tutor Argos de forma anónima, apenas com o teu código ({codigoAluno}).
          </p>
          <p className="m-0">
            <strong className="text-[#eef5f7]">2. Armazenamento apenas local:</strong> Se
            escolheres personalizar o teu código (sem escreveres o nome completo), ele fica guardado
            apenas neste navegador para os relatórios enviados ao professor.
          </p>
          <p className="m-0">
            <strong className="text-[#eef5f7]">3. Privacidade com a IA:</strong> O teu nome e dados
            pessoais não são enviados ao modelo de Inteligência Artificial.
          </p>
          <p className="m-0">
            <strong className="text-[#eef5f7]">4. Direito a apagar:</strong> Podes apagar o teu
            nome e retirar o consentimento a qualquer momento neste ecrã ou na barra superior.
          </p>
        </div>

        <form onSubmit={submeter} className="space-y-3">
          <div
            role="note"
            className="bg-[#feca1d]/12 border border-[#feca1d]/45 rounded-lg px-3 py-2 text-[0.82rem] font-semibold text-[#feca1d] flex items-center gap-2"
          >
            <AlertTriangle size={15} className="shrink-0" />
            <span>Usa só o teu código. Não escrevas o teu nome completo.</span>
          </div>

          <label className="block">
            <span className="text-[0.82rem] text-[#eef5f7] font-semibold block mb-1">
              Identificar-se (opcional)
            </span>
            <input
              type="text"
              maxLength={40}
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                setErro('');
              }}
              placeholder={`Ex.: ${codigoAluno}`}
              className="w-full bg-[#0c1216] border border-[#273844] focus:border-[#00a3ad] rounded-lg px-3 py-2 text-[0.9rem] text-[#eef5f7] outline-none"
            />
          </label>

          <label className="flex items-start gap-2.5 cursor-pointer text-[0.82rem] text-[#eef5f7] select-none">
            <input
              type="checkbox"
              checked={consentiu}
              onChange={(e) => {
                setConsentiu(e.target.checked);
                setErro('');
              }}
              className="mt-1 accent-[#79c4a3] cursor-pointer"
            />
            <span>
              Li e compreendi as condições acima e dou o meu consentimento informado (ou do meu
              encarregado de educação) para guardar este nome localmente.
            </span>
          </label>

          {erro && (
            <div role="alert" className="text-[0.8rem] text-[#ef4444] font-medium">
              {erro}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {nomeAtual ? (
              <button
                type="button"
                onClick={() => {
                  aoApagarNome();
                  aoFechar();
                }}
                className="inline-flex items-center gap-1.5 bg-[#ef4444]/15 hover:bg-[#ef4444]/25 text-[#ef4444] border border-[#ef4444]/40 rounded-lg px-3 py-2 text-[0.82rem] font-semibold cursor-pointer transition-colors"
              >
                <Trash2 size={15} /> Apagar o meu nome
              </button>
            ) : (
              <span className="text-[0.76rem] text-[#9cb3be]">Podes continuar anónimo.</span>
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={aoFechar}
                className="bg-[#1a262e] text-[#eef5f7] border border-[#273844] rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 bg-[#007680] hover:bg-[#00a3ad] text-white border-0 rounded-lg px-4 py-2 text-[0.82rem] font-bold cursor-pointer transition-colors"
              >
                <UserCheck size={15} /> Guardar nome
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
