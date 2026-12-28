// T12 comp. 16 e 17: as regras do perfil e o roteiro de referência, sem aviso de cópia.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

const caminho = (relativo: string) => fileURLToPath(new URL(`../${relativo}`, import.meta.url));
const REFERENCIA = caminho('out/t12/roteiro_referencia.txt');

test('T12 comp. 16: REGRAS.md traz as regras novas, a cena nova e a tabela de sintese', () => {
  const regras = readFileSync(caminho('perfis/ensaio_escuro/REGRAS.md'), 'utf-8');
  const faltam = ['ensaio_definicao', 'citacao=true', 'significado', 'canal:', 'luz', 'tom=sepia', 'movimento=nenhum']
    .filter((p) => !regras.includes(p));

  assert.deepEqual(faltam, []);
  assert.match(regras, /^\|[^\n]*fala[^\n]*\|[^\n]*\|[^\n]*\|$/im, 'falta a tabela fala, cópia ruim e síntese boa');
});

// out/ não vai para o Git: num clone limpo o arquivo não existe.
test('T12 comp. 17: o roteiro de referencia passa na validacao, sem aviso de copia', { skip: !existsSync(REFERENCIA) }, () => {
  const roteiro = interpretarRoteiro(readFileSync(REFERENCIA, 'utf-8'));
  const r = validarRoteiroContraPerfil(roteiro, carregarPerfil('ensaio_escuro'), 'externo');

  assert.deepEqual(r.erros, []);
  assert.deepEqual(r.avisos.filter((a) => /c[oó]pia|copia/i.test(a)), []);
  assert.equal(roteiro.legendas, true);
});
