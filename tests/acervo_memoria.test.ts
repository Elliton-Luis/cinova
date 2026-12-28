// T14 comp. 7 e 8: o que entra na memória de uso, nos casos que a revisão fixou.
import {
  PASTA_DADOS_TESTE, acervo, apagarProjetos, arquivoDeRoteiro, cenaComImagem, cenaDeFrase, cli, criarVideo,
  gravarIndice, imagem, textoDoVideo, usosDe, type Criado, type Video,
} from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, test } from 'node:test';

const alvo = imagem('alvo');
const nova = imagem('nova');
gravarIndice([alvo, nova]);

beforeEach(apagarProjetos);

const comImagem = (titulo: string, foto = alvo): Video => ({ titulo, cenas: [cenaComImagem('a', foto)] });

function validarArquivo(arquivo: string): string {
  const r = cli('roteiro', 'validar', arquivo);
  assert.equal(r.status, 0, r.saida);
  return r.saida;
}
const validar = (v: Video) => validarArquivo(arquivoDeRoteiro(textoDoVideo(v)));

// Como o manifesto fica depois que a `busca_imagem` achou a obra no acervo.
function vincularDoAcervo(criado: Criado): void {
  const arquivo = path.join(criado.pasta, 'manifesto.json');
  const manifesto = JSON.parse(readFileSync(arquivo, 'utf-8')) as Record<string, unknown>;
  manifesto.imagens_por_cena = { a: { caminho: alvo.caminho_relativo, busca: 'obra' } };
  writeFileSync(arquivo, JSON.stringify(manifesto, null, 2));
}

const comBusca: Video = { titulo: 'Com busca', cenas: ['== a ensaio_imagem | 2s | busca_imagem="obra"'] };

test('T14 comp. 7: a imagem do acervo trazida por busca_imagem conta como uso', () => {
  vincularDoAcervo(criarVideo(comBusca, 1));

  assert.equal(usosDe(acervo('imagens'), alvo), 1);
  assert.match(validar(comImagem('Outro')), /A imagem "[^"]*alvo[^"]*" já apareceu em "[^"]+"\./);
});

test('T14 comp. 7: a mesma imagem no roteiro e no manifesto conta uma vez', () => {
  vincularDoAcervo(criarVideo({ titulo: 'Os dois', cenas: [comBusca.cenas[0], cenaComImagem('b', alvo)] }, 1));

  assert.equal(usosDe(acervo('imagens'), alvo), 1);
});

test('T14 comp. 7: o projeto atual fica fora mesmo com o caminho em outra caixa', { skip: process.platform !== 'win32' }, () => {
  const atual = criarVideo(comImagem('Unico'), 1);
  const relativo = path.relative(PASTA_DADOS_TESTE, atual.roteiro);

  for (const trocado of [relativo.toUpperCase(), relativo.replace('projetos', 'Projetos')]) {
    assert.doesNotMatch(validarArquivo(path.join(PASTA_DADOS_TESTE, trocado)), /já apareceu/, trocado);
  }
});

test('T14 comp. 7: projeto sem roteiro.txt nao ocupa uma das 5 vagas', () => {
  criarVideo(comImagem('Antigo'), 1);
  for (const dia of [2, 3, 4, 5]) criarVideo(comImagem(`Meio ${dia}`, nova), dia);
  rmSync(criarVideo(comImagem('Sem roteiro', nova), 6).roteiro);

  assert.equal(usosDe(acervo('imagens'), alvo), 1);
});

test('T14 comp. 8: cena sem entrada vale corte', async (t) => {
  const frase = (titulo: string, entrada?: string): Video => ({
    titulo,
    cenas: [entrada ? cenaDeFrase('a', entrada) : '== a ensaio_frase | 2s | texto="Uma ideia"'],
  });
  const casos: [string, string | undefined, string | undefined, boolean][] = [
    ['antes sem entrada, agora corte', undefined, 'corte', true],
    ['antes corte, agora sem entrada', 'corte', undefined, true],
    ['nenhum com entrada', undefined, undefined, true],
    ['antes sem entrada, agora circulo', undefined, 'circulo', false],
  ];
  for (const [nome, antes, agora, avisa] of casos) {
    await t.test(nome, () => {
      apagarProjetos();
      criarVideo(frase('Um', antes), 1);
      criarVideo(frase('Dois', antes), 2);

      const saida = validar(frase('Novo', agora));

      assert.equal(/aviso.*(entrada|primeira cena|abertura)/i.test(saida), avisa, saida);
    });
  }
});
