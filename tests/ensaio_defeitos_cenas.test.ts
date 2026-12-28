// T12, itens 12, 14 e 15: quadro da definição, texto sob o dueto que cresce e mapa com dois ramos. Com render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepararAuditoria, PROPORCOES, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';
import { falaCom } from './quadro_de_teste.ts';

prepararAuditoria();

const brilho = (t: Tela, i: number) => 0.2126 * t.rgb[i * 3] + 0.7152 * t.rgb[i * 3 + 1] + 0.0722 * t.rgb[i * 3 + 2];
/** Os pontos onde há um contorno: o fundo liso e o degradê não têm nenhum. */
function contornos(t: Tela): number[] {
  const achados: number[] = [];
  for (let i = 0; i < t.largura * (t.altura - 1) - 1; i++) {
    const v = brilho(t, i);
    if (Math.abs(v - brilho(t, i + 1)) > 4 || Math.abs(v - brilho(t, i + t.largura)) > 4) achados.push(i);
  }
  return achados;
}

/** Linhas da tela com um traço reto de mais de um quinto da largura: a borda de um quadro. */
function bordasRetas(t: Tela): number {
  const marcados = new Set(contornos(t));
  let linhas = 0;
  for (let y = 0; y < t.altura; y++) {
    let [seguidos, maior] = [0, 0];
    for (let x = 0; x < t.largura; x++) {
      seguidos = marcados.has(y * t.largura + x) ? seguidos + 1 : 0;
      maior = Math.max(maior, seguidos);
    }
    linhas += Number(maior > t.largura / 5);
  }
  return linhas;
}

test('T12 item 12: o quadro da definicao so aparece junto com o termo', async (t) => {
  const falas = falaCom(['agora', 0], ['paradoxo', 90]);
  const cena = '== c1 ensaio_definicao | 6s | chapeu="O paradoxo" termo="Paradoxo" origem="grego" '
    + 'significado="Ideia que parece se contradizer" texto="O céu escuro vira um problema." quando_termo="paradoxo"';
  for (const [formato] of PROPORCOES) {
    await t.test(formato, async () => {
      const tl = roteiroEmTela(cena, formato, falas);
      const antes = bordasRetas(await tela(tl, 60, true));
      const depois = bordasRetas(await tela(tl, tl.duracao - 2, true));
      // T31 comp. 10c: sem obra o termo pode entrar no começo. Então o quadro já vem com ele.
      const temTermo = (await tela(tl, 60)).textos.some((x) => x.texto.toLowerCase() === 'paradoxo' && x.opacidade >= 0.3);

      assert.ok(depois >= 2, `sem quadro depois do termo: ${depois} bordas`);
      assert.ok(antes === 0 || temTermo, 'quadro vazio antes do termo');
    });
  }
});

const azul = (t: Tela, i: number) => t.rgb[i * 3 + 2] > 180 && t.rgb[i * 3] < 60 && t.rgb[i * 3 + 1] < 60;

test('T12 item 14: o texto da esquerda some antes de a imagem da direita passar por cima', async (t) => {
  const falas = falaCom(['bomba', 20], ['aceita', 80]);
  const cena = '== c1 ensaio_dueto | 8s | esq_imagem="vermelho.png" dir_imagem="quadrantes.png" '
    + 'esq_texto="Floresta: troncos por toda parte" dir_texto="Bomba" final_titulo="Aceita"';
  for (const [formato] of PROPORCOES) {
    await t.test(formato, async () => {
      // A obra da direita é azul, para se distinguir do vermelho e das letras.
      const tl = roteiroEmTela(cena.replace('quadrantes.png', 'azul.png'), formato, falas);
      const doLado = async (f: number) => {
        const q = await tela(tl, f);
        return { q, textos: q.textos.filter((x) => /floresta|troncos/i.test(x.texto) && x.opacidade >= 0.1) };
      };
      const inicio = await doLado(75);
      assert.ok(inicio.textos.length > 0, 'sem o texto da esquerda antes de crescer');
      const caixas = inicio.textos.flatMap((x) => x.caixas);
      for (let f = 80; f <= 124; f += 4) {
        const { q, textos } = await doLado(f);
        if (!textos.length) continue;
        let [cobertos, total] = [0, 0];
        for (const c of caixas) {
          for (let y = Math.floor(c.y / 4); y < (c.y + c.a) / 4; y++) {
            for (let x = Math.floor(c.x / 4); x < (c.x + c.l) / 4; x++, total++) cobertos += Number(azul(q, y * q.largura + x));
          }
        }
        assert.ok(cobertos / total < 0.05, `quadro ${f}: texto visível com a imagem por cima (${(cobertos / total).toFixed(2)})`);
      }
      assert.deepEqual((await doLado(130)).textos, [], 'o texto ficou depois de crescer');
    });
  }
});

test('T12 item 15: com 2 ramos o mapa ocupa 70 % da largura util em 16:9', async (t) => {
  const casos: [string, string][] = [
    ['ramos curtos', 'Fé: crer; Ciência: ver'],
    ['como no vídeo das tulipas', 'Preço: sobe porque creem; História: espalha do mesmo jeito'],
  ];
  for (const [nome, ramos] of casos) {
    await t.test(nome, async () => {
      const tl = roteiroEmTela(`== c1 ensaio_mapa | 6s | centro="Duas lições" ramos="${ramos}"`);
      const q = await tela(tl, tl.duracao - 2);
      const xs = contornos(q).map((i) => i % q.largura);
      const ocupado = (Math.max(...xs) - Math.min(...xs)) / (q.largura * 0.9);

      assert.ok(ocupado >= 0.7, `ocupa ${(ocupado * 100).toFixed(0)} %`);
    });
  }
});
