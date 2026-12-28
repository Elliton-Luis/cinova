// Onde a legenda do ensaio desenha: o FFmpeg queima o .ass sobre preto e o teste mede o ponto mais alto.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { gerarAssEmFrases } from '../engine/audio/legendas_em_frases.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';

const TEXTO = 'Mesmo que eu nunca tenha certeza absoluta, eu vou pensar sobre isso com calma, porque a filosofia '
  + 'começa quando alguém pergunta de novo aquilo que todos já julgavam resolvido há muito tempo.';

/** A primeira linha de pontos (na composição) que a legenda ocupa. */
export function topoDaLegenda(largura: number, altura: number): number {
  const palavras = TEXTO.split(' ');
  const ass = path.join(PASTA_DADOS_TESTE, `faixa_${largura}.ass`);
  // A legenda que o ensaio grava de fato: em frases, numa caixa.
  gerarAssEmFrases({
    formato: { largura, altura, fps: 10 }, legenda: carregarPerfil('ensaio_escuro').legenda, cenas: [],
    falas: [{ id: 'c1', texto: TEXTO, inicio: 0, duracao: palavras.length * 4, palavras: palavras.map((_, i) => [i * 4, i * 4 + 3]) }],
  } as unknown as TimelineProjeto, ass, largura, altura);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `color=black:s=${largura}x${altura}:r=2`,
    '-vf', `ass=${path.basename(ass)},format=gray`, '-t', String(palavras.length * 0.4), '-f', 'rawvideo', '-'],
  { cwd: PASTA_DADOS_TESTE, maxBuffer: 300 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  let topo = altura;
  for (let i = 0; i < r.stdout.length; i++) {
    if (r.stdout[i] > 64) topo = Math.min(topo, Math.floor(i / largura) % altura);
  }
  assert.ok(topo > altura / 2 && topo < altura, `faixa da legenda em ${topo}`);
  return topo;
}
