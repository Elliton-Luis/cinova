// T48: imagens sintéticas, linha do tempo e medidas dos quadros do perfil ensaio_vivo.
import { prepararAuditoria, tela, type Tela, type Texto } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { FalaTimeline, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { mudados } from './anuncio_tela_de_teste.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

export { tela, mudados, type Tela, type Texto };

export const PERFIL = 'ensaio_vivo';
export const AREA = '0.375,0.278;0.625,0.278;0.625,0.722;0.375,0.722';
export const PARADA = 'camera="0.5,0.5,1;0.5,0.5,1"';

export function roteiro(cenas: string, formato = '16:9'): string {
  return `titulo: Vivo\nperfil: ${PERFIL}\nformato: ${formato}\nfilme_antigo: 0\nmusica: nenhuma\nsom_do_filme: nao\n${cenas}\n`;
}

/** Sem voz e sem sons; `falas` servem aos quando_*. */
export function linha(cenas: string, formato = '16:9', falas: FalaTimeline[] = []): TimelineProjeto {
  const tl = montarTimelineProjeto(interpretarRoteiro(roteiro(cenas, formato)), carregarPerfil(PERFIL), { modo: 'sem_voz' }, (s) => s);
  return { ...tl, sons: [], falas };
}

const RETANGULO = (x: number, y: number, l: number, a: number, cor: string) => `drawbox=x=${x}:y=${y}:w=${l}:h=${a}:color=0x${cor}:t=fill`;

// obra: céu azul, chão verde e um quadrado vermelho (a área). fundo: a mesma sem o quadrado.
// figura: transparente, com um retângulo amarelo. mundo: magenta liso.
export function gravarImagensVivas(pasta: string): void {
  const imagem = (nome: string, filtros: string, cor = '3060c0') => ffmpeg(['-f', 'lavfi', '-i', `color=0x${cor}:s=1600x900`,
    '-vf', filtros, '-frames:v', '1', path.join(pasta, nome)]);
  const chao = RETANGULO(0, 540, 1600, 360, '208040');
  imagem('obra.png', `${chao},${RETANGULO(600, 250, 400, 400, 'd01010')}`);
  imagem('fundo.png', chao);
  // Traços claros dentro da área, para o brilho.
  imagem('tracos.png', `${chao},${RETANGULO(600, 250, 400, 400, '202020')},drawgrid=w=80:h=80:t=6:color=0xc0c0a0`);
  imagem('mundo.png', 'null', 'c020c0');
  // T49: a mesma figura, grande, já na obra: quem a tira ou repete começa igual à obra.
  imagem('obra_fig.png', `${chao},${RETANGULO(600, 200, 400, 600, 'ffff00')}`);
  ffmpeg(['-f', 'lavfi', '-i', 'color=black@0.0:s=1600x900,format=rgba',
    '-vf', 'drawbox=x=600:y=200:w=400:h=600:color=yellow@1.0:t=fill:replace=1', '-frames:v', '1', path.join(pasta, 'figura_grande.png')]);
  // Obra mais alta que o quadro 9:16.
  ffmpeg(['-f', 'lavfi', '-i', 'color=0x3060c0:s=900x1800', '-vf', RETANGULO(250, 600, 400, 600, 'd01010'), '-frames:v', '1', path.join(pasta, 'obra_alta.png')]);
  ffmpeg(['-f', 'lavfi', '-i', 'color=0xc020c0:s=900x1800', '-frames:v', '1', path.join(pasta, 'fundo_alto.png')]);
  imagem('preto.png', 'null', '000000');
  imagem('branco.png', 'null', 'ffffff');
  // Anéis concêntricos riscados, com um traço por setor, para a engrenagem achar os círculos e o giro aparecer.
  imagem('rodas.png', "format=gray,geq=lum='if(lt(mod(hypot(X-800,Y-450),90),8)+lt(mod(atan2(Y-450,X-800)+PI,PI/6),0.04),20,220)'");
  ffmpeg(['-f', 'lavfi', '-i', 'color=black@0.0:s=1600x900,format=rgba',
    '-vf', 'drawbox=x=700:y=200:w=200:h=500:color=yellow@1.0:t=fill:replace=1', '-frames:v', '1', path.join(pasta, 'figura.png')]);
}

export const prepararVivo = (): void => prepararAuditoria(gravarImagensVivas);

export type Cor = 'vermelho' | 'verde' | 'azul' | 'amarelo' | 'magenta';
const CORES: Record<Cor, (r: number, g: number, b: number) => boolean> = {
  vermelho: (r, g, b) => r > 100 && g < r * 0.4 && b < r * 0.4,
  verde: (r, g, b) => g > 50 && g > r * 1.5 && g > b * 1.3,
  azul: (r, g, b) => b > 60 && b > r * 1.6 && b > g * 1.3,
  amarelo: (r, g, b) => r > 120 && g > 120 && b < r * 0.5,
  magenta: (r, g, b) => r > 80 && b > 80 && g < r * 0.5 && g < b * 0.5,
};

/** Os pontos de uma cor num quadro: fração do quadro e caixa que os cerca. */
export function daCor(t: Tela, cor: Cor) {
  let n = 0;
  let [esquerda, topo, direita, base] = [t.largura, t.altura, 0, 0];
  for (let y = 0; y < t.altura; y++) {
    for (let x = 0; x < t.largura; x++) {
      const i = (y * t.largura + x) * 3;
      if (!CORES[cor](t.rgb[i], t.rgb[i + 1], t.rgb[i + 2])) continue;
      n++;
      [esquerda, topo, direita, base] = [Math.min(esquerda, x), Math.min(topo, y), Math.max(direita, x), Math.max(base, y)];
    }
  }
  return { fracao: n / (t.largura * t.altura), esquerda, topo, direita, base };
}

/** Comp. 11: o mesmo quadro em 2 desenhos; o Chrome erra pouco e raro, então desenha de novo antes de falhar. */
export async function conferirMesmoQuadro(tl: TimelineProjeto, frame: number): Promise<void> {
  const primeiro = await tela(tl, frame);
  let diferenca = mudados(primeiro, await tela(tl, frame));
  if (diferenca >= 0.0005) diferenca = mudados(primeiro, await tela(tl, frame));
  assert.ok(diferenca < 0.0035, `quadro ${frame}: ${diferenca} dos pontos mudaram`);
}

export const normal = (s: string): string => s.normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();

/** Os textos da tela que são pedaço de `frase`, visíveis. */
export const pedacosDe = (textos: Texto[], frase: string): Texto[] =>
  textos.filter((t) => t.opacidade > 0.05 && normal(t.texto).length > 2 && normal(frase).includes(normal(t.texto)));
