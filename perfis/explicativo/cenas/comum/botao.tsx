// O próximo passo como botão, que recebe um toque.
import { fundoComLetra } from '../../../_base/cor.ts';
import { useTela } from '../../../_base/tela.ts';
import { MAO } from '../desenhos/celular.tsx';
import { traco } from '../desenhos/traco.tsx';
import { useCena } from './palco.tsx';
import { chegar, misto, pulso, suave } from './ritmo.ts';
import { Frase } from './texto.tsx';

const LARGURA = 900;
const ALTURA = 150;

export function Botao({ texto, y, toque }: { texto: string; y: number; toque: number }) {
  const { tema, c, largura, altura, t } = useCena();
  const { minimo } = useTela();
  const cores = fundoComLetra(c.cor1, c.branco, tema.texto);
  const aperto = 1 - 0.07 * pulso(t, toque - 0.08, toque + 0.3);
  const entra = chegar(t, 0.2, 0.7);
  // A mão vem de baixo, toca na ponta do botão e sai: parada, ela cobriria o contato.
  const vai = suave(t, toque - 0.7, toque - 0.05);
  const volta = suave(t, toque + 0.3, toque + 0.9);
  const x = misto(misto(largura / 2 + 520, largura / 2 + 330, vai), largura / 2 + 620, volta);
  const yMao = misto(misto(y + 420, y + 92, vai), y + 330, volta);
  return (
    <>
      <div style={{ position: 'absolute', left: (largura - LARGURA) / 2, top: y, width: LARGURA, height: ALTURA, borderRadius: ALTURA / 2, background: cores.fundo, border: `6px solid ${c.linha}`, boxShadow: `0 ${10 * aperto}px 0 ${c.linha}`, boxSizing: 'border-box', transform: `translateY(${(1 - entra) * 40}px) scale(${aperto})` }}>
        <Frase texto={texto} y={9} altura={ALTURA - 30} largura={LARGURA - 120} centro={(LARGURA - 12) / 2} maximo={66} minimo={minimo} fonte={tema.fonte_titulo} peso={800} cor={cores.letra} />
      </div>
      <svg width={largura} height={altura} style={{ position: 'absolute', opacity: vai > 0 ? 1 - volta : 0 }}>
        <g transform={`translate(${x} ${yMao}) rotate(-28) scale(0.8)`}>
          <rect x={-26} y={212} width={96} height={62} rx={14} fill={c.cor2} {...traco(c, 7)} />
          <path d={MAO} fill={c.branco} {...traco(c, 7)} />
          <path d="M16 84 V120 M46 88 V122 M74 98 V126" fill="none" {...traco(c, 7)} />
        </g>
      </svg>
    </>
  );
}
