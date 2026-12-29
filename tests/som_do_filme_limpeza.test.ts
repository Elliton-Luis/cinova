// T35, última precisão: `limpar` guarda as gravações de origens.json, que fazem parte do projeto.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { RAIZ } from '../engine/caminhos.ts';
import { executarLimpezaFabrica, TOKEN_CONFIRMACAO_LIMPEZA } from '../engine/ciclo/limpeza_fabrica.ts';

test('T35 Precisoes: limpar assets_baixados preserva os sons de origens.json e apaga os outros', () => {
  const pasta = path.join(PASTA_DADOS_TESTE, 'assets', 'sons');
  copyFileSync(path.join(RAIZ, 'assets', 'sons', 'origens.json'), path.join(pasta, 'origens.json'));
  const listados = ['projetor_ligando', 'projetor_rodando', 'chiado_de_filme', 'trinco'].map((n) => path.join(pasta, `${n}.wav`));
  const baixado = path.join(pasta, 'som_fora_da_lista.wav');
  for (const arquivo of [...listados, baixado]) writeFileSync(arquivo, 'RIFF_SIMULADO');

  executarLimpezaFabrica({ escopos: ['assets_baixados'], confirmacao: TOKEN_CONFIRMACAO_LIMPEZA });

  assert.deepEqual(listados.filter((arquivo) => !existsSync(arquivo)), []);
  assert.equal(existsSync(baixado), false);
});
