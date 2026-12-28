// T28 comp. 1 a 3 e "Nunca pedido à internet": as 3 thumbs, a folha, o tamanho, o peso e a repetição.
import { PASTA_DADOS_TESTE, gerarOk, gravarObra, iguais, jpgsDe, linhasDeAviso, opcao, tamanhoDoJpeg } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';

// colagem_editorial não tem bloco `thumb`: permite todos os estilos, inclusive `papel`.
const PERFIL = 'colagem_editorial';
// Ruído: o pior caso para o peso do JPEG.
const ruido = gravarObra('ruido', 'color=gray:s=2560x1440', 'noise=alls=100:allf=u,format=rgb24');
const LINHAS = [
  opcao(1, 'carimbo', `imagem="${ruido}" foco="0.36,0.40" zoom=1.6 texto="Plano / família" carimbo="Cancelado"`),
  opcao(2, 'desmorona', `imagem="${ruido}" texto="Lucro"`),
  opcao(3, 'papel', `imagem="${ruido}" texto="Parabéns, / perderam."`),
];
const REDE = ['thumbs_sem_rede_duble.ts'];
let primeira: Awaited<ReturnType<typeof gerarOk>>;
let segunda: Awaited<ReturnType<typeof gerarOk>>;

before(async () => {
  const rodar = () => gerarOk(LINHAS, { duble: REDE, perfil: PERFIL });
  [primeira, segunda] = await Promise.all([rodar(), rodar()]);
});

test('T28 comp. 1: grava as 3 thumbs e a folha na pasta de saída', () => {
  assert.deepEqual(jpgsDe(primeira.pasta), ['folha.jpg', 'thumb_1.jpg', 'thumb_2.jpg', 'thumb_3.jpg']);
});

test('T28 comp. 1: a folha tem área para as 3 em tamanho normal e em 168x94', () => {
  const folha = tamanhoDoJpeg(path.join(primeira.pasta, 'folha.jpg'));

  assert.ok(folha.largura * folha.altura >= 3 * (1280 * 720 + 168 * 94), `${folha.largura}x${folha.altura}`);
});

test('T28 comp. 3: cada thumb tem 1280x720 e até 2 MB', () => {
  for (const n of [1, 2, 3]) {
    const { largura, altura, bytes } = tamanhoDoJpeg(primeira.jpg(n));
    assert.deepEqual([largura, altura], [1280, 720], `thumb_${n}`);
    assert.ok(bytes <= 2 * 1024 * 1024, `thumb_${n}: ${bytes} bytes`);
  }
});

test('T28 comp. 3: o mesmo arquivo gera os mesmos bytes em duas execuções', () => {
  for (const n of [1, 2, 3]) assert.ok(iguais(primeira.jpg(n), segunda.jpg(n)), `thumb_${n} mudou`);
});

test('T28 comp. 9: perfil sem o bloco thumb permite papel', () => {
  assert.ok(tamanhoDoJpeg(primeira.jpg(3)).bytes > 0);
});

test('T28 comp. 10: 3 opções com estilos diferentes não dão aviso', () => {
  assert.doesNotMatch(linhasDeAviso(primeira.saida), /estilo|op[cç]|menos/i);
});

test('T28 Nunca: nenhum pedido à internet para gerar a thumb', () => {
  const registro = path.join(PASTA_DADOS_TESTE, 'rede.log');

  assert.equal(existsSync(registro) ? readFileSync(registro, 'utf-8') : '', '');
});
