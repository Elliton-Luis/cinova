// T48: a imagem faz o que a fala diz (quebra, chão que cai, troca, auréola) e o quadro é determinístico.
import {
  AREA, PARADA, conferirMesmoQuadro, daCor, linha, mudados, normal, pedacosDe, prepararVivo, tela,
} from './ensaio_vivo_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { falaCom } from './quadro_de_teste.ts';

prepararVivo();

const QUEBRA = `== c1 vivo_quadro | 6s | imagem="obra.png" ${PARADA} efeito=quebra area="${AREA}" fundo_limpo="fundo.png"`;
const CHAO = `== c1 vivo_quadro | 6s | imagem="obra.png" ${PARADA} efeito=chao_cai area="0.6" recorte="figura.png"`;
const AOS_2S = falaCom(['agora', 48], ['fim', 100]);

test('T48: na quebra, a area fica inteira antes do quando_efeito e cai sobre o fundo limpo depois', async () => {
  const tl = linha(`${QUEBRA} quando_efeito="agora"`, '16:9', AOS_2S);
  const [antes, depois] = [await tela(tl, 36), await tela(tl, tl.duracao - 1)];

  assert.ok(daCor(antes, 'vermelho').fracao > 0.08, `antes: ${daCor(antes, 'vermelho').fracao}`);
  assert.ok(daCor(depois, 'vermelho').fracao < 0.03, `depois: ${daCor(depois, 'vermelho').fracao}`);
  assert.ok(daCor(depois, 'azul').fracao > 0.45, 'o ceu fora da area continua');
});

test('T48: no chao que cai, o chao some, o ceu apaga e so o recorte fica', async () => {
  const tl = linha(`${CHAO} quando_efeito="agora"`, '16:9', AOS_2S);
  const [antes, depois] = [await tela(tl, 36), await tela(tl, tl.duracao - 1)];

  assert.ok(daCor(antes, 'verde').fracao > 0.25);
  assert.ok(daCor(depois, 'verde').fracao < 0.03, `chao: ${daCor(depois, 'verde').fracao}`);
  assert.ok(daCor(depois, 'azul').fracao < 0.03, `ceu: ${daCor(depois, 'azul').fracao}`);
  assert.ok(daCor(depois, 'amarelo').fracao > 0.03, `recorte: ${daCor(depois, 'amarelo').fracao}`);
});

test('T48: brilho=true muda a area antes da quebra', async () => {
  const cena = (extra: string) => linha(`${QUEBRA.replace('obra.png', 'tracos.png')} quando_efeito="fim" ${extra}`, '16:9', AOS_2S);
  const [sem, com] = [await tela(cena(''), 80), await tela(cena('brilho=true'), 80)];

  assert.ok(mudados(sem, com) > 0.002, `${mudados(sem, com)}`);
});

for (const [nome, cena] of [['quebra', QUEBRA], ['chao_cai', CHAO]]) {
  test(`T48 comp. 11: os cacos de ${nome} saem iguais em 2 desenhos`, async () => {
    const tl = linha(`${cena} quando_efeito="agora"`, '16:9', AOS_2S);
    for (const frame of [58, 75]) await conferirMesmoQuadro(tl, frame);
    assert.ok(mudados(await tela(tl, 58), await tela(tl, 75)) > 0.002, 'os cacos nao se mexem');
  });
}

test('T48: na troca, o recorte fica no mesmo lugar e o mundo novo acende atras dele', async () => {
  const tl = linha(`${CHAO}\n== c2 vivo_troca | 6s | imagem="mundo.png" recorte="figura.png" ${PARADA}`);
  const inicio = tl.cenas[1].inicio;
  const [antes, comeco, fim] = [await tela(tl, inicio - 1), await tela(tl, inicio + 30), await tela(tl, tl.duracao - 1)];
  const figura = daCor(antes, 'amarelo');

  assert.ok(figura.fracao > 0.03);
  for (const quadro of [comeco, fim]) {
    const agora = daCor(quadro, 'amarelo');
    for (const lado of ['esquerda', 'topo', 'direita', 'base'] as const) {
      assert.ok(Math.abs(agora[lado] - figura[lado]) <= 12, `${lado}: ${figura[lado]} virou ${agora[lado]}`);
    }
  }
  assert.ok(daCor(fim, 'magenta').fracao > 0.4, `mundo novo: ${daCor(fim, 'magenta').fracao}`);
});

test('T48: a aureola se desenha no ponto pedido e gira', async () => {
  const cena = (extra: string) => linha(`== c1 vivo_troca | 6s | imagem="mundo.png" recorte="figura.png" ${PARADA} ${extra}`, '16:9', AOS_2S);
  const [sem, com] = [cena(''), cena('aureola="0.5,0.25,0.12" quando_aureola="agora"')];
  const fim = sem.duracao - 1;

  assert.ok(mudados(await tela(sem, fim), await tela(com, fim)) > 0.002, 'sem auréola na tela');
  assert.ok(mudados(await tela(com, fim - 24), await tela(com, fim)) > 0.0003, 'a auréola nao gira');
});

test('T48: titulo_final entra so no quando_titulo_final', async () => {
  const tl = linha('== c1 vivo_troca | 6s | imagem="mundo.png" recorte="figura.png" titulo_final="Outro mundo" quando_titulo_final="fim"',
    '16:9', AOS_2S);
  const vistos = async (frame: number) => pedacosDe((await tela(tl, frame)).textos, 'Outro mundo');

  assert.deepEqual(await vistos(60), []);
  assert.ok(normal((await vistos(135)).map((t) => t.texto).join('')).includes(normal('mundo')));
});

test('T48: a definicao mostra chapeu padrao, termo, significado e origem a esquerda', async () => {
  const tl = linha('== c1 vivo_definicao | 6s | imagem="obra.png" termo="Idolatria" significado="Dar a uma coisa o lugar de tudo." origem="grego"');
  const { textos } = await tela(tl, 120);
  for (const escrito of ['Definição', 'Idolatria', 'Dar a uma coisa o lugar de tudo.', 'grego']) {
    const achados = pedacosDe(textos, escrito);
    assert.ok(normal(achados.map((t) => t.texto).join('')).includes(normal(escrito)), `falta "${escrito}"`);
    for (const c of achados.flatMap((t) => t.caixas)) assert.ok(c.x + c.l / 2 < 1920 * 0.6, `"${escrito}" nao esta a esquerda: ${c.x}`);
  }
});

/** Fração dos pontos no vermelho do traço, num quadro sem nenhuma imagem vermelha. */
async function doTraco(extra: string, frame: number): Promise<number> {
  const tl = linha(`== c1 vivo_quadro | 6s | imagem="preto.png" fundo_limpo="preto.png" efeito=quebra area="${AREA}" ${PARADA} titulo="Não é uma lei nova." quando_efeito="agora" ${extra}`,
    '16:9', AOS_2S);
  const { rgb } = await tela(tl, frame);
  let n = 0;
  // O traço é fino: o ponto dele se mistura com a letra marfim e com o fundo.
  for (let i = 0; i < rgb.length; i += 3) if (rgb[i] > 130 && rgb[i + 1] < rgb[i] * 0.62 && rgb[i + 2] < rgb[i] * 0.6) n++;
  return n / (rgb.length / 3);
}

/** O que o `risco` acrescenta ao quadro: a franja colorida das letras sai na conta sem ele. */
const tracoNoQuadro = async (extra: string, frame: number) =>
  await doTraco(`risco="lei nova" ${extra}`, frame) - await doTraco(extra, frame);

test('T48: sem quando_risco, o traco vermelho sai junto com o efeito', async () => {
  assert.ok(await tracoNoQuadro('', 36) < 0.0002, 'o traco saiu antes do efeito');
  assert.ok(await tracoNoQuadro('', 80) > 0.0004, 'sem traco depois do efeito');
});

test('T48: com quando_risco, o traco espera a palavra dele', async () => {
  assert.ok(await tracoNoQuadro('quando_risco="fim"', 80) < 0.0002, 'o traco saiu com o efeito');
  assert.ok(await tracoNoQuadro('quando_risco="fim"', 135) > 0.0004, 'sem traco depois da palavra');
});

test('T48 comp. 9: o titulo fica na pausa ate 0,3 s antes da troca e nao vaza para a cena seguinte', async () => {
  const titulo = 'Ninguém fica neutro';
  const tl = linha(`== c1 vivo_quadro | 4s | pausa=2 imagem="obra.png" titulo="${titulo}"\n== c2 vivo_quadro | 4s | imagem="mundo.png"`);
  const troca = tl.cenas[1].inicio;
  const vistos = async (frame: number) => pedacosDe((await tela(tl, frame)).textos, titulo);
  assert.equal(troca, 144);

  for (const frame of [110, troca - 9]) {
    const textos = await vistos(frame);
    assert.ok(normal(textos.map((t) => t.texto).join('')).includes(normal(titulo)), `sem o titulo no quadro ${frame}`);
    assert.ok(textos.every((t) => t.opacidade >= 0.9), `titulo apagando no quadro ${frame}`);
  }
  for (const frame of [troca, troca + 6, troca + 12, troca + 24]) assert.deepEqual(await vistos(frame), [], `quadro ${frame}`);
});
