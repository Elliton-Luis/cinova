// `obra` vale para o vídeo todo: o `validar` avisa a cena que a omite num roteiro de outra obra.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

function avisosDaObra(antes: string, etapa: string, final: string): string[] {
  const roteiro = interpretarRoteiro(`titulo: Obra
perfil: obra_em_etapas
formato: 16:9

== antes obra_antes | corte 4s | titulo="Hoje." ${antes}
== etapa_1 obra_etapa | corte 5s | numero=1 titulo="Preparar" ${etapa}
== final obra_final | corte 5s | marca="Exemplo" chamada="Fale com a gente" ${final}
`);
  const { avisos } = validarRoteiroContraPerfil(roteiro, carregarPerfil('obra_em_etapas'));
  return avisos.filter((a) => a.includes('"obra"'));
}

for (const obra of ['rua', 'predio']) {
  test(`${obra}: a cena sem "obra" gera aviso com o nome dela`, () => {
    const [aviso, ...outros] = avisosDaObra(`obra=${obra}`, '', `obra=${obra}`);
    assert.equal(outros.length, 0);
    assert.match(aviso, /"etapa_1"/);
    assert.match(aviso, new RegExp(`obra=${obra} em todas`));
  });
}

test('casa: omitir ou escrever "casa" não gera aviso', () => {
  assert.deepEqual(avisosDaObra('', 'obra=casa', ''), []);
  assert.deepEqual(avisosDaObra('obra=rua', 'obra=rua', 'obra=rua'), []);
});
