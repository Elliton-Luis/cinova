// Uma publicação qualquer do feed: quem postou, uma arte sem graça e a legenda.
import { COR } from '../comum/paleta.ts';
import { CARTAZ, estiloDaLetra, medirTexto } from '../comum/titular.tsx';
import { CONTORNO } from './traco.tsx';

const APAGADAS = ['#D9CDB0', '#C9BFA8', '#E3D8BE', '#CFC4AB', '#D4C9B0'];

// Artes genéricas e lavadas, para ninguém querer parar.
const FORMAS = [
  'M150 40 l30 62 l68 8 l-50 46 l14 68 l-62 -34 l-62 34 l14 -68 l-50 -46 l68 -8 z',
  'M70 190 q80 -160 160 0 z',
  'M90 80 h120 v90 q0 40 -60 40 t-60 -40 z M210 100 q50 0 40 36 t-40 30',
  'M60 60 h180 v130 h-180 z M60 60 l90 76 l90 -76',
  'M150 50 a75 75 0 1 0 1 0 z M118 105 h12 M172 105 h12 M115 155 h70',
];

export function Publicacao({ texto, variante, largura, altura }: { texto: string; variante: number; largura: number; altura: number }) {
  const corpo = Math.min(56, ((largura - 70) / medirTexto(texto.replace(/ \/ /g, ' '), CARTAZ)) * 100);
  return (
    <div style={{ width: largura, height: altura, borderBottom: `6px solid ${COR.tinta}`, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', background: COR.branco }}>
      <div style={{ height: 92, display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px' }}>
        <div style={{ width: 56, height: 56, borderRadius: 28, background: '#8D8470' }} />
        <div>
          <div style={{ width: 170, height: 16, background: '#8D8470' }} />
          <div style={{ width: 100, height: 12, background: '#C9BFA8', marginTop: 10 }} />
        </div>
      </div>
      <div style={{ flex: 1, position: 'relative', background: APAGADAS[variante % APAGADAS.length] }}>
        <svg viewBox="0 0 300 240" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ position: 'absolute', inset: 0 }}>
          <path d={FORMAS[variante % FORMAS.length]} fill="#F6EFE0" {...CONTORNO} stroke="#8D8470" strokeWidth={7} />
        </svg>
      </div>
      <div style={{ height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', color: COR.tinta, ...estiloDaLetra(CARTAZ), fontSize: corpo }}>
        {texto.replace(/ \/ /g, ' ')}
      </div>
    </div>
  );
}
