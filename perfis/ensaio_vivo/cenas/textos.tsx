// O texto que ensina, por cima da pintura, com a sombra que o deixa ler.
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { marcarDestaque } from '../../ensaio_escuro/cenas/destaque.ts';
import { Frase } from '../../ensaio_escuro/cenas/texto.tsx';
import { CLAMP, useTemaPerfil } from '../../_base/params.ts';
import { useTela } from '../../_base/tela.ts';

export const SOMBRA_DO_TEXTO = '0 2px 14px rgba(0,0,0,.9), 0 0 4px rgba(0,0,0,.8)';
export type Lado = 'esquerda' | 'baixo';
const QUADROS_DE_ENTRADA = 9;
const QUADROS_DE_SAIDA = 6; // o texto fica até 0,3 s antes da troca

/** De 0 a 1 quando `em` chega; volta a 0 em `ate` e no fim da cena. */
export function useVisivel(duracao: number) {
  const quadro = useCurrentFrame();
  return (em: number, ate = duracao): number => {
    const fim = Math.min(ate, duracao) - 1;
    const sai = interpolate(quadro, [fim - QUADROS_DE_SAIDA, fim], [1, 0], CLAMP);
    return interpolate(quadro, [em, em + QUADROS_DE_ENTRADA], [0, 1], CLAMP) * sai;
  };
}

const FUNDOS = {
  esquerda: 'linear-gradient(90deg, rgba(5,4,3,.94) 0%, rgba(5,4,3,.9) 36%, rgba(5,4,3,.78) 46%, transparent 70%)',
  alto: 'linear-gradient(180deg, rgba(5,4,3,.94) 0%, rgba(5,4,3,.84) 34%, transparent 56%)',
  baixo: 'linear-gradient(180deg, transparent 46%, rgba(5,4,3,.82) 68%, rgba(5,4,3,.95) 100%)',
  baixo_em_pe: 'linear-gradient(180deg, transparent 38%, rgba(5,4,3,.84) 58%, rgba(5,4,3,.95) 100%)',
};

// Em 9:16, o texto do lado esquerdo vai para cima.
function useLugar(lado: Lado) {
  const { u, deitado, legendas, largura, altura } = useTela();
  if (lado === 'esquerda') {
    return deitado
      ? { sombra: FUNDOS.esquerda, caixa: { left: 130 * u, top: 0, width: 700 * u, height: altura, justifyContent: 'center' }, alinhar: 'left' as const }
      : { sombra: FUNDOS.alto, caixa: { left: 70 * u, top: 200 * u, width: largura - 140 * u }, alinhar: 'left' as const };
  }
  // Com legenda, o texto acaba acima da faixa dela.
  const base = deitado ? (legendas ? 200 : 92) : legendas ? 500 : 220;
  const margem = (deitado ? 210 : 70) * u;
  return { sombra: deitado ? FUNDOS.baixo : FUNDOS.baixo_em_pe, caixa: { left: margem, bottom: base * u, width: largura - 2 * margem }, alinhar: 'center' as const };
}

export const BlocoDeTexto: React.FC<{ lado: Lado; forca: number; children: ReactNode }> = ({ lado, forca, children }) => {
  const { sombra, caixa, alinhar } = useLugar(lado);
  const tema = useTemaPerfil();
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: sombra, opacity: Math.min(1, forca * 1.5) }} />
      <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: alinhar === 'left' ? 'flex-start' : 'center', textAlign: alinhar, color: tema.texto, textShadow: SOMBRA_DO_TEXTO, ...caixa }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const Rotulo: React.FC<{ texto: string; opacidade: number; style?: CSSProperties }> = ({ texto, opacidade, style }) => {
  const tema = useTemaPerfil();
  const { pequeno } = useTela();
  if (!texto) return null;
  return (
    <div style={{ opacity: opacidade, fontFamily: tema.fonte_chapeu, fontWeight: 600, fontSize: pequeno * 1.1, letterSpacing: '0.22em', textTransform: 'uppercase', color: tema.destaque, marginBottom: pequeno * 0.7, ...style }}>
      {texto}
    </div>
  );
};

type PropsTitulo = { texto: string; em: number; destaque?: string; risco?: string; emRisco?: number; lado: Lado };

export const Titulo: React.FC<PropsTitulo> = ({ texto, em, destaque, risco, emRisco = 0, lado }) => {
  const { u, deitado } = useTela();
  const { fps } = useVideoConfig();
  const termos = texto.split(/\s+/).filter(Boolean);
  // As palavras entram em cascata, em menos de meio segundo.
  const passo = Math.min(2, (fps * 0.4) / Math.max(1, termos.length));
  const palavras = termos.map((termo, i) => ({ texto: termo, inicio: Math.round(em + i * passo) }));
  const tamanho = (lado === 'baixo' && deitado ? 76 : termos.join(' ').length <= 22 ? 86 : 72) * u;
  const riscadas = risco === 'true' ? termos.map(() => true) : marcarDestaque(termos, risco ?? '');
  return <Frase palavras={palavras} destaque={destaque} tamanho={tamanho} risco={risco ? { marcas: riscadas, em: emRisco } : undefined} />;
};

export const Credito: React.FC<{ texto: string }> = ({ texto }) => {
  const tema = useTemaPerfil();
  const { u, pequeno } = useTela();
  if (!texto) return null;
  return (
    <div style={{ position: 'absolute', right: 40 * u, top: 40 * u, maxWidth: '45%', textAlign: 'right', fontFamily: tema.fonte_corpo, fontSize: pequeno * 0.75, color: tema.texto, opacity: 0.6, textShadow: SOMBRA_DO_TEXTO }}>
      {texto}
    </div>
  );
};
