import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Copy, Download, Send, X } from 'lucide-react';
import { enviarRelatorioProfessor, RespostaRelatorioProfessor } from '../tutor/argosCliente';

interface ModalReportarProfessorProps {
  aberto: boolean;
  missaoId: string;
  missaoTitulo: string;
  nivelNome: string;
  nivelId: string;
  identificacao: string;
  codigoAtual: string;
  aoFechar: () => void;
}

const TIPOS_PROBLEMA = [
  'Dúvida na missão',
  'Erro no simulador 3D',
  'Resposta confusa do Argos',
  'Problema nos blocos ou Python',
  'Outro problema',
];

export function ModalReportarProfessor({
  aberto,
  missaoId,
  missaoTitulo,
  nivelNome,
  nivelId,
  identificacao,
  codigoAtual,
  aoFechar,
}: ModalReportarProfessorProps) {
  const [tipo, setTipo] = useState(TIPOS_PROBLEMA[0]);
  const [descricao, setDescricao] = useState('');
  const [incluirCodigo, setIncluirCodigo] = useState(true);
  const [aEnviar, setAEnviar] = useState(false);
  const [resultado, setResultado] = useState<RespostaRelatorioProfessor | null>(null);
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    if (aberto) {
      setResultado(null);
      setErro('');
      setCopiado(false);
    }
  }, [aberto]);

  if (!aberto) return null;

  const textoResumo = () =>
    [
      `Relatório Simulador Drone Viriato (${resultado?.id || 'RASCUNHO'})`,
      `Aluno: ${identificacao}`,
      `Nível: ${nivelNome}`,
      `Missão: ${missaoTitulo} (${missaoId})`,
      `Tipo: ${tipo}`,
      `Descrição: ${descricao.trim()}`,
      incluirCodigo && codigoAtual.trim() ? `\nCódigo atual:\n${codigoAtual.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n');

  const submeter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      setErro('Escreve uma pequena descrição do que aconteceu.');
      return;
    }
    setAEnviar(true);
    setErro('');
    try {
      const resp = await enviarRelatorioProfessor({
        tipo,
        descricao,
        missaoId,
        nivelId,
        identificacao,
        codigoSnippet: incluirCodigo ? codigoAtual : '',
      });
      setResultado(resp);
    } catch {
      setErro('Não foi possível enviar agora. Tenta copiar o resumo para entregar ao professor.');
    } finally {
      setAEnviar(false);
    }
  };

  const copiarResumo = async () => {
    try {
      await navigator.clipboard.writeText(textoResumo());
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  };

  const descarregarTxt = () => {
    const blob = new Blob([textoResumo()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `relatorio-viriato-${missaoId}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-reportar"
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-[#131c22] border border-[#273844] rounded-2xl max-w-[520px] w-full p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 mb-3 border-b border-[#273844] pb-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={21} color="#F57B20" className="shrink-0" />
            <div>
              <h2 id="titulo-reportar" className="m-0 text-[1.05rem] font-bold text-[#eef5f7]">
                Reportar Problema ao Professor
              </h2>
              <p className="m-0 text-[0.78rem] text-[#9cb3be]">
                {identificacao} · {nivelNome} · {missaoTitulo}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar janela de reporte"
            className="bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#9cb3be] hover:text-[#eef5f7] border border-[#273844] rounded-lg p-1.5 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {resultado ? (
          <div className="space-y-3">
            <div className="bg-[#79c4a3]/15 border border-[#79c4a3] rounded-xl p-3.5 flex items-start gap-2.5 text-[0.86rem] text-[#eef5f7]">
              <CheckCircle2 size={20} color="#79C4A3" className="shrink-0 mt-0.5" />
              <div>
                <strong>Relatório registado ({resultado.id})</strong>
                <p className="m-0 mt-1 text-[#c7d6de]">
                  {resultado.guardadoLocalmente
                    ? 'O relatório foi guardado localmente. Podes copiá-lo ou descarregá-lo abaixo para entregar ao teu professor.'
                    : 'O relatório foi enviado e guardado com sucesso para o professor.'}
                </p>
                {resultado.dadosFiltrados.length > 0 && (
                  <p className="m-0 mt-1 text-[0.78rem] text-[#feca1d]">
                    Nota: dados pessoais sensíveis ({resultado.dadosFiltrados.join(', ')}) foram
                    ocultados automaticamente.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={copiarResumo}
                className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-2 text-[0.82rem] font-semibold cursor-pointer"
              >
                <Copy size={14} /> {copiado ? 'Copiado!' : 'Copiar para enviar'}
              </button>
              <button
                type="button"
                onClick={descarregarTxt}
                className="inline-flex items-center gap-1.5 bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] border border-[#273844] rounded-lg px-3 py-2 text-[0.82rem] font-semibold cursor-pointer"
              >
                <Download size={14} /> Descarregar .txt
              </button>
              <button
                type="button"
                onClick={aoFechar}
                className="bg-[#007680] hover:bg-[#00a3ad] text-white border-0 rounded-lg px-4 py-2 text-[0.82rem] font-bold cursor-pointer"
              >
                Concluir
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submeter} className="space-y-3">
            <label className="block">
              <span className="text-[0.82rem] text-[#eef5f7] font-semibold block mb-1">
                Tipo de problema
              </span>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="w-full bg-[#0c1216] border border-[#273844] rounded-lg px-3 py-2 text-[0.88rem] text-[#eef5f7] cursor-pointer"
              >
                {TIPOS_PROBLEMA.map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[0.82rem] text-[#eef5f7] font-semibold block mb-1">
                O que aconteceu?
              </span>
              <textarea
                rows={4}
                maxLength={1500}
                value={descricao}
                onChange={(e) => {
                  setDescricao(e.target.value);
                  setErro('');
                }}
                placeholder="Explica a tua dúvida ou o erro que encontraste (sem incluir moradas, telefones ou palavras-passe)..."
                className="w-full bg-[#0c1216] border border-[#273844] focus:border-[#00a3ad] rounded-lg px-3 py-2 text-[0.88rem] text-[#eef5f7] outline-none resize-y"
              />
            </label>

            <label className="flex items-center gap-2 text-[0.8rem] text-[#c7d6de] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={incluirCodigo}
                onChange={(e) => setIncluirCodigo(e.target.checked)}
                className="accent-[#f57b20] cursor-pointer"
              />
              <span>Incluir o meu código/blocos atuais da missão para ajudar o professor</span>
            </label>

            {erro && (
              <div role="alert" className="text-[0.8rem] text-[#ef4444]">
                {erro}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={aoFechar}
                className="bg-[#1a262e] text-[#eef5f7] border border-[#273844] rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={aEnviar}
                className="inline-flex items-center gap-1.5 bg-[#f57b20] hover:bg-[#ff8d38] text-[#0c1216] border-0 rounded-lg px-4 py-2 text-[0.82rem] font-extrabold cursor-pointer disabled:opacity-60"
              >
                <Send size={14} /> {aEnviar ? 'A enviar...' : 'Enviar ao professor'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
