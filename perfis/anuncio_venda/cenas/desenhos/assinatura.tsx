// Selo com a inicial, frase de apoio, contato e aviso da cena final.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { useMemo } from 'react';
import { diagramarLetras, lerPalavras } from '../comum/layout_letras.ts';
import { contraste, type Fundo } from '../comum/paleta.ts';
import { mola, useQuadro, type Caixa } from '../comum/quadro.ts';
import { APOIO, estiloDaLetra, medirTexto } from '../comum/titular.tsx';
import { CONTORNO, Letreiro } from './traco.tsx';

export function Selo({ marca, caixa, cores }: { marca: string; caixa: Caixa; cores: Fundo }) {
  const { quadro, fps } = useQuadro();
  const { COR } = usePaleta();
  const letra = contraste(COR.amarelo, COR.tinta) >= 3 ? COR.amarelo : COR.creme;
  const lado = caixa.h;
  const giro = (quadro / fps) * 22;
  const dentes = Array.from({ length: 40 }, (_, i) => {
    const r = i % 2 ? 108 : 124;
    const a = (i / 40) * Math.PI * 2;
    return `${i ? 'L' : 'M'}${Math.cos(a) * r} ${Math.sin(a) * r}`;
  }).join(' ');
  const chapa = cores.fundo === COR.tinta ? COR.amarelo : COR.creme;
  return (
    <svg viewBox="-130 -130 260 260" style={{ position: 'absolute', left: caixa.x + (caixa.w - lado) / 2, top: caixa.y, width: lado, height: lado, overflow: 'visible', transform: `scale(${0.4 + 0.6 * mola(quadro, fps, -4)})` }}>
      <path d={`${dentes} Z`} fill={chapa} {...CONTORNO} strokeWidth={6} transform={`rotate(${giro})`} />
      <circle r={84} fill={COR.tinta} />
      <Letreiro texto={[...marca][0]?.toUpperCase() ?? ''} x={0} y={4} largura={104} tamanho={130} cor={letra} />
    </svg>
  );
}

export function FraseDeApoio({ texto, caixa, cores, em }: { texto: string; caixa: Caixa; cores: Fundo; em: number }) {
  const { quadro, fps } = useQuadro();
  const linhas = useMemo(
    () => diagramarLetras(lerPalavras(texto), (t) => medirTexto(t, APOIO), caixa.w * 0.92, caixa.h),
    [texto, caixa.w, caixa.h],
  );
  const corpo = Math.min(68, ...linhas.map((l) => l.tamanho));
  const sobe = mola(quadro, fps, em);
  return (
    <div style={{ position: 'absolute', left: caixa.x, top: caixa.y + (1 - sobe) * 40, width: caixa.w, opacity: Math.min(1, sobe * 2), textAlign: 'center', color: cores.texto }}>
      {linhas.map((l, i) => (
        <div key={i} style={{ ...estiloDaLetra(APOIO), fontSize: corpo, lineHeight: 1.18 }}>
          {l.palavras.map((p) => p.texto).join(' ')}
        </div>
      ))}
    </div>
  );
}

export function LinhaPequena({ texto, caixa, cores, em, corpo }: { texto: string; caixa: Caixa; cores: Fundo; em: number; corpo: number }) {
  const { quadro } = useQuadro();
  if (!texto || quadro < em) return null;
  const cabe = Math.min(corpo, ((caixa.w * 0.96) / medirTexto(texto, APOIO)) * 100);
  return (
    <div style={{ position: 'absolute', left: caixa.x, top: caixa.y, width: caixa.w, textAlign: 'center', color: cores.texto, ...estiloDaLetra(APOIO), fontSize: cabe }}>
      {texto}
    </div>
  );
}

const CORPO_DO_AVISO = 46;

// O aviso fica à esquerda do dedo. Se não cabe em uma linha, ele quebra em duas, no mesmo eixo.
export function Aviso({ texto, caixa, cores, ateOndeX }: { texto: string; caixa: Caixa; cores: Fundo; ateOndeX: number }) {
  if (!texto) return null;
  const eixo = caixa.x + caixa.w / 2;
  const largura = Math.min(caixa.w * 0.96, 2 * (ateOndeX - eixo - 24));
  const naLinha = (medirTexto(texto, APOIO) * CORPO_DO_AVISO) / 100;
  if (naLinha <= largura) return <LinhaPequena texto={texto} caixa={caixa} cores={cores} em={0} corpo={CORPO_DO_AVISO} />;
  const corpo = Math.min(CORPO_DO_AVISO, (CORPO_DO_AVISO * largura * 1.85) / naLinha);
  return (
    <div style={{ position: 'absolute', left: eixo - largura / 2, width: largura, bottom: `calc(100% - ${caixa.y + caixa.h}px)`, textAlign: 'center', textWrap: 'balance', color: cores.texto, ...estiloDaLetra(APOIO), fontSize: corpo, lineHeight: 1.14, whiteSpace: 'normal' }}>
      {texto}
    </div>
  );
}
