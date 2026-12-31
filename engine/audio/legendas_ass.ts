import { writeFileSync } from 'node:fs';
import type { TimelineProjeto } from '../contratos.ts';
import { juntarPalavras, palavrasVisiveis, quebrarLinhas } from '../roteiro/palavras.ts';

const SEGURA_FRAMES = 10;

export const corAss = (hex: string, alfa = 0): string => {
  const h = hex.replace('#', '').padEnd(6, '0');
  return `&H${alfa.toString(16).padStart(2, '0').toUpperCase()}${h.slice(4, 6)}${h.slice(2, 4)}${h.slice(0, 2)}`.toUpperCase();
};

export const tempoAss = (seg: number): string => {
  const cs = Math.max(0, Math.round(seg * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`;
};

export const escaparAss = (s: string): string => s.replace(/[{}\\]/g, '');

// Cada fala quebrada nas linhas da legenda. A legenda gravada e o .srt usam a mesma quebra.
function disporFalas(tl: TimelineProjeto, largura: number, altura: number) {
  const k = largura / tl.formato.largura;
  const tamanho = Math.round((tl.legenda.tamanho || 60) * k);
  const larguraCaixa = altura > largura ? 900 * k : 1380 * k;
  const maxChars = Math.max(18, Math.floor(larguraCaixa / (tamanho * 0.62)));
  return tl.falas.map((f, idx) => {
    const proxima = tl.falas[idx + 1]?.inicio ?? Infinity;
    const vis = palavrasVisiveis(f).map((p) => ({ ...p, exibir: escaparAss(tl.legenda.caixa_alta ? p.limpo.toUpperCase() : p.limpo) }));
    const linhas = vis.length ? quebrarLinhas(vis.map((p) => p.exibir), maxChars, vis.map((p) => p.separador)) : [];
    const juntar = (linha: number[], textos: string[]) => juntarPalavras(textos, linha.map((j) => vis[j].separador));
    return { f, vis, linhas, juntar, fimFala: Math.min(f.inicio + f.duracao + SEGURA_FRAMES, proxima, f.legenda_ate ?? Infinity) };
  });
}

// Uma linha por bloco, com os tempos da legenda gravada. A linha anterior, apagada em 9:16, não repete.
export function listarTrechosEmLinhas(tl: TimelineProjeto): { inicio_s: number; fim_s: number; linhas: string[] }[] {
  return disporFalas(tl, tl.formato.largura, tl.formato.altura).flatMap(({ f, vis, linhas, juntar, fimFala }) => {
    const inicio = (li: number) => f.inicio + vis[linhas[li][0]].tempo[0];
    return linhas.map((linha, li) => ({
      inicio_s: inicio(li) / tl.formato.fps,
      fim_s: (li + 1 < linhas.length ? inicio(li + 1) : fimFala) / tl.formato.fps,
      linhas: [juntar(linha, linha.map((j) => vis[j].exibir))],
    })).filter((t) => t.fim_s > t.inicio_s);
  });
}

export function gerarLegendasAss(
  tl: TimelineProjeto,
  saidaAss: string,
  largura: number,
  altura: number,
): void {
  const fps = tl.formato.fps;
  const cfg = tl.legenda;
  const ehVertical = altura > largura;
  const k = largura / tl.formato.largura;
  const corTexto = cfg.cor || '#F4F6FB';
  const destaque = cfg.destaque || '#E8B949';
  const posY = ehVertical ? Math.round(altura * 0.77) : Math.round(altura * 0.89);

  const dialogos: string[] = [];
  const falas = disporFalas(tl, largura, altura);
  const tamanho = Math.round((cfg.tamanho || 60) * k);
  falas.forEach(({ f, vis, linhas, juntar, fimFala }) => {
    const pos = `{\\an2\\pos(${Math.round(largura / 2)},${posY})}`;
    if (!vis.length) return;

    vis.forEach((p, i) => {
      const li = linhas.findIndex((l) => l.includes(i));
      const ini = f.inicio + p.tempo[0];
      const fim = i + 1 < vis.length ? f.inicio + vis[i + 1].tempo[0] : fimFala;
      if (fim <= ini) return;
      const anterior =
        li > 0 && ehVertical
          ? `{\\alpha&H99&\\fscx88\\fscy88}${juntar(linhas[li - 1], linhas[li - 1].map((j) => vis[j].exibir))}{\\alpha&H00&\\fscx100\\fscy100}\\N`
          : '';
      const realcadas = linhas[li].map((j) => {
          if (j === i) {
            return `{\\c${corAss(destaque)}\\fscx106\\fscy106}${vis[j].exibir}{\\c${corAss(corTexto)}\\fscx100\\fscy100}`;
          }
          if (j > i) return `{\\alpha&HB0&}${vis[j].exibir}{\\alpha&H00&}`;
          return vis[j].exibir;
      });
      const atual = juntar(linhas[li], realcadas);
      dialogos.push(`Dialogue: 0,${tempoAss(ini / fps)},${tempoAss(fim / fps)},Base,,0,0,0,,${pos}${anterior}${atual}`);
    });
  });

  const contorno = Math.max(2, Math.round((cfg.contorno ?? 3) * 1.4 * k));
  const cabecalho = `[Script Info]
ScriptType: v4.00+
PlayResX: ${largura}
PlayResY: ${altura}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Base,${cfg.fonte || 'DejaVu Sans'},${tamanho},${corAss(corTexto)},${corAss(corTexto)},&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,${contorno},${Math.round(3 * k)},2,40,40,40,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  writeFileSync(saidaAss, cabecalho + dialogos.join('\n') + '\n', 'utf-8');
}
