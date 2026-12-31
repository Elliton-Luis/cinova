// Um celular de desenho: moldura de tinta chapada e sombra dura. O conteúdo vem em pixels da tela.
import type { ReactNode } from 'react';
import { COR } from '../comum/paleta.ts';
import type { Caixa } from '../comum/quadro.ts';

const BORDA = 22;

export const telaDoCelular = (c: Caixa) => ({ w: c.w - 2 * BORDA, h: c.h - 2 * BORDA });

export function Celular({ caixa, children }: { caixa: Caixa; children: ReactNode }) {
  const tela = telaDoCelular(caixa);
  return (
    <div style={{ position: 'absolute', left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h, background: COR.tinta, borderRadius: 74, boxShadow: '0 22px 0 rgba(22,19,15,0.28)' }}>
      <div style={{ position: 'absolute', left: BORDA, top: BORDA, width: tela.w, height: tela.h, background: COR.creme, borderRadius: 54, overflow: 'hidden' }}>
        {children}
      </div>
      <div style={{ position: 'absolute', left: caixa.w / 2 - 70, top: BORDA + 12, width: 140, height: 30, background: COR.tinta, borderRadius: 15 }} />
    </div>
  );
}
