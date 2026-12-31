// A notificação que chega por cima do aparelho.
import { useCena } from '../comum/palco.tsx';
import { Linha, Paragrafo } from '../comum/texto.tsx';
import { Icone } from './icones.tsx';

type Props = { texto: string; origem: string; x: number; y: number; w: number; h: number; q: number; badalo: number };

export function Aviso({ texto, origem, x, y, w, h, q, badalo }: Props) {
  const baixo = h < 200;
  const { c, minimo } = useCena();
  if (q <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: 48, background: c.tinta, border: `4px solid ${c.cor1}`, boxSizing: 'border-box', boxShadow: `0 10px 0 ${c.sombra}`, display: 'flex', alignItems: 'center', gap: 30, padding: '0 34px', transform: `translateY(${-240 * (1 - q)}px) scale(${0.9 + 0.1 * q})`, opacity: Math.min(1, q * 3) }}>
      <div style={{ width: 120, height: 120, borderRadius: 36, background: c.cor2, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <div style={{ transform: `rotate(${badalo}deg)`, transformOrigin: '50% 15%' }}>
          <Icone nome="sino" tamanho={66} cor={c.tinta} />
        </div>
      </div>
      <div>
        <Linha texto={origem} largura={w - 210} tamanho={36} minimo={minimo} peso={600} cor={c.suaveNoPalco} />
        <Paragrafo texto={texto} largura={w - 230} altura={baixo ? 64 : 140} linhas={baixo ? 1 : 2} tamanho={baixo ? 50 : 58} minimo={minimo} peso={800} cor={c.claro} />
      </div>
    </div>
  );
}
