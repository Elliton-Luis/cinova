// Texto medido no navegador: a letra diminui antes de cortar.
import type { CSSProperties } from 'react';
import { ALTURA_DA_LINHA, quebrarFrase } from '../../../_base/quebra.ts';
import { useCena } from './palco.tsx';

const LARGURA_DO_TITULO = '116%';

// Largura do texto com a letra em 100 px.
function medir(texto: string, estilo: CSSProperties): number {
  const regua = document.createElement('span');
  Object.assign(regua.style, { ...estilo, position: 'absolute', visibility: 'hidden', whiteSpace: 'pre', fontSize: '100px' });
  regua.textContent = texto;
  document.body.appendChild(regua);
  const largura = regua.offsetWidth;
  regua.remove();
  return largura;
}

export const estiloDoTitulo = (fonte: string): CSSProperties => ({
  fontFamily: fonte, fontWeight: 900, fontStretch: LARGURA_DO_TITULO, letterSpacing: '-0.025em',
});

export function ajustarTitulo(texto: string, fonte: string, limites: { largura: number; altura: number; maximo: number; minimo: number; linhas: number }) {
  return quebrarFrase(texto, { ...limites, medir: (t) => medir(t, estiloDoTitulo(fonte)) });
}

type PropsDoTitulo = {
  texto: string; x: number; y: number; w: number; h: number; maximo: number;
  cor?: string; linhas?: number; subir?: number; opacidade?: number;
};

export function Titulo({ texto, x, y, w, h, maximo, cor, linhas = 2, subir = 0, opacidade = 1 }: PropsDoTitulo) {
  const { tema, minimo, c } = useCena();
  const ajuste = ajustarTitulo(texto, tema.fonte_titulo, { largura: w, altura: h, maximo, minimo, linhas });
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', opacity: opacidade, transform: `translateY(${subir}px)` }}>
      {ajuste.linhas.map((linha, i) => (
        <div key={i} style={{ ...estiloDoTitulo(tema.fonte_titulo), fontSize: ajuste.tamanho, lineHeight: ALTURA_DA_LINHA, color: cor ?? c.claro, whiteSpace: 'pre' }}>
          {linha}
        </div>
      ))}
    </div>
  );
}

type PropsDaLinha = { texto: string; largura: number; tamanho: number; minimo?: number; peso?: number; cor: string; fonte?: string; estilo?: CSSProperties };

// Uma linha da interface: encolhe até o mínimo e só então ganha reticências.
export function Linha({ texto, largura, tamanho, minimo, peso = 500, cor, fonte, estilo }: PropsDaLinha) {
  const cena = useCena();
  const base: CSSProperties = { fontFamily: fonte ?? cena.tema.fonte_corpo, fontWeight: peso, letterSpacing: '-0.01em' };
  const natural = medir(texto, base);
  const corpo = Math.max(minimo ?? cena.minimo, Math.min(tamanho, (largura / Math.max(1, natural)) * 100));
  return (
    <div style={{ ...base, fontSize: corpo, color: cor, width: largura, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', lineHeight: 1.25, ...estilo }}>
      {texto}
    </div>
  );
}

type PropsDoParagrafo = PropsDaLinha & { linhas?: number; altura?: number };

// Frase da interface em até duas linhas: só ganha reticências o que não cabe nem no mínimo.
export function Paragrafo({ texto, largura, tamanho, minimo, peso = 500, cor, fonte, estilo, linhas = 2, altura = tamanho * 2.4 }: PropsDoParagrafo) {
  const cena = useCena();
  const base: CSSProperties = { fontFamily: fonte ?? cena.tema.fonte_corpo, fontWeight: peso, letterSpacing: '-0.01em' };
  const ajuste = quebrarFrase(texto, { largura, altura, maximo: tamanho, minimo: minimo ?? cena.minimo, linhas, medir: (t) => medir(t, base) });
  return (
    <div style={{ width: largura, ...estilo }}>
      {ajuste.linhas.map((linha, i) => (
        <div key={i} style={{ ...base, fontSize: ajuste.tamanho, color: cor, lineHeight: ALTURA_DA_LINHA, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {linha}
        </div>
      ))}
    </div>
  );
}
