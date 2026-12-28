// T12 comp. 18 e 19: o escurecimento sem borda, que entra com o texto, e a gravura clara sem estourar.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { prepararAuditoria, PROPORCOES, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';
import { CENAS, linhaDaCena } from './cenas_de_teste_t12.ts';
import { falaCom } from './quadro_de_teste.ts';

prepararAuditoria();

const brilhoDe = (t: Tela, x: number, y: number) => {
  const i = (y * t.largura + x) * 3;
  return 0.2126 * t.rgb[i] + 0.7152 * t.rgb[i + 1] + 0.0722 * t.rgb[i + 2];
};
/** Brilho com a mediana de 5×5: tira as linhas finas e deixa as bordas de uma caixa. */
function liso(t: Tela): number[][] {
  return Array.from({ length: t.altura - 4 }, (_, y) => Array.from({ length: t.largura - 4 }, (_, x) => {
    const vizinhos = [0, 1, 2, 3, 4].flatMap((dy) => [0, 1, 2, 3, 4].map((dx) => brilhoDe(t, x + dx, y + dy)));
    return vizinhos.sort((a, b) => a - b)[12];
  }));
}
/** O maior salto de brilho entre pontos a 3 de distância (12 px da composição). */
function maiorDegrau(mapa: number[][]): number {
  let maior = 0;
  mapa.forEach((linha, y) => linha.forEach((v, x) => {
    maior = Math.max(maior, Math.abs(v - (linha[x + 3] ?? v)), Math.abs(v - (mapa[y + 3]?.[x] ?? v)));
  }));
  return maior;
}
/** O brilho que só os 5 % mais claros passam: a parte da obra longe do texto. */
const alto = (t: Tela) => {
  const todos: number[] = [];
  for (let y = 0; y < t.altura; y++) for (let x = 0; x < t.largura; x++) todos.push(brilhoDe(t, x, y));
  return todos.sort((a, b) => a - b)[Math.floor(todos.length * 0.95)];
};
const media = (t: Tela) => {
  let soma = 0;
  for (let y = 0; y < t.altura; y++) for (let x = 0; x < t.largura; x++) soma += brilhoDe(t, x, y);
  return soma / (t.largura * t.altura);
};

const SOBRE_A_OBRA: [string, string, Record<string, string>][] = [
  ['cheia', 'ensaio_imagem', { ...CENAS.ensaio_imagem, modo: 'cheia', movimento: 'nenhum' }],
  ['frase', 'ensaio_frase', { ...CENAS.ensaio_frase, imagem: 'claro.png', movimento: 'nenhum' }],
];

test('T12 comp. 18: nenhuma borda dura de escurecimento atras do texto', async (t) => {
  for (const [formato] of PROPORCOES) {
    for (const [nome, tipo, params] of SOBRE_A_OBRA) {
      await t.test(`${formato} ${nome}`, async () => {
        const tl = roteiroEmTela(linhaDaCena(tipo, params), formato);
        const q = await tela(tl, tl.duracao - 2, true);
        const degrau = maiorDegrau(liso(q));

        assert.ok(degrau <= 30, `salto de ${degrau.toFixed(0)} em 12 px`);
      });
      // Obra de brilho médio (160): a referência deixa perto de 45 % na média e mais de 80 % longe do texto.
      await t.test(`${formato} ${nome}: a obra escurece de leve`, async () => {
        const tl = roteiroEmTela(linhaDaCena(tipo, { ...params, imagem: 'medio.png' }), formato);
        const q = await tela(tl, tl.duracao - 2, true);

        assert.ok(media(q) > 56, `brilho médio ${media(q).toFixed(0)} de 160`);
        assert.ok(alto(q) > 100, `longe do texto ${alto(q).toFixed(0)} de 160`);
      });
    }
  }
});

test('T12 comp. 18: antes de o texto entrar nao ha area escura vazia', async (t) => {
  const falas = falaCom(['agora', 0], ['porta', 90]);
  for (const [nome, tipo, chave] of [['cheia', 'ensaio_imagem', 'titulo'], ['frase', 'ensaio_frase', 'texto']]) {
    await t.test(nome, async () => {
      const base = `== c1 ${tipo} | 6s | imagem="claro.png" movimento="nenhum"${tipo === 'ensaio_imagem' ? ' modo="cheia"' : ''}`;
      const com = roteiroEmTela(`${base} ${chave}="Porta aberta" quando_${chave}="porta"`, '16:9', falas);
      const [antes, limpa] = [await tela(com, 60, true), await tela(roteiroEmTela(base, '16:9', falas), 60)];
      const [a, l] = [liso(antes), liso(limpa)];
      const pior = Math.max(...l.map((linha, y) => Math.max(...linha.map((v, x) => v - a[y][x]))));

      assert.ok(pior < 25, `área ${pior.toFixed(0)} mais escura antes de o texto entrar`);
    });
  }
});

const gravura = async (tipo: string, params: string) => tela(
  roteiroEmTela(`== c1 ${tipo} | 4s | titulo="Obra" movimento="nenhum" ${params}`), 70, true,
);
/** Brilho médio do miolo da maior obra. */
function miolo(t: Tela): number {
  const c = [...t.imagens].sort((a, b) => b.l * b.a - a.l * a.a)[0];
  assert.ok(c, 'sem obra na tela');
  let [soma, n] = [0, 0];
  for (let y = Math.ceil((c.y + c.a / 4) / 4); y < (c.y + (3 * c.a) / 4) / 4; y++) {
    for (let x = Math.ceil((c.x + c.l / 4) / 4); x < (c.x + (3 * c.l) / 4) / 4; x++, n++) soma += brilhoDe(t, x, y);
  }
  return soma / n;
}

test('T12 comp. 19: inverter=true deixa o fundo escuro e o traco claro', async (t) => {
  for (const tipo of ['ensaio_imagem_texto', 'ensaio_definicao', 'ensaio_imagem']) {
    await t.test(tipo, async () => {
      const [normal, invertida] = [await gravura(tipo, 'imagem="gravura.png"'), await gravura(tipo, 'imagem="gravura.png" inverter=true')];

      assert.ok(miolo(normal) > 150, `sem inverter: ${miolo(normal).toFixed(0)}`);
      assert.ok(miolo(invertida) < 70, `com inverter: ${miolo(invertida).toFixed(0)}`);
    });
  }
  await t.test('o traço continua', async () => {
    const q = await gravura('ensaio_imagem', 'imagem="gravura.png" modo="cheia" inverter=true');
    let claros = 0;
    for (let y = 0; y < q.altura; y++) for (let x = 0; x < q.largura; x++) claros += Number(brilhoDe(q, x, y) > 90);

    assert.ok(claros > q.largura && claros < q.largura * q.altura * 0.3, `${claros} pontos claros`);
  });
});

test('T12 comp. 19: a tela cheia reduz o brilho da obra quase toda branca', async (t) => {
  for (const imagem of ['branco.png', 'gravura.png']) {
    await t.test(imagem, async () => {
      const q = await gravura('ensaio_imagem', `imagem="${imagem}" modo="cheia"`);
      let estourados = 0;
      for (let y = 0; y < q.altura; y++) for (let x = 0; x < q.largura; x++) estourados += Number(brilhoDe(q, x, y) > 220);

      assert.ok(estourados < q.largura * q.altura * 0.02, `${estourados} pontos estourados`);
      assert.ok(alto(q) > 90, `obra apagada: ${alto(q).toFixed(0)}`);
    });
  }
});

test('T12 comp. 19: a validacao aceita inverter=true nas cenas com obra', () => {
  const linhas = ['ensaio_imagem', 'ensaio_imagem_texto', 'ensaio_definicao', 'ensaio_frase', 'ensaio_dueto']
    .map((tipo, i) => `== c${i} ${tipo} | 4s | inverter=true`).join('\n');
  const roteiro = interpretarRoteiro(`titulo: I\nperfil: ensaio_escuro\n${linhas}\n`);
  const r = validarRoteiroContraPerfil(roteiro, carregarPerfil('ensaio_escuro'), 'sem_voz');

  assert.deepEqual([...r.erros, ...r.avisos].filter((a) => a.includes('inverter')), []);
});
