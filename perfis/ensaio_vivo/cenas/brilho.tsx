// Acende os traços claros da área: a camada de luz sai da própria pintura, no navegador.
import { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { abrirImagem, usePararSemMidia } from '../../_base/midia.ts';
import type { Posicao } from '../parametros.ts';
import { Pintura } from './palco.tsx';

const LARGURA_DA_LUZ = 960;
const FRACAO_ESCURA = 0.8;
const RAMPA_DA_LUZ = 50;
const BORDA_SEM_LUZ = 18;

function desenharLuz(imagem: HTMLImageElement, area: Posicao[]): string {
  const tela = document.createElement('canvas');
  tela.width = LARGURA_DA_LUZ;
  tela.height = Math.round((LARGURA_DA_LUZ * imagem.naturalHeight) / imagem.naturalWidth);
  const contexto = tela.getContext('2d', { willReadFrequently: true })!;
  const contorno = new Path2D();
  area.forEach((p, i) => contorno[i ? 'lineTo' : 'moveTo'](p.x * tela.width, p.y * tela.height));
  contorno.closePath();
  contexto.clip(contorno);
  contexto.drawImage(imagem, 0, 0, tela.width, tela.height);
  const pixels = contexto.getImageData(0, 0, tela.width, tela.height);
  const { data } = pixels;
  const claros: number[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) claros.push(Math.max(data[i], data[i + 1], data[i + 2]));
  claros.sort((a, b) => a - b);
  const limiar = claros[Math.floor(claros.length * FRACAO_ESCURA)] ?? 255;
  for (let i = 0; i < data.length; i += 4) {
    const alfa = data[i + 3] ? ((Math.max(data[i], data[i + 1], data[i + 2]) - limiar) / RAMPA_DA_LUZ) * 255 : 0;
    data.set([255, 205, 110, Math.max(0, Math.min(255, alfa))], i);
  }
  contexto.putImageData(pixels, 0, 0);
  // A borda da área não é traço: sem isto o contorno acende.
  contexto.globalCompositeOperation = 'destination-out';
  contexto.lineWidth = BORDA_SEM_LUZ;
  contexto.stroke(contorno);
  return tela.toDataURL('image/png');
}

export const Brilho: React.FC<{ src: string; area: Posicao[]; altura: number; forca: number }> = ({ src, area, altura, forca }) => {
  const [luz, setLuz] = useState('');
  const [espera] = useState(() => delayRender('brilho-da-pintura'));
  const parar = usePararSemMidia();
  const chave = JSON.stringify(area);
  useEffect(() => {
    abrirImagem(src, (imagem) => setLuz(desenharLuz(imagem, JSON.parse(chave) as Posicao[])), () => parar('a imagem', src));
  }, [src, chave, parar]);
  useEffect(() => {
    if (luz) continueRender(espera);
  }, [luz, espera]);
  if (!luz) return null;
  return (
    <>
      <Pintura src={luz} altura={altura} style={{ opacity: forca, filter: 'blur(9px) brightness(1.4)', mixBlendMode: 'screen' }} />
      <Pintura src={luz} altura={altura} style={{ opacity: forca, mixBlendMode: 'screen' }} />
    </>
  );
};
