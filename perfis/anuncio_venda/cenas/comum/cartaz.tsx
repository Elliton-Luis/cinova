// Base das cenas de venda: cor cheia, raios que giram, grão de serigrafia e a forma que cobre no fim.
import { useEffect, useState, type ReactNode } from 'react';
import { AbsoluteFill, continueRender, delayRender, interpolate, random } from 'remotion';
import { carregarFontesPerfis } from '../../../_base/fontes.ts';
import { usePararSemMidia } from '../../../_base/midia.ts';
import { CLAMP } from '../../../_base/params.ts';
import { usePaleta } from './cores_do_tema.ts';
import { COR, type Fundo } from './paleta.ts';
import { lerFundo, type NomeDoFundo, type Params } from './parametros.ts';
import { useQuadro } from './quadro.ts';

// As letras são medidas no navegador: a cena só desenha com a fonte pronta.
function useFontePronta(): boolean {
  const [pronta, setPronta] = useState(false);
  const [espera] = useState(() => delayRender('fonte-do-anuncio'));
  const parar = usePararSemMidia();
  useEffect(() => {
    carregarFontesPerfis().then(() => setPronta(true)).catch((erro: Error) => parar('a fonte', erro.message));
  }, [parar]);
  useEffect(() => {
    if (pronta) continueRender(espera);
  }, [pronta, espera]);
  return pronta;
}

function Raios({ cor, cx, cy }: { cor: string; cx: number; cy: number }) {
  const { quadro, fps, largura, altura } = useQuadro();
  const alcance = largura + altura;
  const fatias = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const b = a + Math.PI / 16;
    return `M0 0 L${Math.cos(a) * alcance} ${Math.sin(a) * alcance} L${Math.cos(b) * alcance} ${Math.sin(b) * alcance} Z`;
  }).join(' ');
  return (
    <svg width={largura} height={altura} style={{ position: 'absolute' }}>
      <path d={fatias} fill={cor} transform={`translate(${cx} ${cy}) rotate(${(quadro / fps) * 7})`} />
    </svg>
  );
}

// Pontos fixos de tinta: a superfície de impresso.
function Grao({ escuro }: { escuro: boolean }) {
  const { largura, altura } = useQuadro();
  return (
    <svg width={largura} height={altura} style={{ position: 'absolute', pointerEvents: 'none' }} fill={escuro ? '#F6EFE0' : '#16130F'} opacity={0.09}>
      {Array.from({ length: 900 }, (_, i) => (
        <circle key={i} cx={random(`x${i}`) * largura} cy={random(`y${i}`) * altura} r={1 + random(`r${i}`) * 1.8} />
      ))}
    </svg>
  );
}

// `cobre="<fundo>"`: nos últimos quadros, a cor da cena seguinte sobe de baixo. Ela não toma a
// tela toda: nenhum quadro do corte fica vazio.
const ALTURA_COBERTA = 0.45;
function Cobertura({ nome }: { nome: NomeDoFundo }) {
  const { quadro, total, largura, altura } = useQuadro();
  const { FUNDOS } = usePaleta();
  const p = interpolate(quadro, [total - 7, total - 1], [0, 1], CLAMP);
  if (p <= 0) return null;
  const topo = altura + 100 - p * p * (altura * ALTURA_COBERTA + 100);
  return (
    <svg width={largura} height={altura} style={{ position: 'absolute' }}>
      <path d={`M-20 ${topo + 90} L${largura + 20} ${topo - 90} V${altura + 200} H-20 Z`} fill={FUNDOS[nome].fundo} stroke="#16130F" strokeWidth={16} />
    </svg>
  );
}

type Props = {
  params: Params;
  padrao: NomeDoFundo;
  centro?: number; // altura de onde saem os raios, de 0 a 1
  children: (cores: Fundo) => ReactNode;
};

export function Cartaz({ params, padrao, centro = 0.5, children }: Props) {
  const { largura, altura } = useQuadro();
  const pronta = useFontePronta();
  const nome = lerFundo(params, padrao);
  const { FUNDOS, doCliente } = usePaleta();
  const cores = FUNDOS[nome];
  return (
    <AbsoluteFill style={{ background: cores.fundo, overflow: 'hidden' }}>
      <Raios cor={cores.raio} cx={largura / 2} cy={altura * centro} />
      <Grao escuro={nome === 'tinta' || (doCliente && cores.texto === COR.creme)} />
      {pronta ? children(cores) : null}
      {params.cobre ? <Cobertura nome={lerFundo(params, padrao, 'cobre')} /> : null}
    </AbsoluteFill>
  );
}
