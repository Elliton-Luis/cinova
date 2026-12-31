// Rótulos de prancha: ponto na peça, seta fina e a etiqueta. No máximo 3.
import { Frase } from '../../../_base/frase.tsx';
import type { Ancora } from './ancoras.ts';
import { cameraDa, naTela, type Formato } from './mundo.ts';
import { useCena } from './palco.tsx';
import type { Obra } from './parametros.ts';
import { trecho } from './ritmo.ts';

// Em pé, as etiquetas ficam no céu, acima da obra e da lança da grua.
function lugarEmPe(etapa: number, total: number, i: number) {
  const y = etapa >= 3 ? 850 : 1150;
  // Com três, a do meio sobe: as três seguem a ordem das peças, da esquerda para a direita.
  if (total > 2 && i === 1) return { x: 540, y: y - 92 };
  return { x: i === 0 ? 270 : 810, y };
}

function lugarDaEtiqueta(f: Formato, ancora: Ancora, etapa: number, total: number, i: number) {
  if (f.deitado) return { x: ancora.deitado[0] * f.u, y: ancora.deitado[1] * f.u };
  const lugar = lugarEmPe(etapa, total, i);
  return { x: lugar.x * f.u, y: lugar.y * f.u };
}

type Props = { textos: string[]; ancoras: Ancora[]; obra: Obra; etapa: number; p: number; de: number; duracao: number };

export function Rotulos({ textos, ancoras, obra, etapa, p, de, duracao }: Props) {
  const { t, fim, f, tema, c, u, minimo } = useCena(duracao);
  const camera = cameraDa(f, obra, p);
  // Saem antes do corte: o último quadro fica igual ao primeiro da cena seguinte.
  const saida = 1 - trecho(t, fim - 0.35, fim - 0.08);
  const letra = (f.deitado ? 34 : 38) * u;
  const [largura, altura] = [(f.deitado ? 430 : 380) * u, letra * 2.4];
  const visiveis = textos.slice(0, ancoras.length).map((texto, i) => ({ texto, ancora: ancoras[i] }));
  // Em pé, o da esquerda aponta para o lado esquerdo: as setas não se cruzam.
  if (!f.deitado) visiveis.sort((x, y) => x.ancora.peca[0] - y.ancora.peca[0]);
  return (
    <>
      {visiveis.map(({ texto, ancora }, i) => {
        const q = trecho(t, de + i * 0.2, de + i * 0.2 + 0.35);
        if (q <= 0 || saida <= 0) return null;
        const ponto = naTela(f, camera, ancora.peca[0], ancora.peca[1]);
        const centro = lugarDaEtiqueta(f, ancora, etapa, visiveis.length, i);
        const borda = centro.y + (ponto.y > centro.y ? altura / 2 : -altura / 2);
        const [px, py] = Math.abs(ponto.y - centro.y) > altura ? [centro.x, borda] : [centro.x + (ponto.x > centro.x ? largura / 2 : -largura / 2), centro.y];
        const seta = `M${px} ${py} L${px + (ponto.x - px) * q} ${py + (ponto.y - py) * q}`;
        return (
          <div key={i} style={{ opacity: q * saida }}>
            <svg width={f.largura} height={f.altura} style={{ position: 'absolute' }}>
              <path d={seta} stroke={c.tinta} strokeWidth={8 * u} />
              <path d={seta} stroke={c.papel} strokeWidth={3.5 * u} />
              <circle cx={ponto.x} cy={ponto.y} r={10 * u * q} fill={c.cor1} stroke={c.tinta} strokeWidth={3 * u} />
              <rect x={centro.x - largura / 2} y={centro.y - altura / 2} width={largura} height={altura} fill={c.papel} stroke={c.tinta} strokeWidth={3 * u} />
              <rect x={centro.x - largura / 2} y={centro.y - altura / 2} width={11 * u} height={altura} fill={c.cor1} />
            </svg>
            <Frase texto={texto} y={centro.y - altura / 2} altura={altura} largura={largura - 40 * u} centro={centro.x + 5 * u} fonte={tema.fonte_chapeu} peso={700} cor={c.tinta} maximo={letra} minimo={minimo} linhas={2} />
          </div>
        );
      })}
    </>
  );
}
