// T28 comp. 5, 8, 16 e 17, acrescentados pela revisão do contrato.
import { L, REPOSITORIO, corLisa, gerar, gerarOk, gravarObra, lerImagem, noAcervo, opcao, rodarCli, vermelho } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, describe, test } from 'node:test';
import { copiar, copiarRepositorio } from './copia_do_repositorio.ts';

const obra = corLisa('escura', '0x181818');
const em = (n: number, estilo: string, params: string) => opcao(n, estilo, `imagem="${obra}" ${params}`);

describe('T28 comp. 5: valor inválido é erro com os valores aceitos', { concurrency: true }, () => {
  const INVALIDOS: [string, RegExp][] = [
    ['foco="1.5,0.5"', /0.*1/], ['foco="meio"', /0.*1/],
    ['zoom=0.5', /1.*3/], ['zoom=3.5', /1.*3/], ['zoom=perto', /1.*3/],
    ['luz=0.4', /0[.,]5.*2/], ['luz=2.5', /0[.,]5.*2/],
    ['lado=cima', /direita/], ['negativo=preto', /\bcor\b/],
  ];
  for (const [param, aceitos] of INVALIDOS) {
    test(param, async () => {
      const g = await gerar([em(1, 'cruza', 'texto="Amém"'), em(2, 'cruza', `texto="Lucro" ${param}`)]);

      assert.notEqual(g.status, 0, `devia recusar:\n${g.saida}`);
      assert.match(g.saida, /(op[cç][aã]o|thumb|==)[ _]*2\b/i);
      assert.match(g.saida, new RegExp(param.split('=')[0]));
      assert.match(g.saida, aceitos, 'a mensagem não diz os valores aceitos');
      assert.equal(existsSync(g.jpg(2)), false);
    });
  }
});

test('T28 comp. 5 e 16: os limites são aceitos, e com --saida nenhuma thumb antiga é apagada', async () => {
  const pasta = noAcervo('saida_com_antigas');
  mkdirSync(pasta, { recursive: true });
  writeFileSync(path.join(pasta, 'thumb_3.jpg'), 'antiga');
  const arquivo = noAcervo('limites.txt');
  writeFileSync(arquivo, [
    em(1, 'cruza', 'texto="Amém" zoom=1 luz=0.5 foco="0,0"'),
    em(2, 'carimbo', 'texto="Plano" carimbo="Fim" zoom=3 luz=2 foco="1,1" lado=direita'),
  ].join('\n'));

  const r = await rodarCli(['thumbs', `--arquivo=${arquivo}`, `--saida=${pasta}`, '--perfil=ensaio_escuro']);

  assert.equal(r.status, 0, r.saida);
  assert.ok(existsSync(path.join(pasta, 'thumb_2.jpg')), r.saida);
  assert.equal(readFileSync(path.join(pasta, 'thumb_3.jpg'), 'utf-8'), 'antiga');
});

test('T28 comp. 8: objeto em tema escuro recorta o fundo claro, e recorte=nao desliga', async () => {
  // Um quadrado vermelho "fotografado" sobre papel claro.
  const foto = gravarObra('foto_em_papel', 'color=0xF2ECDD:s=1000x1000', 'drawbox=x=300:y=300:w=400:h=400:color=0xA00000:t=fill');
  const linha = (n: number, extra: string) => opcao(n, 'objeto', `imagem="${foto}" texto="I" frase="a" ${extra}`);

  const g = await gerarOk([linha(1, ''), linha(2, 'recorte=nao')]);

  const [recortada, inteira] = [lerImagem(g.jpg(1)), lerImagem(g.jpg(2))];
  const papel = (r: number, gg: number, b: number) => r > 150 && gg > 140 && b > 120 && r - b < 80;
  assert.ok(inteira.conta(papel) > 50_000, 'com recorte=nao o fundo da foto aparece');
  assert.ok(recortada.conta(papel) < inteira.conta(papel) * 0.25, `sobrou papel: ${recortada.conta(papel)} pixels`);
  assert.ok(recortada.conta(vermelho) > 3000, 'o objeto sumiu junto com o fundo');
});

/** Contraste da WCAG entre duas cores. */
function contraste(a: number[], b: number[]): number {
  const relativa = (cor: number[]) => cor
    .map((v) => v / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((soma, v, i) => soma + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [claro, escuro] = [relativa(a), relativa(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

describe('T28 comp. 17: sem o bloco thumb, a cor forte tem contraste de 4,5 com o fundo', () => {
  const copia = copiarRepositorio({ comDependencias: true });
  for (const pasta of ['fontes', 'papelaria']) copiar(path.join(REPOSITORIO, 'assets', pasta), path.join(copia.raiz, 'assets', pasta));
  after(copia.apagar);

  const TEMAS: [string, string, string][] = [
    ['ensaio_escuro', 'destaque igual ao fundo escuro', '#141210'],
    ['colagem_editorial', 'destaque quase igual ao fundo claro', '#EDE7DA'],
  ];
  for (const [base, caso, fraca] of TEMAS) {
    test(caso, async () => {
      const id = `fraco_${base}`;
      const perfil = JSON.parse(readFileSync(path.join(REPOSITORIO, 'perfis', base, 'perfil.json'), 'utf-8'));
      delete perfil.thumb;
      Object.assign(perfil, { id });
      Object.assign(perfil.tema, { destaque: fraca, destaque_secundario: fraca });
      mkdirSync(path.join(copia.raiz, 'perfis', id), { recursive: true });
      writeFileSync(path.join(copia.raiz, 'perfis', id, 'perfil.json'), JSON.stringify(perfil));

      const g = await gerarOk([em(1, 'carimbo', 'texto="MM / MM" carimbo="Fim"')], { perfil: id, raiz: copia.raiz });

      // As duas linhas ficam à esquerda; a segunda usa a cor forte.
      const q = lerImagem(g.jpg(1));
      const fundo = [...q.rgb.subarray((5 * L + 5) * 3, (5 * L + 5) * 3 + 3)];
      const legivel = (r: number, gg: number, b: number) => contraste([r, gg, b], fundo) >= 4.5;
      const linhas = [...new Set(q.pontos(legivel, { x0: 30, x1: 560, y0: 30, y1: 689 }).map((p) => p.y))];
      const faixas = linhas.sort((a, b) => a - b).reduce<number[][]>((achadas, y) => {
        const ultima = achadas.at(-1);
        if (ultima && y - ultima[1] <= 1) ultima[1] = y;
        else achadas.push([y, y]);
        return achadas;
      }, []).filter(([de, ate]) => ate - de > 60);
      assert.equal(faixas.length, 2, `linhas legíveis: ${JSON.stringify(faixas)}`);
    });
  }
});
