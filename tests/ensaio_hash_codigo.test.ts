// T10 comp. 4: mudar uma peça comum ou a função do tempo refaz só as cenas do ensaio que a usam.
// As mudanças são feitas numa cópia temporária do repositório.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

const ENSAIO = [
  'ensaio_frase', 'ensaio_comparacao', 'ensaio_imagem_texto', 'ensaio_imagem', 'ensaio_mapa', 'ensaio_linha_tempo',
  'ensaio_dueto', 'ensaio_encerramento', 'ensaio_definicao',
];
const OUTRAS = ['doc_citacao', 'colagem_duelo', 'termostato'];
const PECAS: [string, string[]][] = [
  ['perfis/ensaio_escuro/cenas/comum.tsx', ENSAIO],
  ['perfis/ensaio_escuro/cenas/medidas.ts', ENSAIO],
  ['perfis/ensaio_escuro/cenas/carimbo.tsx', ['ensaio_comparacao', 'ensaio_imagem', 'ensaio_imagem_texto']],
  ['perfis/ensaio_escuro/cenas/imagem.ts', ['ensaio_imagem', 'ensaio_imagem_texto']],
  ['perfis/ensaio_escuro/cenas/texto.tsx', ['ensaio_frase', 'ensaio_imagem_texto']],
  ['perfis/ensaio_escuro/cenas/parametros.ts', ['ensaio_linha_tempo', 'ensaio_mapa']],
  ['perfis/ensaio_escuro/cenas/linha_eventos.tsx', ['ensaio_linha_tempo']],
  ['perfis/ensaio_escuro/cenas/mapa_posicoes.ts', ['ensaio_mapa']],
  ['engine/roteiro/tempo_dos_elementos.ts', ENSAIO],
];

// Roda dentro da cópia: o mesmo par de chamadas do render (assinatura do código e hash da cena).
const CALCULO = `
const { assinaturaCodigoBase, hashSegmentoCena } = await import(process.env.T_MODULO);
const base = assinaturaCodigoBase();
const hashes = JSON.parse(process.env.T_TIPOS).map((tipo) => {
  const cena = { id: 'c', tipo, transicao: 'dissolve', params: {}, inicio: 0, duracao: 96 };
  const tl = { formato: {}, tema: {}, vinheta: 0, legenda: { modo: 'editorial_limpa' }, legendas: true,
    cenas: [cena], falas: [] };
  return [tipo, hashSegmentoCena(tl, cena, 1, base, process.env.HS_RAIZ_DADOS)];
});
console.log(JSON.stringify(Object.fromEntries(hashes)));
`;

let copia: ReturnType<typeof copiarRepositorio>;

function calcular(): Record<string, string> {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', CALCULO], {
    encoding: 'utf-8',
    env: ambienteDoFilho({
      HS_RAIZ_DADOS: PASTA_DADOS_TESTE,
      T_MODULO: pathToFileURL(path.join(copia.raiz, 'engine/render/hash_segmento.ts')).href,
      T_TIPOS: JSON.stringify([...ENSAIO, ...OUTRAS]),
    }),
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

function tiposQueMudamCom(arquivo: string): string[] {
  const caminho = path.join(copia.raiz, arquivo);
  const original = readFileSync(caminho);
  const antes = calcular();
  appendFileSync(caminho, '\n// mudança do teste\n');
  const depois = calcular();
  writeFileSync(caminho, original);
  return Object.keys(antes).filter((tipo) => antes[tipo] !== depois[tipo]);
}

before(() => { copia = copiarRepositorio({ comDependencias: false }); });
after(() => copia?.apagar());

test('T10 comp. 4: mudar uma peca comum ou a funcao do tempo refaz as cenas que a usam e nenhuma outra', async (t) => {
  for (const [arquivo, usam] of PECAS) {
    await t.test(arquivo, () => {
      const mudaram = tiposQueMudamCom(arquivo);

      assert.deepEqual(usam.filter((tipo) => !mudaram.includes(tipo)), [], 'usa a peça e não refez');
      assert.deepEqual(OUTRAS.filter((tipo) => mudaram.includes(tipo)), [], 'cena de outro perfil refeita');
    });
  }
});

test('T10 comp. 4: toda peca comum das cenas do ensaio entra no hash de alguma cena dele', async (t) => {
  const pasta = 'perfis/ensaio_escuro/cenas';
  const comuns = readdirSync(path.join(import.meta.dirname, '..', pasta))
    .filter((n) => !ENSAIO.includes(n.replace(/\.tsx?$/, '')));
  for (const nome of comuns) {
    await t.test(nome, () => assert.ok(tiposQueMudamCom(`${pasta}/${nome}`).some((tipo) => ENSAIO.includes(tipo))));
  }
});
