// T15 comp. 5, 7, 9 e o "Nunca": a folha rápida pela CLI.
import { PASTA_DADOS_TESTE, retratar, type Projeto } from './plano_de_teste.ts';
import { cenas, comDuble, folha, FOLHA, nomeDaCena, novoProjeto, type Pedido } from './folha_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { CORES } from './folha_cores_de_teste.ts';
import { lerPixels } from './quadro_de_teste.ts';

const cenasDesenhadas = (quadros: Pedido[]): number[] =>
  quadros.map((q) => Number(q.cena.slice(1))).sort((a, b) => a - b);

function aparecemNaFolha(jpg: string, quantas: number): boolean[] {
  const rgb = lerPixels(readFileSync(jpg));
  return CORES.slice(0, quantas).map((cor) => {
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(cor.slice(i, i + 2), 16));
    let n = 0;
    for (let i = 0; i < rgb.length; i += 3) {
      n += Number(Math.abs(rgb[i] - r) < 30 && Math.abs(rgb[i + 1] - g) < 30 && Math.abs(rgb[i + 2] - b) < 30);
    }
    return n > 1000;
  });
}

/** A folha recusa o pedido: mensagem, nenhum quadro e nada gravado no projeto. */
async function recusar(projeto: Projeto, extras: string[], mensagem: RegExp): Promise<void> {
  const antes = retratar(projeto.pasta);
  const r = await comDuble(['conferir', projeto.id, '--folha', ...extras]);
  assert.notEqual(r.status, 0, `${extras}: ${r.stdout}`);
  assert.match(r.stderr, mensagem);
  assert.equal(r.quadros.length, 0, `${extras}: desenhou quadros`);
  assert.equal(existsSync(path.join(projeto.pasta, FOLHA)), false);
  assert.deepEqual(retratar(projeto.pasta), antes);
}

describe('T15 folha rapida', { concurrency: 4 }, () => {
  test('T15 comp. 5: 9 cenas geram 9 quadros num so navegador, na folha, sem render de video', async () => {
    const projeto = await novoProjeto(cenas(9));

    const r = await folha(projeto);

    assert.deepEqual(cenasDesenhadas(r.quadros), [0, 1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(r.pedidos.filter((p) => p.tipo === 'navegador').length, 1);
    assert.equal(r.pedidos.filter((p) => p.tipo === 'clipe').length, 0);
    assert.deepEqual(aparecemNaFolha(path.join(projeto.pasta, FOLHA), 9), Array(9).fill(true));
  });

  for (const total of [10, 20]) {
    test(`T15 comp. 5: com ${total} cenas a folha tem 9: a primeira, a ultima e intervalos iguais`, async () => {
      const r = await folha(await novoProjeto(cenas(total)));

      const escolhidas = cenasDesenhadas(r.quadros);
      assert.equal(new Set(escolhidas).size, 9, String(escolhidas));
      assert.equal(r.quadros.length, 9);
      assert.equal(escolhidas[0], 0);
      assert.equal(escolhidas[8], total - 1);
      const saltos = escolhidas.slice(1).map((c, i) => c - escolhidas[i]);
      assert.ok(Math.max(...saltos) - Math.min(...saltos) <= 1, `saltos desiguais: ${saltos}`);
    });
  }

  test('T15 comp. 5: --cenas escolhe a mao', async () => {
    const r = await folha(await novoProjeto(cenas(12)), '--cenas=c03,c07');

    assert.deepEqual(cenasDesenhadas(r.quadros), [3, 7]);
  });

  test('T15 comp. 5: mais de 9 nomes em --cenas e erro, sem quadro e sem arquivo', async () => {
    const projeto = await novoProjeto(cenas(12));

    await recusar(projeto, [`--cenas=${[...Array(10).keys()].map(nomeDaCena)}`], /9/);
  });

  test('T15 comp. 9: --cenas com espaco ou sem valor e erro que mostra o formato', async () => {
    const projeto = await novoProjeto(cenas(3));

    for (const extras of [['--cenas', 'c00,c01'], ['--cenas']]) {
      await recusar(projeto, extras, /Use --cenas=a,b/);
    }
  });

  for (const [caso, defeito] of [['o ffmpeg nao consegue montar', 'lixo'], ['falta o quadro de uma cena', 'nada']]) {
    test(`T15 comp. 9: quando ${caso}, e erro e nao sai folha com cenas a menos`, async () => {
      const projeto = await novoProjeto(cenas(3));

      const r = await comDuble(['conferir', projeto.id, '--folha'], [], { HS_QUADRO_QUEBRADO: `c01:${defeito}` });

      assert.notEqual(r.status, 0, r.stdout);
      assert.equal(existsSync(path.join(projeto.pasta, FOLHA)), false);
    });
  }

  test('T15 comp. 7: a imagem buscada pela folha grava so o vinculo e a origem, e a previa usa a mesma', async () => {
    const projeto = await novoProjeto(['== a ensaio_imagem | 3s | busca_imagem="torre antiga"']);
    const foto = path.join(PASTA_DADOS_TESTE, 'foto_da_busca.png');
    ffmpeg(['-f', 'lavfi', '-i', 'color=red:s=1600x900', '-frames:v', '1', foto]);
    const rede = { HS_FOTO_DE_TESTE: foto, PEXELS_API_KEY: '' };
    const lerJson = (nome: string) => JSON.parse(readFileSync(path.join(projeto.pasta, nome), 'utf-8'));
    const antes = lerJson('manifesto.json');

    const r = await comDuble(['conferir', projeto.id, '--folha'], ['folha_busca_duble.ts'], rede);

    assert.equal(r.status, 0, r.stderr);
    const depois = lerJson('manifesto.json');
    const vinculo = depois.imagens_por_cena.a;
    assert.equal(vinculo.busca, 'torre antiga');
    assert.ok(existsSync(path.join(projeto.pasta, vinculo.caminho)));
    assert.deepEqual(depois.assets.map((a: { caminho_no_projeto: string }) => a.caminho_no_projeto), [vinculo.caminho]);
    assert.match(depois.assets[0].origem, /torre/);
    for (const m of [antes, depois]) for (const k of ['imagens_por_cena', 'assets', 'atualizado_em']) delete m[k];
    assert.deepEqual(depois, antes);

    const previa = await comDuble(['previa', projeto.id], ['folha_busca_duble.ts'], { ...rede, HS_SEM_REDE: '1' });
    assert.ok(existsSync(path.join(projeto.pasta, 'intermediarios/previa.mp4')), previa.stderr);
    assert.equal(lerJson('intermediarios/timeline.json').cenas[0].params.imagem, vinculo.caminho);
    assert.deepEqual(lerJson('manifesto.json').imagens_por_cena.a, vinculo);
  });

  test('T15 comp. 7: a folha nao muda previa, qualidade nem estado, e avisa que nao mostra legenda nem canal', async () => {
    const projeto = await novoProjeto(cenas(3), ['canal: Canal de Teste', 'legendas: true']);
    await comDuble(['previa', projeto.id]);
    const arquivos = ['manifesto.json', 'qualidade.json', 'intermediarios/previa.mp4', 'intermediarios/conferir.jpg',
      'intermediarios/timeline.json', 'audio_final.wav'].map((a) => path.join(projeto.pasta, a));
    const antes = arquivos.map((a) => readFileSync(a));

    const r = await folha(projeto);

    arquivos.forEach((a, i) => assert.ok(readFileSync(a).equals(antes[i]), `${a} mudou`));
    assert.ok(existsSync(path.join(projeto.pasta, FOLHA)));
    assert.ok(r.quadros.every((q) => !q.legenda), 'a folha desenhou a legenda');
    assert.match(r.stdout, /legenda/i);
    assert.match(r.stdout, /canal/i);
  });

  test('T15 comp. 9: cena inexistente em --cenas e erro com o nome dela, sem gerar arquivo', async () => {
    const projeto = await novoProjeto(cenas(3));
    const antes = retratar(projeto.pasta);

    const r = await comDuble(['conferir', projeto.id, '--folha', '--cenas=c00,fantasma_zz']);

    assert.notEqual(r.status, 0, r.stdout);
    assert.match(r.stderr, /fantasma_zz/);
    assert.equal(r.quadros.length, 0);
    assert.equal(existsSync(path.join(projeto.pasta, FOLHA)), false);
    assert.deepEqual(retratar(projeto.pasta), antes);
  });

  test('T15 nunca: a folha nao aprova nada; aprovar ainda precisa renderizar o video final', async () => {
    const projeto = await novoProjeto(cenas(3));
    await folha(projeto);
    const lerManifesto = () => JSON.parse(readFileSync(path.join(projeto.pasta, 'manifesto.json'), 'utf-8'));
    const depoisDaFolha = lerManifesto();

    const r = await comDuble(['aprovar', projeto.id, '--forcar']);

    assert.notEqual(depoisDaFolha.status, 'aprovado');
    assert.equal(depoisDaFolha.caminhos.output_final_mp4, undefined);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(r.pedidos.some((p) => p.tipo === 'clipe'), 'aprovou sem renderizar o vídeo');
    assert.match(lerManifesto().caminhos.output_final_mp4, /\.mp4$/);
  });
});
