// T12, item 22: a faixa declarada que não existe. O Remotion é um dublê; o FFmpeg continua real.
import { ffmpeg, orquestrador, PASTA_DADOS_TESTE, rendersPedidos } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DIR_ASSETS } from '../engine/caminhos.ts';
import { ambienteDoFilho } from './copia_do_repositorio.ts';

mkdirSync(path.join(DIR_ASSETS, 'musicas'), { recursive: true });
ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=300:sample_rate=48000', '-t', '2', path.join(DIR_ASSETS, 'musicas/existe.wav')]);

const PERFIS: [string, string][] = [['ensaio_escuro', 'ensaio_frase'], ['documentario_escuro', 'doc_citacao']];
const FALTA = 'musica: arquivo="assets/musicas/faixa_sumida.wav" volume=0.2';
const EXISTE = 'musica: arquivo="assets/musicas/existe.wav" volume=0.2';
const roteiro = (perfil: string, tipo: string, musica: string, nome = 'M') =>
  `titulo: ${nome} ${perfil}\nperfil: ${perfil}\nfps: 12\n${musica}\n== a ${tipo} | 2s | texto="Ideia"\n`;

/** Roda a CLI, como o `npm run`, com os dados na pasta do teste. */
function cli(nome: string, texto: string, ...args: string[]): string {
  const arquivo = path.join(PASTA_DADOS_TESTE, `${nome}.txt`);
  writeFileSync(arquivo, texto);
  const pedido = args[0] === 'criar' ? [...args, `--roteiro=${arquivo}`] : [...args, arquivo];
  const r = spawnSync(process.execPath, ['cabine/cli.ts', ...pedido], {
    cwd: path.resolve(import.meta.dirname, '..'), env: ambienteDoFilho(), encoding: 'utf-8', timeout: 60_000,
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  return r.stdout + r.stderr;
}

test('T12 item 22: validar avisa a faixa que nao existe, com o nome do arquivo', () => {
  for (const [perfil, tipo] of PERFIS) {
    const validar = (musica: string) =>
      cli(`validar_${perfil}`, roteiro(perfil, tipo, musica), 'roteiro', 'validar', `--perfil=${perfil}`);

    assert.match(validar(FALTA), /faixa_sumida\.wav/, perfil);
    for (const musica of [EXISTE, 'musica: nenhuma']) {
      assert.doesNotMatch(validar(musica), /aviso.*(m[uú]sica|existe\.wav|nenhuma)/i, perfil);
    }
  }
});

test('T12 item 22: criar avisa a faixa que nao existe, com o nome do arquivo', () => {
  for (const [perfil, tipo] of PERFIS) {
    const saida = cli(`criar_${perfil}`, roteiro(perfil, tipo, FALTA, 'Criar'), 'criar', `--perfil=${perfil}`);

    assert.match(saida, /faixa_sumida\.wav/, perfil);
  }
});

test('T12 item 22: previa (conferir) e final (produzir) param antes do render', async (t) => {
  for (const [perfil, tipo] of PERFIS) {
    for (const ateEtapa of ['previa', 'final'] as const) {
      await t.test(`${perfil} ${ateEtapa}`, async () => {
        const criado = await orquestrador.criarProjeto({
          roteiroTexto: roteiro(perfil, tipo, FALTA, ateEtapa), modoVoz: 'sem_voz', autoAvancarPrevia: false,
        });
        rendersPedidos.length = 0;

        await assert.rejects(orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa }), /faixa_sumida\.wav/);
        assert.equal(rendersPedidos.length, 0, 'o render começou antes do erro');
      });
    }
  }
});

test('T12 item 22: com a faixa presente ou musica: nenhuma, a previa sai', async () => {
  for (const [nome, musica] of [['com', EXISTE], ['nenhuma', 'musica: nenhuma']]) {
    const criado = await orquestrador.criarProjeto({
      roteiroTexto: roteiro('documentario_escuro', 'doc_citacao', musica, nome), modoVoz: 'sem_voz', autoAvancarPrevia: false,
    });
    rendersPedidos.length = 0;

    await orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'previa' });
    assert.ok(rendersPedidos.length > 0, nome);
  }
});
