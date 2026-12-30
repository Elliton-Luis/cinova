// T37 comp. 1 e "Nunca": o código de saída e o texto de cada comando.
import {
  PASTA_DADOS_TESTE, mensagemDeParada, projetoDeUmaCena, rodarCli, rodarComDuble,
} from './sem_sucesso_falso_de_teste.ts';
import { corLisa } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';

const raizVazia = path.join(PASTA_DADOS_TESTE, 'raiz_vazia');
for (const sub of ['input', 'projetos']) mkdirSync(path.join(raizVazia, sub), { recursive: true });

const thumbsTxt = path.join(PASTA_DADOS_TESTE, 'thumbs.txt');
writeFileSync(thumbsTxt, `== 1 cruza | imagem="${corLisa('obra', '0x505050')}" texto="I"\n`);

describe('T37 comp. 1: comando que para antes de terminar', { concurrency: true }, () => {
  const casos: [string, (id: string) => string[]][] = [
    ['thumbs', () => ['thumbs', `--arquivo=${thumbsTxt}`, `--saida=${path.join(PASTA_DADOS_TESTE, 'sem_saida')}`, '--perfil=ensaio_escuro']],
    ['conferir', (id) => ['conferir', id, '--folha']],
    ['previa', (id) => ['previa', id]],
    ['produzir', (id) => ['produzir', id]],
  ];
  for (const [comando, args] of casos) {
    test(`comp. 1: ${comando} sai com 1 e diz que parou antes de terminar`, async () => {
      const id = await projetoDeUmaCena(`para_${comando}`);

      // T47: nos quadros parados o prazo do passo segura o processo; o curto evita esperar 300 s.
      const r = await rodarComDuble(args(id), { HS_PACOTE_PENDURA: '1', HS_PRAZO_DO_PASSO_MS: '2000' });

      assert.equal(r.status, 1, r.tudo);
      assert.ok(r.stderr.includes(mensagemDeParada(comando)), r.tudo);
    });
  }
});

describe('T37 Nunca: comando que termina mantém código e texto', { concurrency: true }, () => {
  test('Nunca: comando que termina bem sai com 0 e o mesmo texto', async () => {
    const r = await rodarCli(['listar'], { env: { HS_RAIZ_DADOS: raizVazia } });

    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'input/: 0 roteiro(s), 0 áudio(s), 0 imagem(ns)\nNenhum projeto em projetos/.\n');
    assert.equal(r.stderr, '');
  });

  test('Nunca: erro normal sai com 1 e só com o texto dele', async () => {
    const r = await rodarCli(['roteiro', 'inexistente']);

    assert.equal(r.status, 1, r.stdout);
    assert.equal(r.stderr, 'Subcomando de roteiro desconhecido: "inexistente" (use prompt | validar | importar | locucao)\n');
  });

  test('Nunca: roteiro reprovado, que encerra o processo por dentro, não ganha a mensagem nova', async () => {
    const roteiro = path.join(PASTA_DADOS_TESTE, 'reprovado.txt');
    writeFileSync(roteiro, 'titulo: X\nperfil: documentario_escuro\nformato: 16:9\n== a cena_que_nao_existe | corte 1s\n');

    const r = await rodarCli(['roteiro', 'validar', roteiro]);

    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stderr, /cena_que_nao_existe/);
    assert.doesNotMatch(r.stderr, /parou antes de terminar/);
  });

  test('Nunca: qualidade sem relatório continua saindo com 1 e sem a mensagem nova', async () => {
    const id = await projetoDeUmaCena('sem_relatorio');

    const r = await rodarCli(['qualidade', id]);

    assert.equal(r.status, 1, r.stderr);
    assert.match(r.stdout, /ainda não possui relatório de qualidade/);
    assert.equal(r.stderr, '');
  });
});
