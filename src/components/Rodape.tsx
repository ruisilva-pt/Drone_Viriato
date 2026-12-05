import React from 'react';
import { LogoViriato } from './LogoViriato';

export function Rodape() {
  return (
    <footer className="border-t border-[#273844] bg-[#131c22] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-[0.85rem] text-[#9cb3be]">
      <div className="flex items-center gap-2.5">
        <LogoViriato compacto />
        <span>
          <strong className="text-[#eef5f7]">Elaborado por: Rui Silva</strong> — Escola Secundária
          Viriato (Abraveses, Viseu)
        </span>
      </div>
      <div>Simulador Drone Viriato · DJI Mini 5 Pro</div>
    </footer>
  );
}
