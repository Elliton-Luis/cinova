// T10 comp. 4: o tempo das palavras só muda o hash das cenas que usam o tempo da fala.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { FalaTimeline, TimelineProjeto } from '../engine/contratos.ts';
import { DIR_PERFIS } from '../engine/caminhos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { hashSegmentoCena } from '../engine/render/hash_segmento.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { caminhoRelativoFonteCena, METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';

const TIPOS = [
  'ensaio_frase', 'ensaio_comparacao', 'ensaio_imagem_texto', 'ensaio_imagem', 'ensaio_mapa', 'ensaio_linha_tempo',
  'ensaio_dueto', 'ensaio_encerramento', 'ensaio_definicao',
  // T48: as cenas vivas também desenham pelo tempo das palavras.
  'vivo_quadro', 'vivo_definicao', 'vivo_troca',
];

const perfilDe = (tipo: string): string => (tipo.startsWith('vivo_') ? 'ensaio_vivo' : 'ensaio_escuro');

const fala = (inicio: number): FalaTimeline => ({
  id: 'f', arquivo: 'voz.wav', quem: 'narrador', texto: 'Um muro', inicio, duracao: 20, palavras: [[0, 9], [10, 20]],
});

// Uma cena de 96 a 192 quadros, com a fala dentro dela.
function linhaDoTempo(tipo: string, perfil = perfilDe(tipo), cabecalho = ''): TimelineProjeto {
  const roteiro = interpretarRoteiro(`titulo: Hash\nperfil: ${perfil}\n${cabecalho}\n== c1 ${tipo} | 4s | texto="Um muro"\n`);
  const tl = montarTimelineProjeto(roteiro, carregarPerfil(perfil), { modo: 'sem_voz' }, (s) => s);
  return { ...tl, legendas: true, cenas: [{ ...tl.cenas[0], inicio: 96, duracao: 96 }], falas: [fala(120)] };
}

const hash = (tl: TimelineProjeto) => hashSegmentoCena(tl, tl.cenas[0], 1, 'base', PASTA_DADOS_TESTE);
function alterada(tl: TimelineProjeto, mudar: (copia: TimelineProjeto) => void): TimelineProjeto {
  const copia = structuredClone(tl);
  mudar(copia);
  return copia;
}

const MUDANCAS: [string, (tl: TimelineProjeto) => void][] = [
  ['tempo de uma palavra', (tl) => { tl.falas[0].palavras = [[0, 8], [9, 20]]; }],
  ['inicio da fala na cena', (tl) => { tl.falas[0].inicio += 1; }],
  ['palavra dita', (tl) => { tl.falas[0].texto = 'Um rio'; }],
  ['sem fala', (tl) => { tl.falas = []; }],
];

test('T10 comp. 4: o catalogo marca as cenas do ensaio, e so elas, com usa_tempo_da_fala', () => {
  const marcadas = Object.entries(METADADOS_CENAS)
    .filter(([, m]) => (m as { usa_tempo_da_fala?: boolean }).usa_tempo_da_fala === true)
    .map(([tipo]) => tipo);

  assert.deepEqual(marcadas.sort(), [...TIPOS].sort());
});

test('T10 comp. 4: mudar o tempo das palavras muda o hash da cena que usa a fala', async (t) => {
  for (const tipo of TIPOS) {
    for (const [nome, mudar] of MUDANCAS) {
      await t.test(`${tipo}: ${nome}`, () => {
        const tl = linhaDoTempo(tipo);
        assert.notEqual(hash(alterada(tl, mudar)), hash(tl));
      });
    }
  }
});

test('T10 comp. 4: nas cenas antigas o tempo das palavras nao muda o hash', async (t) => {
  for (const [nome, mudar] of MUDANCAS) {
    await t.test(nome, () => {
      const tl = linhaDoTempo('doc_citacao', 'documentario_escuro');
      assert.equal(tl.legenda.modo, 'editorial_limpa');
      assert.equal(hash(alterada(tl, mudar)), hash(tl));
    });
  }
});

const deslocar = (tl: TimelineProjeto) => alterada(tl, (c) => { c.cenas[0].inicio += 48; c.falas[0].inicio += 48; });

test('T10 comp. 4: deslocar a cena junto com a fala nao muda o hash', () => {
  // T33: com o filme ligado, os defeitos dependem do lugar no vídeo. Aqui ele fica desligado.
  const tl = linhaDoTempo('ensaio_frase', 'ensaio_escuro', 'filme_antigo: 0');

  assert.equal(hash(deslocar(tl)), hash(tl));
});

test('T33 comp. 6: com o filme ligado, deslocar a cena muda o hash', () => {
  const tl = linhaDoTempo('ensaio_frase', 'ensaio_escuro', 'filme_antigo: 1');

  assert.notEqual(hash(deslocar(tl)), hash(tl));
});

test('T10 comp. 4: a fala de outra cena nao muda o hash', () => {
  const tl = linhaDoTempo('ensaio_frase');
  const comOutra = alterada(tl, (c) => { c.falas.push({ ...fala(400), id: 'g' }); });

  assert.equal(hash(comOutra), hash(tl));
});

const alternarLegenda = (tl: TimelineProjeto) => alterada(tl, (c) => { c.legendas = !c.legendas; });

test('T10 comp. 13: ligar ou desligar a legenda muda o hash das cenas do ensaio', async (t) => {
  for (const tipo of TIPOS) {
    await t.test(tipo, () => {
      const tl = linhaDoTempo(tipo);
      assert.notEqual(hash(alternarLegenda(tl)), hash(tl));
      assert.notEqual(hash(alternarLegenda({ ...tl, falas: [] })), hash({ ...tl, falas: [] }));
    });
  }
});

test('T10 comp. 13: ligar ou desligar a legenda nao muda o hash das outras cenas', () => {
  const tl = linhaDoTempo('doc_citacao', 'documentario_escuro');

  assert.equal(hash(alternarLegenda(tl)), hash(tl));
});

// Fórmula do hash das cenas dos outros perfis antes da T11: payload, assinatura do código e fonte da cena.
function hashDeAntes(tl: TimelineProjeto, midia: string): string {
  const c = tl.cenas[0];
  const payload = JSON.stringify({
    v: '2d_jpeg100_crf0_v1', escala: 1, formato: tl.formato, tema: tl.tema, vinheta: tl.vinheta, legenda: null,
    falasCena: null,
    cena: { id: c.id, primeira: true, duracao: c.duracao, tipo: c.tipo, transicao: c.transicao, params: c.params },
    assinaturaMidia: midia,
  });
  const codigo = readFileSync(path.join(DIR_PERFIS, caminhoRelativoFonteCena(c.tipo)), 'utf-8');
  return createHash('sha1').update(payload).update('base').update(codigo).digest('hex').slice(0, 10);
}

test('T11 "Nunca": o hash das cenas dos outros perfis nao muda', async (t) => {
  const casos = [
    ['doc_citacao', 'documentario_escuro'], ['doc_foto_texto', 'documentario_escuro'],
    ['termostato', 'colagem_editorial'],
  ];
  for (const [tipo, perfil] of casos) {
    await t.test(tipo, () => {
      // Sem legendas: a tira de papel da colagem põe as falas no hash.
      const tl = { ...linhaDoTempo(tipo, perfil), legendas: false };
      assert.equal(hash(tl), hashDeAntes(tl, ''));
    });
  }
  await t.test('doc_foto_cheia com imagem', () => {
    const foto = path.join(PASTA_DADOS_TESTE, 'antiga.jpg');
    writeFileSync(foto, 'foto');
    const tl = alterada(linhaDoTempo('doc_foto_cheia', 'documentario_escuro'), (c) => {
      c.cenas[0].params = { imagem: 'antiga.jpg' };
      c.legendas = false;
    });
    const st = statSync(foto);

    assert.equal(hash(tl), hashDeAntes(tl, `${st.size}:${Math.round(st.mtimeMs)}`));
  });
});

test('T11 comp. 9: trocar o conteudo de cada imagem do dueto muda o hash', async (t) => {
  for (const campo of ['esq_imagem', 'dir_imagem']) {
    await t.test(campo, () => {
      const foto = path.join(PASTA_DADOS_TESTE, `${campo}.jpg`);
      const tl = alterada(linhaDoTempo('ensaio_dueto'), (c) => { c.cenas[0].params = { [campo]: `${campo}.jpg` }; });
      writeFileSync(foto, 'primeira');
      const antes = hash(tl);

      writeFileSync(foto, 'segunda foto, maior');

      assert.notEqual(hash(tl), antes);
    });
  }
});
