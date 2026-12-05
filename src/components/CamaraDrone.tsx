import React, { useEffect, useRef } from 'react';
import { Camera, Thermometer } from 'lucide-react';
import { Mundo3D } from '../mundo';

interface CamaraDroneProps {
  mundoRef: React.MutableRefObject<Mundo3D | null>;
  inclinacao: number;
  zoom: number;
  modoTermico: boolean;
  aoAlternarTermico?: () => void;
  aoTirarFoto?: (canvas: HTMLCanvasElement | null) => void;
}

export function CamaraDrone({
  mundoRef,
  inclinacao,
  zoom,
  modoTermico,
  aoAlternarTermico,
  aoTirarFoto,
}: CamaraDroneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (mundoRef.current && canvasRef.current) {
      mundoRef.current.definirCanvasFpv(canvasRef.current);
    }
  });

  return (
    <div className="bg-[#131c22] border border-[#273844] rounded-xl p-2.5">
      <div className="flex items-center justify-between gap-2 mb-2 text-[0.85rem]">
        <strong className="inline-flex items-center gap-1.5 text-[#eef5f7]">
          <Camera size={16} color={modoTermico ? '#FECA1D' : '#F57B20'} /> Câmara de Bordo
        </strong>
        <div className="flex items-center gap-1.5">
          {aoAlternarTermico && (
            <button
              type="button"
              onClick={aoAlternarTermico}
              title="Ligar ou desligar câmara térmica"
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[0.72rem] font-semibold cursor-pointer transition-colors ${
                modoTermico
                  ? 'bg-[#f57b20] border-[#feca1d] text-[#0c1216]'
                  : 'bg-[#1a262e] border-[#273844] text-[#9cb3be] hover:text-[#eef5f7]'
              }`}
            >
              <Thermometer size={12} /> {modoTermico ? 'Térmica ON' : 'Térmica'}
            </button>
          )}
          <span className="text-[#9cb3be] text-[0.75rem] tabular-nums">
            {inclinacao}° · {zoom}x
          </span>
        </div>
      </div>

      <div className="relative rounded-lg overflow-hidden bg-[#070b0e]">
        <canvas
          ref={canvasRef}
          width={240}
          height={150}
          aria-label={
            modoTermico
              ? 'Imagem térmica em direto da câmara do drone'
              : 'Imagem em direto da câmara do drone'
          }
          className="w-full h-auto block"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none flex items-center justify-center"
        >
          <div
            className={`w-[18px] h-[18px] border rounded-full ${
              modoTermico ? 'border-[#ffffff]/75' : 'border-[#feca1d]/55'
            }`}
          />
        </div>
      </div>

      {aoTirarFoto && (
        <button
          type="button"
          onClick={() => aoTirarFoto(canvasRef.current)}
          className="mt-2 w-full py-1.5 px-2 rounded-lg border border-[#273844] bg-[#1a262e] hover:border-[#00a3ad]/60 text-[#eef5f7] text-[0.8rem] font-medium cursor-pointer transition-colors"
        >
          Captar fotografia
        </button>
      )}
    </div>
  );
}
