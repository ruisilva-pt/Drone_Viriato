import React from 'react';
import { MotorPython } from '../api';

interface EditorPythonProps {
  codigo: string;
  aoAlterar?: (novoCodigo: string) => void;
  linhaAtiva?: number | null;
  somenteLeitura?: boolean;
  motorAtivo?: MotorPython;
}

export function EditorPython({
  codigo,
  aoAlterar,
  linhaAtiva = null,
  somenteLeitura = false,
  motorAtivo = 'a-preparar',
}: EditorPythonProps) {
  const linhas = codigo.split('\n');

  const etiquetaMotor =
    motorAtivo === 'pyodide'
      ? 'Pyodide (Python 3)'
      : motorAtivo === 'js-local'
      ? 'Python Local (JS)'
      : 'Python';

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0b1116] border border-[#273844] rounded-[10px] overflow-hidden">
      <div className="flex justify-between items-center px-3 py-1.5 bg-[#1a262e] border-b border-[#273844] text-[0.8rem] text-[#9cb3be]">
        <span>{somenteLeitura ? 'Python gerado em direto pelos blocos' : 'Editor Python'}</span>
        <span
          className={`font-semibold ${
            motorAtivo === 'js-local' ? 'text-[#feca1d]' : 'text-[#79c4a3]'
          }`}
        >
          {etiquetaMotor}
        </span>
      </div>

      <div className="relative flex-1 flex overflow-auto">
        <div
          aria-hidden="true"
          className="py-2.5 px-2 bg-[#0f171d] border-r border-[#273844] text-[#5f7683] font-mono-code text-[0.88rem] leading-[1.5] text-right select-none min-w-[38px] tabular-nums"
        >
          {linhas.map((_, idx) => {
            const num = idx + 1;
            const ativa = linhaAtiva === num;
            return (
              <div
                key={num}
                className={`pr-1 rounded-[3px] ${
                  ativa ? 'bg-[#feca1d]/22 text-[#feca1d] font-bold' : 'text-[#5f7683]'
                }`}
              >
                {num}
              </div>
            );
          })}
        </div>

        <textarea
          value={codigo}
          onChange={(e) => aoAlterar?.(e.target.value)}
          readOnly={somenteLeitura}
          spellCheck={false}
          aria-label="Código Python do drone"
          className="flex-1 w-full py-2.5 px-3 bg-transparent text-[#e5f1f5] border-0 resize-none outline-none font-mono-code text-[0.88rem] leading-[1.5] whitespace-pre overflow-x-auto"
        />
      </div>
    </div>
  );
}
