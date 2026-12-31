// Frase centralizada num eixo: a letra diminui antes de cortar.
import { useMemo } from 'react';
import { ALTURA_DA_LINHA, quebrarFrase } from './quebra.ts';

type Props = {
  texto: string;
  y: number; // topo do bloco
  altura: number;
  largura: number;
  centro: number; // x do eixo
  fonte: string;
  peso: number;
  cor: string;
  maximo: number;
  minimo: number;
  linhas?: number;
  destaque?: string;
  corDestaque?: string;
  subir?: number; // deslocamento da entrada, em px
  escala?: number;
  faixa?: string; // cor atrás de cada linha, na largura do texto: nada do desenho passa por trás
};

const estilo = (fonte: string, peso: number) => ({ fontFamily: fonte, fontWeight: peso, letterSpacing: '-0.015em', whiteSpace: 'pre' as const });

// Medida no próprio navegador, com a letra em 100 px.
function medir(texto: string, fonte: string, peso: number): number {
  const regua = document.createElement('span');
  Object.assign(regua.style, { ...estilo(fonte, peso), position: 'absolute', visibility: 'hidden', fontSize: '100px' });
  regua.textContent = texto;
  document.body.appendChild(regua);
  const largura = regua.offsetWidth;
  regua.remove();
  return largura;
}

export function Frase({ texto, y, altura, largura, centro, fonte, peso, cor, maximo, minimo, linhas = 2, destaque = '', corDestaque, subir = 0, escala = 1, faixa }: Props) {
  const ajuste = useMemo(
    () => quebrarFrase(texto, { largura, altura, maximo, minimo, linhas, medir: (t) => medir(t, fonte, peso) }),
    [texto, largura, altura, maximo, minimo, linhas, fonte, peso],
  );
  const marcadas = destaque.split(/\s+/).filter(Boolean);
  const corrido = ajuste.linhas.join(' ').split(' ');
  const inicio = corrido.findIndex((_, i) => marcadas.length > 0 && marcadas.every((m, j) => corrido[i + j] === m));
  let contador = 0;
  return (
    <div style={{ position: 'absolute', left: centro - largura / 2, top: y, width: largura, height: altura, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', transform: `translateY(${subir}px) scale(${escala})` }}>
      {ajuste.linhas.map((linha, i) => (
        <div key={i} style={{ ...estilo(fonte, peso), fontSize: ajuste.tamanho, lineHeight: ALTURA_DA_LINHA, color: cor, ...(faixa ? { background: faixa, padding: '0 20px', borderRadius: 999 } : null) }}>
          {linha.split(' ').map((palavra, j) => {
            const n = contador++;
            const emCor = inicio >= 0 && n >= inicio && n < inicio + marcadas.length;
            return (
              <span key={j} style={emCor ? { color: corDestaque } : undefined}>
                {j ? ' ' : ''}
                {palavra}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
