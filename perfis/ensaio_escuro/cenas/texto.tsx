import type { CSSProperties } from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { normalizarPalavra, type PalavraDaFrase } from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { CLAMP, useTemaPerfil } from '../../_base/params.ts';
import { useEntrada } from './comum.tsx';
import { Mascara, useQuadrosDaSubida } from './mascara.tsx';

const DURACAO_DO_RISCO_S = 0.45;

// Palavras do texto que fazem parte do destaque: a sequência exata ou, sem ela, cada palavra igual.
export function marcarDestaque(termos: string[], destaque: string): boolean[] {
  const doTexto = termos.map(normalizarPalavra);
  const procuradas = destaque.split(/\s+/).map(normalizarPalavra).filter(Boolean);
  const marcas = termos.map(() => false);
  if (!procuradas.length) return marcas;
  const inicio = doTexto.findIndex((_, i) => procuradas.every((p, k) => doTexto[i + k] === p));
  if (inicio >= 0) return marcas.map((_, i) => i >= inicio && i < inicio + procuradas.length);
  return doTexto.map((p) => procuradas.includes(p));
}

export type Risco = { marcas: boolean[]; em: number };
type Trecho = { de: number; ate: number; emenda: boolean };

// Cada palavra riscada recebe a sua parte do tempo, pelo número de letras: a linha anda sem parar.
function medirTrechosDoRisco(termos: string[], marcas: boolean[]): (Trecho | null)[] {
  const total = termos.reduce((soma, t, i) => soma + (marcas[i] ? t.length : 0), 0);
  let antes = 0;
  return termos.map((termo, i) => {
    if (!marcas[i]) return null;
    const de = antes / total;
    antes += termo.length;
    return { de, ate: antes / total, emenda: Boolean(marcas[i + 1]) };
  });
}

const TrechoDoRisco: React.FC<{ em: number; trecho: Trecho }> = ({ em, trecho }) => {
  const { fps, durationInFrames } = useVideoConfig();
  const quadro = useCurrentFrame();
  const tema = useTemaPerfil();
  const fim = Math.min(em + Math.round(DURACAO_DO_RISCO_S * fps), durationInFrames - 1);
  const andado = interpolate(quadro, [Math.min(em, fim - 1), fim], [0, 1], CLAMP);
  const parte = interpolate(andado, [trecho.de, trecho.ate], [0, 1], CLAMP);
  if (parte <= 0) return null;
  // A emenda cobre o espaço até a palavra seguinte.
  return <span style={{ position: 'absolute', left: 0, top: '54%', height: '0.07em', borderRadius: '0.04em', width: `calc(${parte} * (100% + ${trecho.emenda ? '0.3em' : '0px'}))`, background: tema.destaque_secundario ?? tema.destaque }} />;
};

export const Frase: React.FC<{
  palavras: PalavraDaFrase[];
  destaque?: string;
  tamanho: number;
  style?: CSSProperties;
  risco?: Risco;
}> = ({ palavras, destaque = '', tamanho, style, risco }) => {
  const entrada = useEntrada();
  const tema = useTemaPerfil();
  const subida = useQuadrosDaSubida();
  const marcas = marcarDestaque(palavras.map((p) => p.texto), destaque);
  const trechos = risco ? medirTrechosDoRisco(palavras.map((p) => p.texto), risco.marcas) : [];
  return (
    <div style={{ fontFamily: tema.fonte_titulo, fontWeight: 400, fontSize: tamanho, lineHeight: 1.22, textWrap: 'balance', maxWidth: '100%', ...style }}>
      {palavras.map((p, i) => {
        const e = entrada(p.inicio - 2, subida);
        return (
          <span key={i}>
            <span style={{ display: 'inline-block', position: 'relative', maxWidth: '100%', color: marcas[i] ? tema.destaque : undefined, fontStyle: marcas[i] ? 'italic' : undefined }}>
              <Mascara progresso={e}>{p.texto}</Mascara>
              {risco && trechos[i] ? <TrechoDoRisco em={risco.em} trecho={trechos[i]} /> : null}
            </span>{' '}
          </span>
        );
      })}
    </div>
  );
};

export const temPalavrasDoDestaque = (texto: string, destaque: string): boolean =>
  marcarDestaque(texto.split(/\s+/).filter(Boolean), destaque).some(Boolean);
