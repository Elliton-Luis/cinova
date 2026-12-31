// O aparelho do produto: celular em 9:16, janela em 16:9. A sombra é curta, dura e na cor 1.
import type { ReactNode } from 'react';
import type { Retangulo } from '../comum/quadro.ts';
import { useCena } from '../comum/palco.tsx';

type Props = { montagem?: number; children?: ReactNode };

export const posto = (r: Retangulo) => ({ position: 'absolute' as const, left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: r.r });

export function Aparelho({ montagem = 1, children }: Props) {
  const { c, tema, aparelho, tela, deitado } = useCena();
  const falta = 1 - montagem;
  return (
    <>
      <div style={{ ...posto(aparelho), background: c.cor1, transform: `translate(${18 * montagem}px, ${22 * montagem}px)`, opacity: montagem }} />
      {!deitado ? (
        <div style={{ position: 'absolute', opacity: montagem }}>
          {[[aparelho.x - 8, 190, 90], [aparelho.x - 8, 310, 140], [aparelho.x + aparelho.w, 270, 180]].map(([x, y, h], i) => (
            <div key={i} style={{ position: 'absolute', left: x + (i < 2 ? -1 : 1) * 80 * falta, top: aparelho.y + y, width: 8, height: h, borderRadius: 4, background: tema.borda }} />
          ))}
        </div>
      ) : null}
      <div style={{ ...posto(aparelho), background: tema.borda, opacity: Math.min(1, montagem * 3), transform: `scale(${1 + 0.09 * falta})` }} />
      <div style={{ ...posto(tela), background: c.tela, overflow: 'hidden' }}>{children}</div>
    </>
  );
}
