// T35 comp. 1, 5, 8 e 10: os três sons do repositório, a qualidade do trecho, o plano e as instruções.
import { CURTO, DO_FILME, TRECHO, mixar, roteiroDe, type Mixado } from './som_do_filme_de_teste.ts';
import { PASTA_DADOS_TESTE, ensaio, ffmpeg, gravarVoz, pastaNova, FPS } from './ensaio_som_de_teste.ts';
import { gravarRoteiro, lerTempos, rodarCli } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { mixarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import { registrarQualidade } from '../engine/ciclo/qualidade_do_projeto.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const doRepositorio = (...partes: string[]) => path.join(RAIZ, ...partes);
const NOMES = Object.values(DO_FILME);

describe('T35 comp. 1 e "Nunca": os três sons têm arquivo, origem e licença', () => {
  for (const nome of NOMES) {
    test(`T35 comp. 1: ${nome} esta no acervo com origem e licenca`, () => {
      const arquivo = doRepositorio('assets', 'sons', `${nome}.wav`);
      const ficha = JSON.parse(readFileSync(doRepositorio('assets', 'sons', 'origens.json'), 'utf-8'))[nome];

      assert.ok(existsSync(arquivo) && statSync(arquivo).size > 1000, `falta ${arquivo}`);
      assert.ok(ficha, `falta a ficha de ${nome}`);
      assert.ok(String(ficha.origem ?? '').trim(), 'sem origem');
      assert.ok(String(ficha.licenca ?? '').trim(), 'sem licença');
      assert.match(String(ficha.licenca), /CC0/);
      assert.ok(!readFileSync(doRepositorio('engine', 'audio', 'sfx.py'), 'utf-8').includes(nome), 'o sfx.py não cria este som');
    });
  }
});

/** O trecho de 20 s com fala, pelos sons do repositório, e o relatório de qualidade dele. */
async function relatorioDoTrecho(cabecalho: string[]) {
  for (const nome of NOMES) {
    copyFileSync(doRepositorio('assets', 'sons', `${nome}.wav`), path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${nome}.wav`));
  }
  const pasta = pastaNova();
  const voz = path.join(pasta, 'originais', 'voz.wav');
  const FALAS: [number, number][] = [[1, 6], [10, 16]];
  gravarVoz(voz, FALAS, 20);
  const roteiro = roteiroDe(CURTO.map((c) => `${c}\nfala`), cabecalho);
  const cenas = FALAS.map(([de, ate], i) => ({
    id: `c${i}`, inicio_s: i * 8, fim_s: i ? 20 : 8, fala_inicio_s: de, fala_fim_s: ate, palavras: [[de, ate] as [number, number]],
  }));
  const audio = { modo: 'externo' as const, arquivoAbsoluto: voz, duracao_s: 20, metodo: 'teste', cenas };
  const timeline = montarTimelineProjeto(roteiro, ensaio(), audio, (n) => path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${n}.wav`));
  const wav = path.join(pasta, 'audio_final.wav');
  await mixarTimelineDoProjeto(timeline, roteiro, ensaio(), pasta, wav);

  const video = path.join(pasta, 'video.mp4');
  ffmpeg(['-f', 'lavfi', '-i', `color=gray:s=480x270:r=${FPS}:d=20`, '-i', wav, '-c:v', 'libx264', '-preset', 'ultrafast',
    '-c:a', 'aac', '-shortest', video]);
  const manifesto = { modo_voz: 'externo', etapas: {}, caminhos: { pasta_projeto: path.relative(PASTA_DADOS_TESTE, pasta) } } as unknown as ManifestoProjeto;
  await registrarQualidade(manifesto, {
    caminhoVideoMp4: video, alvo: 'previa', escalaEsperada: 0.25, timeline, perfil: ensaio(), cenasSemImagem: [], roteiro,
  });
  return { itens: manifesto.qualidade!.itens, bytes: readFileSync(wav) };
}

test('T35 comp. 5 e 8: a margem da fala fica na regra e o relatorio nao conta o som do filme como efeito', async () => {
  const com = await relatorioDoTrecho([]);
  const sem = await relatorioDoTrecho(['som_do_filme: nao']);

  const item = (r: typeof com, codigo: string) => r.itens.find((i) => i.codigo === codigo)!;
  assert.ok(!com.bytes.equals(sem.bytes), 'o som do filme não entrou no trecho');
  assert.equal(item(com, 'audio_margem_fala_fundo').status, 'ok', item(com, 'audio_margem_fala_fundo').mensagem);
  assert.equal(item(com, 'audio_efeitos').valor_medido, 0);
  assert.equal(item(sem, 'audio_efeitos').valor_medido, 0);
});

test('T35 comp. 8: o validar nao conta o som do filme nos efeitos por minuto', () => {
  // 11 sinos em 1 minuto é o máximo do perfil.
  const cenas = Array.from({ length: 6 }, (_, i) =>
    [`== c${i} ensaio_frase | corte 10s | texto="Ideia"${i ? ' filme=troca' : ''}`, '~ sino 4',
      ...(i < 5 ? ['~ sino 7'] : [])].join('\n'));
  const avisos = validarRoteiroContraPerfil(roteiroDe(cenas), ensaio(), 'sem_voz', ['sino']).avisos;

  assert.deepEqual(avisos.filter((a) => /(efeito|sons).*minuto|minuto.*(efeito|sons)/i.test(a)), []);
});

describe('T35 comp. 10: o plano mostra em que segundos o som do filme toca', () => {
  const doPlano = async (pasta: string, cabecalho: string[]) => {
    const roteiro = gravarRoteiro(pasta, TRECHO, cabecalho);
    const r = await rodarCli(['plano', roteiro], { dubles: ['plano_sem_render_duble.ts'] });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.split(/\r?\n/).filter((l) => /som do filme|projetor|chiado/i.test(l));
  };

  test('T35 comp. 10: o plano mostra o comeco, a troca e o fim', async () => {
    const linhas = await doPlano('t35_com', []);

    const tempos = lerTempos(linhas.join('\n'));
    for (const esperado of [0, 60, 117]) {
      assert.ok(tempos.some((t) => Math.abs(t - esperado) < 0.05), `sem o segundo ${esperado}:\n${linhas.join('\n')}`);
    }
  });

  test('T35 comp. 7 e 10: com som_do_filme: nao o plano nao mostra o som do filme', async () => {
    assert.deepEqual(lerTempos((await doPlano('t35_sem', ['som_do_filme: nao'])).join('\n')), []);
  });
});

test('T35 comp. 10: o REGRAS.md e o guia explicam o som_do_filme', () => {
  for (const arquivo of [['perfis', 'ensaio_escuro', 'REGRAS.md'], ['docs', 'guia_agente.md']]) {
    assert.match(readFileSync(doRepositorio(...arquivo), 'utf-8'), /som_do_filme/, arquivo.join('/'));
  }
});
