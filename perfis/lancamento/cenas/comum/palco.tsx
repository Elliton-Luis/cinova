// O palco escuro com a grade fina, a fonte pronta e as cores do tema.
import type { ReactNode } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useTemaPerfil } from '../../../_base/params.ts';
import { useTela } from '../../../_base/tela.ts';
import { comCoresValidas, contraste, corSobre, misturar, noMatiz } from '../../../_base/cor.ts';
import { useFontePronta } from '../../../_base/fonte_pronta.ts';
import { QUADRO, telaDo } from './quadro.ts';
import deFabrica from '../../perfil.json' with { type: 'json' };

const CLARO_DA_LINHA = 0.035;
const CLARO_DO_CRUZAMENTO = 2 * CLARO_DA_LINHA;

export function useCena() {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const quadro = useCurrentFrame();
  const tema = comCoresValidas(useTemaPerfil(), deFabrica.tema);
  const { u, minimo, pequeno, deitado } = useTela();
  const lugar = deitado ? QUADRO.deitado : QUADRO.emPe;
  // Forma: a cor do cliente, com 3:1 no palco e uma letra legível em cima. Letra no escuro: 4,5:1.
  const sobreAGrade = misturar(tema.fundo, tema.texto, CLARO_DO_CRUZAMENTO); // o ponto mais difícil do palco
  const letraEm = (cor: string) => corSobre(cor, tema.superficie, tema.fundo);
  const serveDeForma = (tom: string) => contraste(tom, sobreAGrade) >= 3 && contraste(letraEm(tom), tom) >= 4.5;
  const forma = (cor: string) => noMatiz(cor, serveDeForma, tema.texto);
  const cor1 = forma(tema.destaque);
  // As cores da interface saem das duas do cliente, do branco e da tinta do palco.
  const c = {
    palco: tema.fundo, claro: tema.texto, suaveNoPalco: tema.texto_suave,
    branco: tema.superficie, tela: tema.fundo_secundario, tinta: tema.fundo,
    cinza: misturar(tema.fundo, tema.superficie, 0.34), linha: misturar(tema.fundo_secundario, tema.fundo, 0.1),
    cor1, cor2: forma(tema.destaque_secundario ?? tema.destaque),
    sobreCor1: letraEm(cor1),
    letra1: noMatiz(tema.destaque, (tom) => contraste(tom, sobreAGrade) >= 4.5, tema.texto),
    sombra: misturar(tema.fundo, '#000000', 0.6),
  };
  const aparelho = lugar.aparelho;
  return { quadro, t: quadro / fps, fps, fim: (durationInFrames - 1) / fps, largura: width, altura: height, deitado, u, minimo, pequeno, tema, c, lugar, aparelho, tela: telaDo(aparelho, deitado) };
}
export type Cores = ReturnType<typeof useCena>['c'];

function Grade() {
  const { largura, altura, c } = useCena();
  const passo = 90;
  const linhas = (n: number) => Array.from({ length: n }, (_, i) => i - Math.floor(n / 2));
  return (
    <svg width={largura} height={altura} style={{ position: 'absolute' }}>
      {linhas(Math.ceil(largura / passo) + 1).map((i) => (
        <rect key={`v${i}`} x={largura / 2 + i * passo - 1} y={0} width={2} height={altura} fill={c.claro} opacity={CLARO_DA_LINHA} />
      ))}
      {linhas(Math.ceil(altura / passo) + 1).map((i) => (
        <rect key={`h${i}`} x={0} y={altura / 2 + i * passo - 1} width={largura} height={2} fill={c.claro} opacity={CLARO_DA_LINHA} />
      ))}
    </svg>
  );
}

export function Palco({ children }: { children: ReactNode }) {
  const { c, tema } = useCena();
  const pronta = useFontePronta('fonte-do-lancamento');
  return (
    <AbsoluteFill style={{ background: c.palco, overflow: 'hidden', fontFamily: tema.fonte_corpo, fontVariantNumeric: 'tabular-nums' }}>
      <Grade />
      {pronta ? children : null}
    </AbsoluteFill>
  );
}
