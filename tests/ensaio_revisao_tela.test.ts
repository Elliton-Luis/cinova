// T12, rodada 2, itens 3, 4 e 5: elemento vazio, coluna em 9:16 e itens do mapa. Com render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { junto, prepararAuditoria, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';
import { ate } from './cenas_de_teste_t12.ts';
import { topoDaLegenda } from './legenda_de_teste.ts';
import { falaCom } from './quadro_de_teste.ts';

prepararAuditoria();

const visiveis = (t: Tela) => t.textos.filter((x) => x.opacidade >= 0.3);

test('T12 r2 item 3: imagem sem imagem e so com faixa mostra a faixa ate 0,5 s', async (t) => {
  for (const [nome, falas] of [['sem fala', []], ['fala tardia', falaCom(['porta', 90])]] as const) {
    await t.test(nome, async () => {
      const tl = roteiroEmTela('== c1 ensaio_imagem | 6s | faixa="Porta aberta"', '16:9', [...falas]);
      const q = await tela(tl, 12);

      assert.ok(visiveis(q).some((x) => /porta/i.test(x.texto)), `faixa fora aos 0,5 s: ${junto(q)}`);
    });
  }
});

test('T12 r2 item 3: parametro vazio nao conta no intervalo dos outros', async () => {
  const cena = (extra: string) => roteiroEmTela(`== c1 ensaio_imagem_texto | 6s | texto="Porta aberta" ${extra}`);
  const [sem, vazio] = [await tela(cena(''), 12), await tela(cena('chapeu="" titulo=""'), 12)];

  assert.ok(visiveis(sem).length > 0, 'só o texto: fora aos 0,5 s');
  assert.equal(junto(vazio), junto(sem));
});

const NOS_LIMITES = {
  imagem: 'claro.png', chapeu: ate(40), titulo: ate(60, 2), texto: ate(140, 4), termo: ate(24, 6),
  significado: ate(60, 8), destaque: 'relâmpago', carimbo: ate(22, 3), credito: 'Autor, CC0',
};

test('T12 r2 item 4: em 9:16 a coluna no limite nao invade a faixa da legenda', async (t) => {
  const linha = Object.entries(NOS_LIMITES).map(([k, v]) => `${k}="${v}"`).join(' ');
  const tl = { ...roteiroEmTela(`== c1 ensaio_imagem_texto | 8s | ${linha}`, '9:16'), legendas: true };
  const [q, topo] = [await tela(tl, tl.duracao - 2), topoDaLegenda(1080, 1920)];

  await t.test('os textos ficam acima da legenda e dentro da tela', () => {
    for (const x of q.textos) {
      for (const c of x.caixas) {
        assert.ok(c.y + c.a <= topo + 2 && c.y >= -1 && c.x >= -1 && c.x + c.l <= 1081,
          `"${x.texto}" vai de ${c.y} a ${c.y + c.a}; a legenda começa em ${topo}`);
      }
    }
  });
  await t.test('a letra nao fica menor que o minimo', () => {
    const pequenos = `${NOS_LIMITES.chapeu} ${NOS_LIMITES.credito}`.toLowerCase();
    for (const x of q.textos) {
      const minimo = pequenos.includes(x.texto.toLowerCase()) ? 28 : 36;
      assert.ok(x.letra >= minimo - 0.5, `"${x.texto}" com ${x.letra.toFixed(1)} px`);
    }
  });
  await t.test('todos os elementos estao na tela', () => {
    const visto = junto(q).replace(/\s/g, '');
    const faltam = Object.entries(NOS_LIMITES).filter(([k]) => k !== 'imagem' && k !== 'destaque')
      .filter(([, v]) => !v.toLowerCase().split(' ').every((p) => visto.includes(p))).map(([k]) => k);
    assert.deepEqual(faltam, []);
  });
  await t.test('a imagem cede espaco, mas continua', () => {
    assert.ok(q.imagens.some((i) => i.a >= 100 && i.y + i.a <= topo + 2), JSON.stringify(q.imagens));
  });
});

test('T12 r2 item 4: em 9:16, com carimbo longo e destaque solto, a letra nao fica menor que 36 px', async (t) => {
  // Cada texto usa palavras que os outros não usam, para o teste saber de quem é cada letra.
  const [rotulo, titulo, texto] = [
    'Rótulo longo sobre hábitos antigos, Atenas',
    'Quem nunca duvidou jamais descobriu onde termina seu engano',
    'Pensar pede tempo, calma, atenção; toda certeza apressada envelhece mal na memória, porque depois ninguém '
      + 'lembra qual pergunta ficou sem resposta',
  ].map((s, i) => s.slice(0, [40, 60, 140][i]));
  const linha = `imagem="claro.png" chapeu="${rotulo}" titulo="${titulo}" texto="${texto}" termo="${ate(24, 6)}" `
    + `significado="${ate(60, 8)}" destaque="relâmpago" carimbo="NÃO É PROVA NENHUMA"`;
  const tl = { ...roteiroEmTela(`== c1 ensaio_imagem_texto | 8s | ${linha}`, '9:16'), legendas: true };
  const [q, topo] = [await tela(tl, tl.duracao - 2), topoDaLegenda(1080, 1920)];
  const palavras = (s: string) => s.toLowerCase().split(' ');
  const de = (param: string) => q.textos.filter((x) => palavras(x.texto).every((p) => palavras(param).includes(p)));

  await t.test('nenhuma letra abaixo de 36 px', () => {
    // O rótulo (chapeu) tem o mínimo de 28 px da T12, comportamento 8.
    const pequenos = q.textos.filter((x) => x.letra < (de(rotulo).includes(x) ? 28 : 36) - 0.5);
    assert.deepEqual(pequenos.map((x) => `${x.texto} ${x.letra.toFixed(1)}`), []);
    assert.match(junto(q).replace(/\s/g, ''), /nãoéprovanenhuma/);
  });
  await t.test('o titulo e maior que o texto', () => {
    const [doTitulo, doTexto] = [de(titulo), de(texto)];
    assert.ok(doTitulo.length > 0 && doTexto.length > 0, junto(q));
    const [menor, maior] = [Math.min(...doTitulo.map((x) => x.letra)), Math.max(...doTexto.map((x) => x.letra))];
    assert.ok(menor > maior, `título ${menor.toFixed(1)} e texto ${maior.toFixed(1)}`);
  });
  await t.test('a coluna nao toca a legenda', () => {
    const baixo = Math.max(...q.textos.flatMap((x) => x.caixas.map((c) => c.y + c.a)), ...q.imagens.map((i) => i.y + i.a));
    assert.ok(baixo <= topo, `a coluna vai até ${baixo.toFixed(0)}; a legenda começa em ${topo}`);
  });
});

const ITENS = ['dogma', 'altar', 'sino', 'tropa', 'muro', 'lança', 'moeda', 'feira', 'porto', 'livro', 'mestre', 'pena'];
const RAMOS = ['Igreja', 'Exército', 'Comércio', 'Escola']
  .map((r, i) => `${r}: ${ITENS.slice(i * 3, i * 3 + 3).join(', ')}`).join('; ');

test('T12 r2 item 5: os itens do ramo citado no fim da cena estao inteiros no prazo', async (t) => {
  for (const formato of ['16:9', '9:16']) {
    await t.test(formato, async () => {
      // 6 s a 24 quadros: o prazo da T10 (3e) é 0,7 s antes do fim, o quadro 127.
      const falas = falaCom(['igreja', 0], ['exército', 24], ['comércio', 48], ['escola', 142]);
      const tl = roteiroEmTela(`== c1 ensaio_mapa | 6s | centro="Poder" ramos="${RAMOS}"`, formato, falas);
      const [noPrazo, noFim] = [await tela(tl, tl.duracao - 18), await tela(tl, tl.duracao - 1)];

      for (const item of ITENS) {
        const achar = (q: Tela) => q.textos.find((x) => x.texto.toLowerCase().includes(item));
        const [antes, depois] = [achar(noPrazo), achar(noFim)];
        assert.ok(antes && antes.opacidade >= 0.99, `"${item}" não está inteiro no prazo`);
        assert.ok(depois && Math.abs(antes.caixas[0].y - depois.caixas[0].y) <= 4
          && Math.abs(antes.caixas[0].x - depois.caixas[0].x) <= 4, `"${item}" ainda se mexe no prazo`);
      }
    });
  }
});
