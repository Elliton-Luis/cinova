// T37 comp. 2 a 4 e "Nunca": o navegador que cai num quadro parado (thumbs e folha rápida).
import { conferirQueNenhumFicouAberto, projetoDeUmaCena, rodarComDuble, so, type Rodada } from './sem_sucesso_falso_de_teste.ts';
import { corLisa, gravarLogo, noAcervo, opcao } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';

gravarLogo();
const obra = corLisa('obra', '0x505050');

async function thumbs(env: Record<string, string>): Promise<Rodada & { jpgs: boolean[] }> {
  const base = mkdtempSync(noAcervo('queda_thumbs_'));
  const arquivo = path.join(base, 'thumbs.txt');
  writeFileSync(arquivo, [1, 2].map((n) => opcao(n, 'cruza', `imagem="${obra}" texto="I"`)).join('\n'));
  const pasta = path.join(base, 'saida');
  const r = await rodarComDuble(['thumbs', `--arquivo=${arquivo}`, `--saida=${pasta}`, '--perfil=ensaio_escuro'], env);
  return { ...r, jpgs: [1, 2].map((n) => existsSync(path.join(pasta, `thumb_${n}.jpg`))) };
}

function conferirErroClaroDeNavegador(r: Rodada): void {
  assert.equal(r.status, 1, r.tudo);
  assert.match(r.stderr, /navegador/i, r.tudo);
  assert.doesNotMatch(r.stderr, /parou antes de terminar/, r.tudo);
}

describe('T37: navegador no quadro parado', { concurrency: true }, () => {
  test('Nunca: thumbs sem queda usa um só navegador e sai com 0', async () => {
    const r = await thumbs({});

    assert.equal(r.status, 0, r.tudo);
    assert.deepEqual(r.jpgs, [true, true], r.tudo);
    assert.equal(so(r, 'abre').length, 1, r.tudo);
    assert.doesNotMatch(r.stderr, /parou antes de terminar/);
    conferirQueNenhumFicouAberto(r);
  });

  for (const como of ['pendura', 'rejeita']) {
    test(`comp. 3: queda (${como}) uma vez tenta de novo com navegador novo e fecha o primeiro`, async () => {
      const r = await thumbs({ HS_NAVEGADOR_CAI: '1', HS_NAVEGADOR_CAI_EM: '2', HS_NAVEGADOR_COMO: como });

      assert.equal(r.status, 0, r.tudo);
      assert.deepEqual(r.jpgs, [true, true], r.tudo);
      assert.equal(so(r, 'abre').length, 2, r.tudo);
      conferirQueNenhumFicouAberto(r);
    });

    test(`comp. 2 e 3: queda (${como}) duas vezes dá erro claro, sem terceira tentativa`, async () => {
      const r = await thumbs({ HS_NAVEGADOR_CAI: '1,2,3', HS_NAVEGADOR_COMO: como });

      conferirErroClaroDeNavegador(r);
      assert.equal(so(r, 'abre').length, 2, r.tudo);
      conferirQueNenhumFicouAberto(r);
    });
  }

  test('comp. 4: a folha rápida também tenta de novo', async () => {
    const id = await projetoDeUmaCena('folha_uma_queda');

    const r = await rodarComDuble(['conferir', id, '--folha'], { HS_NAVEGADOR_CAI: '1' });

    assert.equal(r.status, 0, r.tudo);
    assert.equal(so(r, 'abre').length, 2, r.tudo);
    conferirQueNenhumFicouAberto(r);
  });

  test('comp. 4: a folha rápida com duas quedas dá erro claro', async () => {
    const id = await projetoDeUmaCena('folha_duas_quedas');

    const r = await rodarComDuble(['conferir', id, '--folha'], { HS_NAVEGADOR_CAI: '1,2,3' });

    conferirErroClaroDeNavegador(r);
    assert.equal(so(r, 'abre').length, 2, r.tudo);
    conferirQueNenhumFicouAberto(r);
  });

  const semRepeticao: [string, RegExp][] = [
    ['imagem', /Error loading image with src: sumiu\.png/],
    ['composicao', /Could not find composition with ID projeto2d/],
  ];
  for (const [erro, texto] of semRepeticao) {
    test(`Nunca: erro de ${erro} não tenta de novo e mantém o texto dele`, async () => {
      const r = await thumbs({ HS_ERRO_DE_RENDER: erro });

      assert.equal(r.status, 1, r.tudo);
      assert.match(r.stderr, texto, r.tudo);
      assert.doesNotMatch(r.stderr, /parou antes de terminar/);
      assert.equal(so(r, 'abre').length, 1, r.tudo);
      conferirQueNenhumFicouAberto(r);
    });
  }
});
