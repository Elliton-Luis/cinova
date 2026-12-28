// Pacote de teste: a composição do projeto mais um auditor que escreve no console o que está na tela.
import { useEffect, useState } from 'react';
import { Composition, continueRender, delayRender, registerRoot, useCurrentFrame } from 'remotion';
import { Projeto2D } from '../../engine/video/composicao.tsx';

/** Opacidade somada dos pais; 0 quando o elemento está escondido. */
function opacidade(el: Element): number {
  let total = 1;
  for (let e: Element | null = el; e; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden') return 0;
    total *= Number(s.opacity);
  }
  return total;
}

function escala(el: Element): number {
  if (el instanceof SVGGraphicsElement) return Math.hypot(el.getScreenCTM()?.a ?? 1, el.getScreenCTM()?.b ?? 0);
  const h = el as HTMLElement;
  // Elemento em linha não tem offsetHeight: usa o primeiro pai que tem.
  let e: HTMLElement | null = h;
  while (e && !e.offsetHeight) e = e.parentElement;
  return e ? e.getBoundingClientRect().height / e.offsetHeight : 1;
}

function textos() {
  const saida = [];
  const andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let no = andar.nextNode(); no; no = andar.nextNode()) {
    const el = no.parentElement;
    const texto = (no.textContent ?? '').trim();
    if (!el || !/[\p{L}\p{N}]/u.test(texto) || el.closest('style, script, title, noscript')) continue;
    const faixa = document.createRange();
    faixa.selectNodeContents(no);
    const caixas = [...faixa.getClientRects()].filter((c) => c.width > 0 && c.height > 0);
    const alfa = opacidade(el);
    if (!caixas.length || alfa < 0.05) continue;
    const s = getComputedStyle(el);
    saida.push({
      texto, letra: parseFloat(s.fontSize) * escala(el), opacidade: alfa,
      cor: el instanceof SVGElement ? s.fill : s.color,
      caixas: caixas.map((c) => ({ x: c.left, y: c.top, l: c.width, a: c.height })),
    });
  }
  return saida;
}

function imagens() {
  return [...document.querySelectorAll('img, image')].filter((i) => opacidade(i) >= 0.05).map((i) => {
    const c = i.getBoundingClientRect();
    return { x: c.left, y: c.top, l: c.width, a: c.height };
  });
}

// Uma regra de CSS vale também para o elemento que a cena cria depois, ao contrário do estilo posto à mão.
const SEM_TEXTO = `* { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }
text, tspan { fill: transparent !important; }`;

/** Os pedidos de espera das cenas (imagem, fonte, <Img>) que ainda não terminaram. */
const pendentes = (): number =>
  Object.values((window as any).remotion_delayRenderTimeouts ?? {})
    .filter((p: any) => !String(p?.label).startsWith('auditoria')).length;

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** O Remotion só fotografa quando não há pendência: a medida espera o mesmo, e não um tempo fixo. */
async function esperarAsCenas(): Promise<void> {
  await document.fonts.ready;
  // Duas olhadas sem pendência, com tempo para o React desenhar o que chegou e a cena se ajustar.
  for (let calmas = 0; calmas < 2;) {
    await pausa(100);
    calmas = pendentes() === 0 ? calmas + 1 : 0;
  }
}

function Auditor() {
  const frame = useCurrentFrame();
  const [espera] = useState(() => delayRender('auditoria'));
  useEffect(() => {
    void esperarAsCenas().then(() => {
      console.log(`AUDITORIA ${JSON.stringify({ frame, textos: textos(), imagens: imagens() })}`);
      continueRender(espera);
    });
  }, [frame, espera]);
  return null;
}

const Auditado = (props: any) => (
  <>
    <Projeto2D {...props} />
    <Auditor />
    {props.semTexto ? <style>{SEM_TEXTO}</style> : null}
  </>
);

registerRoot(() => (
  <Composition
    id="auditoria"
    component={Auditado}
    defaultProps={{ timeline: null as any, semAudio: true, exibirLegendaReact: false }}
    width={1920}
    height={1080}
    fps={24}
    durationInFrames={1}
    calculateMetadata={({ props }: any) => ({
      width: props.timeline?.formato.largura ?? 1920,
      height: props.timeline?.formato.altura ?? 1080,
      fps: props.timeline?.formato.fps ?? 24,
      durationInFrames: Math.max(1, props.timeline?.duracao ?? 1),
    })}
  />
));
