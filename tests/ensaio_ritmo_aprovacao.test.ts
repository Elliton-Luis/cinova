// T31 comp. 14: aprovar um final feito com regras de tempo antigas guarda o som que está no MP4.
import { orquestrador, ler, mudarManifesto, pastaDe, PASTA_DADOS_TESTE } from './projeto_de_teste.ts';
import { cli, criarProjeto, gravarRoteiro, type OpcoesDaCli } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { amostras } from './ensaio_som_de_teste.ts';

const DUBLES: OpcoesDaCli = { dubles: ['remotion_duble.ts', 'idiomas_processos_duble.ts'] };
const tom = (hz: number, arquivo: string) =>
  ffmpeg(['-f', 'lavfi', '-i', `sine=frequency=${hz}:sample_rate=48000`, '-t', '6', '-ac', '2', arquivo]);

/** Um final com voz externa de 220 Hz, com o audio_final.wav trocado depois e a qualidade de prévia. */
async function finalComOutroWav(nome: string, mudarEtapa: (final: Record<string, unknown>) => void) {
  const roteiro = gravarRoteiro(nome, ['== a ensaio_frase | | texto="Ideia"', 'um dois três quatro cinco seis']);
  const projeto = await criarProjeto(roteiro, 'externo', DUBLES);
  const voz = path.join(PASTA_DADOS_TESTE, `${nome}.wav`);
  tom(220, voz);
  await cli(['anexar-audio', projeto.id, voz], DUBLES);
  await cli(['previa', projeto.id], DUBLES);
  await cli(['produzir', projeto.id], DUBLES);
  const m = ler(projeto.id);
  assert.ok((m.etapas.final as unknown as Record<string, unknown>).versao_dos_tempos, 'o final não guardou a versão');
  const mp4 = path.join(PASTA_DADOS_TESTE, m.caminhos.output_final_mp4!);
  const wav = path.join(pastaDe(m), 'audio_final.wav');
  const wavDoFinal = path.join(pastaDe(m), 'intermediarios', 'audio_final.wav');
  const alvo = [wav, wavDoFinal];
  for (const arquivo of alvo) tom(1000, arquivo);
  mudarManifesto(m, (atual) => {
    mudarEtapa(atual.etapas.final as unknown as Record<string, unknown>);
    atual.qualidade!.alvo_avaliado = 'previa';
  });
  return { id: projeto.id, mp4, wav, trocado: readFileSync(wav) };
}

const codigos = (id: string): string[] => ler(id).qualidade!.itens.map((i) => i.codigo);

test('T31 comp. 14: com regras antigas, o MP4 fica igual e o wav guarda o audio dele, sem medidas da timeline', async () => {
  const p = await finalComOutroWav('antigas', (etapa) => { delete etapa.versao_dos_tempos; });
  const mp4Antes = readFileSync(p.mp4);

  await orquestrador.aprovarProjeto(p.id, { forcarAprovacao: true });

  assert.ok(readFileSync(p.mp4).equals(mp4Antes), 'o MP4 mudou');
  const [guardado, doMp4] = [amostras(p.wav), amostras(p.mp4)];
  assert.ok(Math.abs(guardado.length - doMp4.length) <= 4800, `${guardado.length} e ${doMp4.length} amostras`);
  const maior = guardado.subarray(0, doMp4.length).reduce((d, x, i) => Math.max(d, Math.abs(x - doMp4[i])), 0);
  assert.ok(maior < 0.001, `o wav difere do áudio do MP4 em até ${maior}`);
  assert.equal(ler(p.id).qualidade!.metricas.margem_fala_fundo_db, null);
  assert.ok(codigos(p.id).includes('medidas_nao_feitas'), codigos(p.id).join(' '));
  assert.ok(!codigos(p.id).includes('audio_efeitos'), codigos(p.id).join(' '));
});

test('T31 comp. 14: com a versao guardada e igual, a aprovacao nao troca o wav', async () => {
  const p = await finalComOutroWav('iguais', () => {});

  await orquestrador.aprovarProjeto(p.id, { forcarAprovacao: true });

  assert.ok(readFileSync(p.wav).equals(p.trocado), 'o wav mudou');
  assert.ok(!codigos(p.id).includes('medidas_nao_feitas'), codigos(p.id).join(' '));
});
