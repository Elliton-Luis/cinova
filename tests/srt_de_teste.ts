// T12, rodada 2, item 7: o .srt comparado com a legenda na tela, num perfil sem legenda em frases.
import { rendersPedidos } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { tela } from './auditoria_de_teste.ts';
import { assDe, dialogosDaLegenda, lerSrt, limpar, produzirFinal } from './legendas_de_projeto.ts';

type Bloco = { inicio: number; fim: number; texto: string };
/** Caixa não conta; a pontuação conta. */
const igualar = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();

/** Junta textos iguais seguidos. Na legenda que rola, a linha anterior continua na tela: o bloco é só a linha nova. */
function juntar(blocos: Bloco[], novo: Bloco, folga: number): void {
  const historico = [blocos.at(-1), blocos.at(-2)].find((b) => b && novo.texto.startsWith(`${b.texto} `));
  if (historico) novo.texto = novo.texto.slice(historico.texto.length + 1);
  const anterior = blocos.at(-1);
  if (anterior?.texto === novo.texto && novo.inicio - anterior.fim < folga) anterior.fim = novo.fim;
  else blocos.push(novo);
}

/** Os blocos da legenda queimada pelo FFmpeg. */
function blocosDoAss(ass: string): Bloco[] {
  const blocos: Bloco[] = [];
  for (const d of dialogosDaLegenda(ass)) {
    const texto = igualar(d.linha.split(',').slice(9).join(',').replace(/\{[^}]*\}/g, '').replace(/\\[Nnh]/g, ' '));
    juntar(blocos, { inicio: d.inicio, fim: d.fim, texto }, Infinity);
  }
  return blocos;
}

/** Os blocos da legenda desenhada pelo React: o que aparece a mais com a legenda ligada, a cada 2 quadros. */
async function blocosDoReact(timeline: any): Promise<Bloco[]> {
  const { fps } = timeline.formato;
  const cena = new Set((await tela(timeline, timeline.duracao - 1)).textos.map((x) => x.texto));
  const blocos: Bloco[] = [];
  const quadros = Array.from({ length: Math.ceil(timeline.duracao / 2) }, (_, i) => i * 2);
  const telas: Awaited<ReturnType<typeof tela>>[] = [];
  // Três quadros por vez, para o arquivo caber em cerca de 1 minuto.
  for (let i = 0; i < quadros.length; i += 3) {
    telas.push(...await Promise.all(quadros.slice(i, i + 3).map((f) => tela(timeline, f, false, true))));
  }
  for (const [i, q] of telas.entries()) {
    const f = quadros[i];
    const texto = igualar(q.textos.filter((x) => !cena.has(x.texto)).map((x) => x.texto).join(' '));
    if (texto) juntar(blocos, { inicio: f / fps, fim: (f + 2) / fps, texto }, 0.01);
  }
  return blocos;
}

const FALA = 'Toda certeza apressada envelhece mal na memória, porque o tempo cobra as contas de quem nunca '
  + 'perguntou nada. A dúvida é um método paciente.';

export async function conferirSrt(perfil: string, formato: string, tipo: string, params: string): Promise<void> {
  rendersPedidos.length = 0;
  const projeto = await produzirFinal(
    `Blocos ${perfil} ${formato.replace(':', 'x')}`, [{ fala: FALA, tipo, params }], true, perfil, formato,
  );
  const pedido = rendersPedidos.at(-1) as any;
  const naTela = pedido.exibirLegendaReact ? await blocosDoReact(pedido.timeline) : blocosDoAss(assDe(projeto));
  // A tela é medida a cada 2 quadros de 12 por segundo.
  const folga = pedido.exibirLegendaReact ? 0.2 : 0.05;
  const total = pedido.timeline.duracao / pedido.timeline.formato.fps;
  const srt = lerSrt(projeto).blocos.map((b) => ({ inicio: b.inicio, fim: b.fim, texto: igualar(b.linhas.join(' ')) }));

  assert.ok(naTela.length > 1, 'a fala precisa de mais de um bloco');
  // A pontuação segue a da tela (comparação abaixo); aqui só as palavras.
  assert.equal(limpar(srt.map((b) => b.texto).join(' ')), limpar(FALA), 'as palavras da fala, cada uma uma vez');
  assert.deepEqual(srt.map((b) => b.texto), naTela.map((b) => b.texto));
  srt.forEach((b, i) => {
    const fim = Math.min(naTela[i].fim, total);
    assert.ok(Math.abs(b.inicio - naTela[i].inicio) <= folga, `início do bloco ${i}: ${b.inicio} e ${naTela[i].inicio}`);
    assert.ok(Math.abs(b.fim - fim) <= folga, `fim do bloco ${i}: ${b.fim} e ${fim}`);
  });
  assert.ok(srt.at(-1)!.fim <= total + 0.002, `o último bloco acaba em ${srt.at(-1)!.fim} s; o vídeo, em ${total} s`);
}
