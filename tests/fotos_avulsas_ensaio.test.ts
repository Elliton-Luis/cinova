// T10 comp. 17: a foto solta vai para as cenas de foto do ensaio. O Remotion é um dublê.
import { gravarFoto, imagensRenderizadas, orquestrador } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { DIR_INPUT } from '../engine/caminhos.ts';

function criar(titulo: string, cenas: string[], fotos: string[]) {
  for (const foto of fotos) gravarFoto(path.join(DIR_INPUT, foto));
  return orquestrador.criarProjeto({
    roteiroTexto: [`titulo: ${titulo}`, 'perfil: ensaio_escuro', 'fps: 12', ...cenas, ''].join('\n'),
    modoVoz: 'sem_voz', consumirInput: true, autoAvancarPrevia: false,
  });
}

test('T10 comp. 17: a foto solta vai para ensaio_imagem e ensaio_imagem_texto sem imagem, na ordem', async () => {
  const m = await criar('Fotos do ensaio', [
    '== a ensaio_frase | 1s | texto="Frase"',
    '== b ensaio_imagem | 1s',
    '== c ensaio_imagem_texto | 1s | titulo="Título"',
  ], ['1_um.png', '2_dois.png']);

  const imagens = await imagensRenderizadas(m);

  assert.deepEqual(imagens, { a: undefined, b: 'originais/imagens/1_um.png', c: 'originais/imagens/2_dois.png' });
});
