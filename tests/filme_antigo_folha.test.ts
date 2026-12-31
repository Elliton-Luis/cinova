// T33 comp. 7: a folha rápida e as thumbs saem sem o efeito. Render de verdade, com e sem a força.
import { cli, criarProjeto, gravarRoteiro } from './plano_de_teste.ts';
import { assertIguais } from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { copiar, copiarRepositorio } from './copia_do_repositorio.ts';
import { corLisa, gerar, opcao, REPOSITORIO } from './thumbs_de_teste.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

/** Os pontos do JPEG, em PNG, para comparar. */
function comoPng(jpg: string): Buffer {
  const saida = `${jpg}.png`;
  ffmpeg(['-i', jpg, saida]);
  return readFileSync(saida);
}

test('T33 comp. 7: a folha rapida e igual com forca 1 e com forca 0', async () => {
  const folhas: Buffer[] = [];
  for (const forca of ['1', '0']) {
    const projeto = await criarProjeto(gravarRoteiro('t33_folha',
      ['== a1 ensaio_frase | 3s | texto="Ideia"', '== a2 ensaio_frase | 3s | texto="Fim" filme=troca'],
      [`filme_antigo: ${forca}`]));
    await cli(['conferir', projeto.id, '--folha']);
    folhas.push(comoPng(path.join(projeto.pasta, 'intermediarios', 'folha_rapida.jpg')));
  }

  await assertIguais(folhas[0], folhas[1], 'folha com e sem o efeito');
});

test('T33 comp. 7: a thumb e igual num perfil com e sem o campo', async () => {
  const copia = copiarRepositorio({ comDependencias: true });
  try {
    for (const pasta of ['fontes', 'papelaria']) copiar(path.join(REPOSITORIO, 'assets', pasta), path.join(copia.raiz, 'assets', pasta));
    const perfil = JSON.parse(readFileSync(path.join(copia.raiz, 'perfis', 'ensaio_escuro', 'perfil.json'), 'utf-8'));
    delete perfil.filme_antigo;
    mkdirSync(path.join(copia.raiz, 'perfis', 'sem_filme'));
    writeFileSync(path.join(copia.raiz, 'perfis', 'sem_filme', 'perfil.json'), JSON.stringify({ ...perfil, id: 'sem_filme' }));
    const obra = corLisa('t33_obra', 'gray');
    const linhas = [opcao(1, 'carimbo', `imagem="${obra}" texto="Plano" carimbo="Fim"`)];
    const thumbs: Buffer[] = [];
    for (const nome of ['ensaio_escuro', 'sem_filme']) {
      const r = await gerar(linhas, { perfil: nome, raiz: copia.raiz });
      assert.equal(r.status, 0, r.saida);
      thumbs.push(comoPng(r.jpg(1)));
    }

    await assertIguais(thumbs[0], thumbs[1], 'thumb com e sem o efeito');
  } finally {
    copia.apagar();
  }
});
