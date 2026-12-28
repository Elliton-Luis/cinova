// Os dois desenhos de selo: o print recortado e o selo de carta com um logo.
import { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { abrirImagem, ImgObrigatoria, resolverSrcMidia, usePararSemMidia } from './midia.ts';

const CREME = 'rgb(244,238,224)';
const PAPEL = 'rgb(243,235,216)';
const DOURADO = 'rgb(176,137,62)';
const TINTA = 'rgb(38,34,34)';
export const BORDA_DO_PRINT = 14;
const AMPLIACAO_MAXIMA = 1.6;
export const CARTA = { largura: 250, altura: 300 }; // em pixels de um vídeo de 1080 de lado menor

// null enquanto carrega: o quadro só sai com o tamanho da imagem conhecido.
function useTamanhoNatural(src: string, arquivo: string): { largura: number; altura: number } | null {
  const [tamanho, setTamanho] = useState<{ largura: number; altura: number } | null>(null);
  const parar = usePararSemMidia();
  const [espera] = useState(() => delayRender('imagem-do-selo'));
  useEffect(() => {
    abrirImagem(src, (i) => setTamanho({ largura: i.naturalWidth, altura: i.naturalHeight }), () => parar('a imagem', arquivo));
  }, [src, arquivo, parar]);
  useEffect(() => {
    if (tamanho) continueRender(espera);
  }, [tamanho, espera]);
  return tamanho;
}

type PropsPrint = { imagem: string; larguraMaxima: number; alturaMaxima: number; u: number };

// A imagem inteira, sem corte, dentro de uma borda creme.
export const SeloDePrint: React.FC<PropsPrint> = ({ imagem, larguraMaxima, alturaMaxima, u }) => {
  const src = resolverSrcMidia(imagem);
  const natural = useTamanhoNatural(src, imagem);
  if (!natural) return null;
  const escala = Math.min(AMPLIACAO_MAXIMA, larguraMaxima / natural.largura, alturaMaxima / natural.altura);
  return (
    <div style={{ padding: BORDA_DO_PRINT * u, background: CREME, boxShadow: `${10 * u}px ${16 * u}px ${40 * u}px rgba(0,0,0,.75)` }}>
      <div style={{ background: '#fff' }}>
        <ImgObrigatoria src={src} style={{ display: 'block', width: natural.largura * escala, height: natural.altura * escala }} />
      </div>
    </div>
  );
};

// Medidas do papel de 600 por 720: picote, fio dourado duplo e o carimbo do correio no canto.
const PICOTE = { raio: 13.6, colunas: 15, linhas: 18 };
const furos = [
  ...Array.from({ length: PICOTE.colunas + 1 }, (_, i) => (600 * i) / PICOTE.colunas).flatMap((x) => [[x, 0], [x, 720]]),
  ...Array.from({ length: PICOTE.linhas + 1 }, (_, i) => (720 * i) / PICOTE.linhas).flatMap((y) => [[0, y], [600, y]]),
];
const ondas = Array.from({ length: 5 }, (_, j) =>
  Array.from({ length: 62 }, (_, i) => {
    const x = 12 + i * 6;
    return `${i ? 'L' : 'M'}${x} ${(54 + j * 15.8 + Math.sin((x / 600) * 30) * 3.6).toFixed(1)}`;
  }).join(''),
);

const Papel: React.FC<{ id: string }> = ({ id }) => (
  <svg width="100%" height="100%" viewBox="0 0 600 720" style={{ position: 'absolute', inset: 0 }}>
    <mask id={`picote-${id}`}>
      <rect width="600" height="720" fill="white" />
      {furos.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={PICOTE.raio} fill="black" />)}
    </mask>
    <filter id={`grao-${id}`}>
      <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed="3" />
      <feColorMatrix type="saturate" values="0" />
    </filter>
    <g mask={`url(#picote-${id})`}>
      <rect width="600" height="720" fill={PAPEL} />
      <rect width="600" height="720" filter={`url(#grao-${id})`} opacity="0.1" style={{ mixBlendMode: 'multiply' }} />
      <rect x="52.7" y="52.7" width="494.6" height="614.6" fill="none" stroke={DOURADO} strokeWidth="5.4" />
      <rect x="64" y="64" width="472" height="592" fill="none" stroke={DOURADO} strokeWidth="1.5" />
      <g fill="none" stroke={TINTA}>
        <circle cx="558" cy="36" r="178" strokeWidth="3.5" opacity="0.6" />
        <circle cx="558" cy="36" r="134" strokeWidth="2" opacity="0.6" />
        {ondas.map((d, i) => <path key={i} d={d} strokeWidth="1.5" opacity="0.47" />)}
      </g>
    </g>
  </svg>
);

export const SeloDeCarta: React.FC<{ imagem: string; id: string; u: number }> = ({ imagem, id, u }) => (
  <div style={{ position: 'relative', width: CARTA.largura * u, height: CARTA.altura * u, filter: `drop-shadow(${3.3 * u}px ${5.4 * u}px ${6 * u}px rgba(0,0,0,.75))` }}>
    <Papel id={id} />
    {/* A caixa do logo fica no meio do papel, abaixo do carimbo. */}
    <ImgObrigatoria src={resolverSrcMidia(imagem)} style={{ position: 'absolute', left: '22%', width: '56%', top: '25%', height: '50%', objectFit: 'contain' }} />
  </div>
);
