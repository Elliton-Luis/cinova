// T26 comp. 1, 2 e 6: a linha `@ selo`.
import { FPS, PASTA_DADOS_TESTE, PRINT, ensaio, fala, logo, montar, noAcervo, print, roteiroDe, sons, validar, gravarCor } from './ensaio_selos_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';
import { extrairTextoLocucaoElevenLabs, interpretarRoteiro } from '../engine/roteiro/parser.ts';

const FALAS = fala('veja compartilhar e depois compartilhar de novo'); // 1,5 s e 3 s
const inicios = (selo: string): [string, number][] =>
  sons([{ selos: [selo], falas: FALAS }]).map((s): [string, number] => [s.arquivo, s.inicio]);

test('T26 comp. 1: @ selo nao vira voz nem entra na locucao', () => {
  const roteiro = interpretarRoteiro(roteiroDe([{ selos: [print('compartilhar')], falas: FALAS }]));

  assert.deepEqual(Object.keys(roteiro.vozes), []);
  assert.equal(extrairTextoLocucaoElevenLabs(roteiro), 'veja compartilhar e depois compartilhar de novo');
});

test('T26 comp. 1: a definicao de voz com @ continua funcionando ao lado do selo', () => {
  const roteiro = interpretarRoteiro(roteiroDe([{ selos: [print('veja')], falas: FALAS }], ['@narrador: kokoro pm_alex']));

  assert.deepEqual(Object.keys(roteiro.vozes), ['narrador']);
});

test('T26 comp. 1 e 2: o selo entra quando a palavra e dita, e #2 usa a segunda vez', async (t) => {
  const casos: [string, string, number][] = [
    [print('compartilhar'), 'papel_pousando', 1.5],
    [print('compartilhar#2'), 'papel_pousando', 3],
    [print('COMPARTILHAR', 'lugar=direita'), 'papel_pousando', 1.5],
    [print('veja', 'ate="compartilhar#2" lugar=centro'), 'papel_pousando', 1],
    [logo('netflix', 'compartilhar#2'), 'carimbo_borracha', 3],
  ];
  for (const [selo, som, segundo] of casos) {
    await t.test(selo, () => {
      const [[arquivo, inicio], ...resto] = inicios(selo);

      assert.deepEqual([arquivo, resto.length], [som, 0]);
      assert.ok(inicio >= segundo * FPS && inicio <= segundo * FPS + 6, `quadro ${inicio}`);
    });
  }
});

test('T26 comp. 1: palavra que a fala nao tem avisa no validar e o selo entra no comeco da cena', () => {
  const cenas = [{ segundos: 3 }, { selos: [print('filosofia')], falas: FALAS }];
  const r = validar(cenas);

  assert.deepEqual(r.erros, []);
  assert.equal(r.avisos.filter((a) => a.includes('filosofia')).length, 1, r.avisos.join('\n'));
  const [som] = sons(cenas);
  assert.ok(som.inicio >= 3 * FPS && som.inicio <= 3 * FPS + 6, `quadro ${som.inicio}`);
});

test('T26 comp. 6: os cinco lugares sao aceitos, em 16:9 e em 9:16', async (t) => {
  for (const formato of ['16:9', '9:16']) {
    for (const lugar of ['alto_esquerda', 'alto_direita', 'baixo_direita', 'direita', 'centro']) {
      await t.test(`${formato} ${lugar}`, () => {
        const r = validar([{ selos: [print('veja', `lugar=${lugar}`)], falas: FALAS }], { formato });

        assert.deepEqual(r.erros, []);
      });
    }
  }
});

test('T26 comp. 1 e 2: a imagem do print e o logo chegam a pasta publica do render', () => {
  const pasta = noAcervo('projeto_publico');
  gravarCor(path.join(pasta, PRINT), '0xFF00FF', '800x500');
  const tl = montar([{ selos: [print('veja'), logo('netflix', 'veja')], falas: FALAS }], { perfil: ensaio() });

  const publica = prepararPublicDirProjeto(tl, pasta, path.join(PASTA_DADOS_TESTE, 'interm_publico'));

  assert.ok(existsSync(path.join(publica, PRINT)), 'o print nao foi copiado');
  assert.ok(existsSync(path.join(publica, 'assets', 'logos', 'netflix.png')), 'o logo nao foi copiado');
});

test('T26 comp. 18: @ selo sem quando nao gera erro nem aviso de palavra', () => {
  const r = validar([{ selos: [`imagem="${PRINT}"`], falas: FALAS }]);

  assert.deepEqual(r.erros, []);
  assert.deepEqual(r.avisos.filter((a) => /palavra|quando|selo/i.test(a)), []);
});
