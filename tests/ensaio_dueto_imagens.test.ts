// T11 comp. 9: as duas imagens do dueto seguem o caminho de `imagem`. Rede e Remotion são dublês.
import {
  criar, gravarFoto, imagensRenderizadas, ler, mudarManifesto, orquestrador, PASTA_DADOS_TESTE, pastaDe,
  rendersPedidos,
} from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';
import { ARQ_INDICE_ASSETS, DIR_INPUT } from '../engine/caminhos.ts';
import type { ManifestoProjeto, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

let redeFora = false;
let chamadas: string[] = [];

globalThis.fetch = (async (entrada: string | URL) => {
  const url = new URL(String(entrada));
  chamadas.push(url.href);
  if (redeFora) throw new Error('sem rede');
  if (url.hostname === 'fotos.teste') {
    return new Response(`bytes de ${url.pathname}`, { headers: { 'content-type': 'image/png' } });
  }
  if (url.hostname !== 'commons.wikimedia.org') return Response.json({});
  const consulta = (url.searchParams.get('gsrsearch') ?? '').replace(' filetype:bitmap', '');
  const info = {
    url: `https://fotos.teste/${encodeURIComponent(consulta)}.png`, mime: 'image/png', width: 1600, height: 900,
    extmetadata: { LicenseShortName: { value: 'CC0' } },
  };
  return Response.json({ query: { pages: { 1: { pageid: 1, title: `File:${consulta}.png`, imageinfo: [info] } } } });
}) as typeof fetch;

beforeEach(() => { redeFora = false; chamadas = []; });

const roteiro = (cenas: string[]) =>
  ['titulo: Dueto', 'perfil: ensaio_escuro', 'fps: 12', ...cenas, ''].join('\n');

function criarEnsaio(cenas: string[], fotos: string[] = []): Promise<ManifestoProjeto> {
  for (const foto of fotos) gravarFoto(path.join(DIR_INPUT, foto));
  return orquestrador.criarProjeto({
    roteiroTexto: roteiro(cenas), modoVoz: 'sem_voz', consumirInput: true, autoAvancarPrevia: false,
  });
}

/** Os parâmetros que cada cena entregou ao renderizador. */
async function parametros(m: ManifestoProjeto): Promise<Record<string, Record<string, unknown>>> {
  await imagensRenderizadas(m);
  return Object.fromEntries(rendersPedidos[0].timeline.cenas.map((c) => [c.id, c.params]));
}
const par = (p: Record<string, unknown>) => [p.esq_imagem, p.dir_imagem];
const BUSCAS = '== d ensaio_dueto | 1s | esq_busca_imagem="old prayer" dir_busca_imagem="red rocket"';

test('T11 comp. 9: as duas buscas do dueto baixam imagens, com origem e licenca no manifesto', async () => {
  const m = await criarEnsaio([BUSCAS]);

  const [esq, dir] = par((await parametros(m)).d);

  assert.ok([esq, dir].every((c) => /^originais\/imagens\/.+\.png$/.test(String(c))), `${esq} ${dir}`);
  assert.notEqual(esq, dir);
  for (const [caminho, busca] of [[esq, 'old prayer'], [dir, 'red rocket']]) {
    const asset = ler(m.id).assets.find((a) => a.caminho_no_projeto === caminho);
    assert.ok(existsSync(path.join(pastaDe(m), String(caminho))), String(caminho));
    assert.match(asset?.origem ?? '', new RegExp(`wikimedia:.*${busca}`));
    assert.equal(asset?.licenca, 'CC0');
  }
});

test('T11 comp. 9: as imagens do dueto ja baixadas sao reaproveitadas sem rede', async () => {
  const m = await criarEnsaio([BUSCAS]);
  const primeira = par((await parametros(m)).d);
  redeFora = true;
  chamadas = [];

  const segunda = par((await parametros(m)).d);

  assert.deepEqual(segunda, primeira);
  assert.deepEqual(chamadas, []);
});

test('T11 comp. 9: fotos soltas vao para a esquerda e a direita do dueto, na ordem das cenas', async () => {
  const m = await criarEnsaio(
    ['== a ensaio_imagem | 1s', '== d ensaio_dueto | 1s'], ['1_um.png', '2_dois.png', '3_tres.png'],
  );

  const p = await parametros(m);

  assert.equal(p.a.imagem, 'originais/imagens/1_um.png');
  assert.deepEqual(par(p.d), ['originais/imagens/2_dois.png', 'originais/imagens/3_tres.png']);
  assert.deepEqual(par((await parametros(m)).d), par(p.d));
});

test('T11 comp. 9: a foto escrita num lado do dueto fica, e a solta vai so para o outro', async () => {
  const m = await criarEnsaio(
    ['== d ensaio_dueto | 1s | esq_imagem="originais/imagens/1_um.png"'], ['1_um.png', '2_dois.png'],
  );

  assert.deepEqual(par((await parametros(m)).d), ['originais/imagens/1_um.png', 'originais/imagens/2_dois.png']);
});

test('T11 comp. 9: a busca do dueto usa o acervo local antes da rede', async () => {
  gravarFoto(path.join(PASTA_DADOS_TESTE, 'assets/imagens/astrolabio.png'), 'blue');
  mkdirSync(path.dirname(ARQ_INDICE_ASSETS), { recursive: true });
  writeFileSync(ARQ_INDICE_ASSETS, JSON.stringify({ versao: 1, itens: [{
    id: 'imagens_astrolabio', hash_sha1: 'abc', tipo: 'imagem', caminho_relativo: 'assets/imagens/astrolabio.png',
    origem: 'teste', licenca: 'CC0', tags: ['astrolabio'], adicionado_em: '2026-01-01',
  }] }));
  const m = await criarEnsaio(['== d ensaio_dueto | 1s | dir_busca_imagem="astrolabio"']);

  const [, dir] = par((await parametros(m)).d);

  assert.match(String(dir), /astrolabio.*\.png$/);
  assert.deepEqual(chamadas, []);
  rmSync(ARQ_INDICE_ASSETS);
});

test('T11 comp. 9: o render recebe os arquivos das duas imagens', () => {
  const projeto = path.join(PASTA_DADOS_TESTE, 'publico');
  for (const nome of ['e.png', 'd.png']) gravarFoto(path.join(projeto, 'originais', nome));
  const cena = { id: 'd', tipo: 'ensaio_dueto', params: { esq_imagem: 'originais/e.png', dir_imagem: 'originais/d.png' } };

  const pub = prepararPublicDirProjeto({ cenas: [cena] } as unknown as TimelineProjeto, projeto, projeto);

  assert.deepEqual(['e.png', 'd.png'].map((n) => existsSync(path.join(pub, 'originais', n))), [true, true]);
});

test('T11 comp. 9: caminho inseguro nas imagens do dueto e recusado como em imagem', async (t) => {
  for (const campo of ['esq_imagem', 'dir_imagem']) {
    await t.test(campo, () => {
      const lido = interpretarRoteiro(roteiro([`== d ensaio_dueto | 1s | ${campo}="../segredo.png"`]));

      const r = validarRoteiroContraPerfil(lido, carregarPerfil('ensaio_escuro'), 'sem_voz');

      assert.equal(r.valido, false);
      assert.match(r.erros.join(' '), /caminho inseguro/);
    });
  }
});

test('T11: o manifesto antigo, com um vinculo por cena, continua valido', async () => {
  const m = await criar('Antigo', ['== a doc_foto_cheia | 1s', '== b doc_foto_texto | 1s'], ['1_um.png', '2_dois.png']);
  await imagensRenderizadas(m);
  mudarManifesto(m, (atual) => {
    atual.imagens_por_cena = {
      a: { caminho: 'originais/imagens/2_dois.png' }, b: { caminho: 'originais/imagens/1_um.png' },
    };
  });

  const imagens = await imagensRenderizadas(m);

  assert.deepEqual(imagens, { a: 'originais/imagens/2_dois.png', b: 'originais/imagens/1_um.png' });
});
