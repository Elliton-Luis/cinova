// T12 comp. 3 e 15: o .srt ao lado do MP4 final e a legenda de no máximo 2 linhas. O Remotion é um dublê.
import { PASTA_DADOS_TESTE } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';
import { gerarLegendasAss } from '../engine/audio/legendas_ass.ts';
import type { ManifestoProjeto, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { assDe, dialogosDaLegenda, lerSrt, limpar, produzirFinal } from './legendas_de_projeto.ts';

const FALAS = [
  'Quando você aceita algo sem duvidar alguma vez, o nome disso é fé.',
  'Hoje em dia se perdeu uma capacidade: filosofar, pensar mesmo sem saber.',
];
const CENAS = FALAS.map((fala) => ({ fala }));

let comLegenda: ManifestoProjeto;
before(async () => { comLegenda = await produzirFinal('Com legenda', CENAS); });

test('T12 comp. 15: o .srt tem o mesmo texto e os mesmos tempos da legenda', () => {
  const { blocos } = lerSrt(comLegenda);
  const dialogos = dialogosDaLegenda(assDe(comLegenda));
  const perto = (valor: number, tempos: number[]) => tempos.some((t) => Math.abs(t - valor) <= 0.05);

  assert.equal(limpar(blocos.map((b) => b.linhas.join(' ')).join(' ')), limpar(FALAS.join(' ')));
  for (const b of blocos) {
    assert.ok(b.fim > b.inicio && b.linhas.length <= 2, JSON.stringify(b));
    assert.ok(perto(b.inicio, dialogos.map((d) => d.inicio)), `início ${b.inicio} não é da legenda`);
    assert.ok(perto(b.fim, dialogos.map((d) => d.fim)), `fim ${b.fim} não é da legenda`);
  }
  assert.ok(Math.abs(blocos[0].inicio - dialogos[0].inicio) <= 0.05);
  assert.ok(Math.abs(blocos[blocos.length - 1].fim - dialogos[dialogos.length - 1].fim) <= 0.05);
  assert.ok(blocos.every((b, i) => i === 0 || b.inicio >= blocos[i - 1].fim - 0.01), 'blocos sobrepostos');
});

test('T12 comp. 15: com legendas false o .srt sai igual', async () => {
  const sem = await produzirFinal('Sem legenda', CENAS, false);

  assert.equal(lerSrt(sem).texto, lerSrt(comLegenda).texto);
});

function timelineDeLegenda(perfilId: string, largura: number, altura: number): TimelineProjeto {
  const texto = `${FALAS[0]} ${FALAS[1]}`;
  const n = texto.split(' ').length;
  return {
    formato: { largura, altura, fps: 24 }, legenda: carregarPerfil(perfilId).legenda,
    falas: [{ texto, inicio: 0, duracao: n * 10, palavras: texto.split(' ').map((_, i) => [i * 10, i * 10 + 9]) }],
  } as unknown as TimelineProjeto;
}

function gerar(perfilId: string, largura: number, altura: number): string {
  const ass = path.join(PASTA_DADOS_TESTE, `${perfilId}_${largura}.ass`);
  gerarLegendasAss(timelineDeLegenda(perfilId, largura, altura), ass, largura, altura);
  return ass;
}

test('T12 comp. 3: a legenda do ensaio tem no maximo 2 linhas, nas duas proporcoes', async (t) => {
  for (const [nome, largura, altura] of [['16:9', 1920, 1080], ['9:16', 1080, 1920]] as const) {
    await t.test(nome, () => {
      const dialogos = dialogosDaLegenda(gerar('ensaio_escuro', largura, altura));
      assert.ok(dialogos.length > 10);
      for (const d of dialogos) assert.ok((d.linha.match(/\\N/g)?.length ?? 0) <= 1, d.linha);
    });
  }
});

// A legenda dos outros perfis, gerada com o código de antes da T12.
test('T12 "Nunca": a legenda dos outros perfis nao muda', async (t) => {
  const casos: [string, string][] = [
    ['documentario_escuro', '0c12f7545c65'], ['minimalista_dados', 'a934d14015c2'], ['arquivo_historico', '4e4126035b26'],
  ];
  for (const [perfil, esperado] of casos) {
    await t.test(perfil, () => {
      const bytes = readFileSync(gerar(perfil, 1920, 1080));
      assert.equal(createHash('sha1').update(bytes).digest('hex').slice(0, 12), esperado);
    });
  }
});
