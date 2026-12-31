// T43 a T45: os testes de quadro que os modelos prontos repetem.
import { prepararAuditoria, tela, type Tela, type Texto } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizar } from './anuncio_de_teste.ts';
import { assertIguais, conferirDentro, conferirPresentes, conferirSemSobreposicao, mudados } from './anuncio_tela_de_teste.ts';
import { conferirContrasteDosTextos } from './contraste_de_teste.ts';
import type { Modelo, Proporcao } from './modelo_de_teste.ts';

type Params = Record<string, unknown>;
const FORMATOS = {
  '16:9': { largura: 1920, altura: 1080, topo: 0, base: 1080, minimo: 30, pequeno: 24 },
  '9:16': { largura: 1080, altura: 1920, topo: 1920 * 0.12, base: 1920 * 0.82, minimo: 36, pequeno: 28 },
};

export type Demonstracao = {
  tarefa: string;
  textosDaCena: (tipo: string, p: Params) => string[];
  instante: (tipo: string) => number; // parte da cena em que o texto está assentado
  soOsProprios: (tipo: string) => boolean; // a câmera leva outros textos para fora: só os da cena têm margem
  marcador?: { tipo: string; total: number };
};

export const lista = (valor: unknown): string[] => String(valor ?? '').split(';').filter(Boolean);
export const escritos = (p: Params, ...campos: string[]): string[] =>
  campos.map((c) => p[c]).filter((v) => v !== undefined).map(String);

export function conferirDemonstracao(modelo: Modelo, demo: Demonstracao, proporcao: Proporcao): void {
  const { tarefa, marcador } = demo;
  const { largura, altura, topo, base, pequeno } = FORMATOS[proporcao];
  const naTela = (t: Texto) => t.caixas.some((c) => c.x < largura && c.x + c.l > 0 && c.y < altura && c.y + c.a > 0);
  const daCena = (textos: Texto[], esperados: string[]) => {
    const junto = normalizar(esperados.join('|'));
    return textos.filter((x) => junto.includes(normalizar(x.texto)));
  };
  prepararAuditoria();

  test(`${tarefa} comp. 6: o quadro 0 em ${proporcao} ja tem texto legivel`, async () => {
    const tl = modelo.mudo(modelo.lerDemo(proporcao));
    const zero = await tela(tl, 0);
    const primeira = tl.cenas[0];

    let legiveis = zero.textos.filter((t) => t.opacidade >= 0.9 && t.letra >= pequeno && naTela(t));
    if (demo.soOsProprios(primeira.tipo)) legiveis = daCena(legiveis, demo.textosDaCena(primeira.tipo, primeira.params));
    assert.ok(legiveis.length > 0, 'quadro 0 sem texto legivel');
    conferirDentro(legiveis, largura, altura, topo, base);
  });

  test(`${tarefa} comp. 3, 4 e 5: cada cena em ${proporcao} mostra os textos, nas margens e com contraste`, async (t) => {
    const tl = modelo.mudo(modelo.lerDemo(proporcao));
    const marcadores: { x: number; y: number }[] = [];
    for (const cena of tl.cenas) {
      await t.test(`${cena.id} ${cena.tipo}`, async () => {
        const frame = cena.inicio + Math.floor(cena.duracao * demo.instante(cena.tipo));
        const com = await tela(tl, frame);
        const esperados = demo.textosDaCena(cena.tipo, cena.params);
        const proprios = demo.soOsProprios(cena.tipo) ? daCena(com.textos, esperados) : com.textos;

        conferirPresentes(proprios, esperados);
        conferirDentro(proprios, largura, altura, topo, base);
        conferirSemSobreposicao(proprios);
        conferirContrasteDosTextos(com.textos.filter(naTela), await tela(tl, frame, true));
        if (cena.tipo === marcador?.tipo) {
          const fim = com.textos.find((x) => new RegExp(`de\\s*${marcador.total}$|^${marcador.total}$`).test(x.texto.trim()));
          assert.ok(fim, `sem o marcador "n de ${marcador.total}"`);
          marcadores.push(fim.caixas[0]);
        }
      });
    }
    if (!marcador) return;
    await t.test('o marcador fica no mesmo lugar nas etapas', () => {
      assert.equal(marcadores.length, marcador.total);
      for (const m of marcadores) {
        assert.ok(Math.abs(m.x - marcadores[0].x) <= 6 && Math.abs(m.y - marcadores[0].y) <= 6,
          marcadores.map((c) => `${Math.round(c.x)},${Math.round(c.y)}`).join(' | '));
      }
    });
  });
}

/** Cortes: índice da cena seguinte e o nome do corte. */
export function conferirContinuidade(modelo: Modelo, tarefa: string, cortes: [number, string][]): void {
  prepararAuditoria();
  for (const proporcao of ['16:9', '9:16']) {
    test(`${tarefa}: em ${proporcao}, o ultimo quadro de um lado do corte e igual ao primeiro do outro, sem o texto`, async (t) => {
      const tl = modelo.mudo(modelo.lerDemo(proporcao));
      for (const [seguinte, nome] of cortes) {
        await t.test(nome, async () => {
          const { inicio, transicao } = tl.cenas[seguinte];
          const antes = await tela(tl, inicio - 1, true);
          const depois = await tela(tl, inicio, true);

          assert.equal(transicao, 'corte');
          assert.ok(mudados(antes, depois) < 0.003, `${nome}: ${mudados(antes, depois)}`);
        });
      }
    });
  }
}

export const TITULO = 'Cada pedido é conferido antes de seguir.';
export const APOIO = 'A equipe revisa o endereço, o produto e o nome do comprador.';

/** Cenas: tipo, parâmetros, textos que têm de aparecer e a parte da cena em que são medidos. */
export function conferirLimites(modelo: Modelo, tarefa: string, cenas: [string, string, string[], number?][]): void {
  prepararAuditoria();

  test(`${tarefa} comp. 4: os textos de teste estao no limite do contrato`, () => {
    assert.deepEqual([TITULO.length, APOIO.length], [40, 60]);
  });

  for (const proporcao of ['16:9', '9:16'] as const) {
    const { largura, altura, topo, base, minimo, pequeno } = FORMATOS[proporcao];
    test(`${tarefa} comp. 3 a 5: textos no limite cabem em ${proporcao}`, async (t) => {
      for (const [tipo, params, esperados, instante = 0.8] of cenas) {
        await t.test(tipo, async () => {
          const tl = modelo.mudo(modelo.roteiro(`== c1 ${tipo} | 5s | ${params}`, proporcao));
          const frame = Math.floor(tl.duracao * instante);
          const com = await tela(tl, frame);
          const junto = normalizar(esperados.join('|'));
          const proprios = com.textos.filter((x) => junto.includes(normalizar(x.texto)));

          conferirPresentes(proprios, esperados);
          conferirDentro(proprios, largura, altura, topo, base);
          conferirSemSobreposicao(proprios);
          for (const x of proprios) {
            const piso = normalizar(TITULO).includes(normalizar(x.texto)) ? minimo : pequeno;
            assert.ok(x.letra >= piso - 0.5, `"${x.texto}": letra ${x.letra}, piso ${piso}`);
          }
          conferirContrasteDosTextos(proprios, await tela(tl, frame, true));
        });
      }
    });
  }
}

const NOVAS = { destaque: '#0F7B45', destaque_secundario: '#B4237A' };

/** Fração dos pontos do quadro perto de uma das cores dadas. */
export function comCor({ rgb }: Tela, cores: number[][]): number {
  let n = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    if (cores.some((cor) => cor.every((v, c) => Math.abs(rgb[i + c] - v) <= 12))) n++;
  }
  return n / (rgb.length / 3);
}

/** `corEmCadaCena`: toda cena tem de usar uma das 2 cores; senão, basta o conjunto delas. */
export function conferirTrocaDeCores(
  modelo: Modelo, tarefa: string, antigas: number[][], cenas: string[], corEmCadaCena = false,
): void {
  prepararAuditoria();

  test(`${tarefa} comp. 8: as cores novas substituem as antigas`, async (t) => {
    let usadas = 0;
    for (const cena of cenas) {
      await t.test(cena.split(' titulo')[0], async () => {
        const tl = modelo.mudo(modelo.roteiro(`== c1 ${cena}`));
        const frame = Math.floor(tl.duracao * 0.9);
        const antes = comCor(await tela(tl, frame), antigas);
        const depois = comCor(await tela({ ...tl, tema: { ...tl.tema, ...NOVAS } }, frame), antigas);

        usadas = Math.max(usadas, antes);
        if (corEmCadaCena) assert.ok(antes > 0.001, `sem as cores do tema: ${antes}`);
        assert.ok(depois < 0.0002, `sobrou cor antiga: ${depois}`);
      });
    }
    assert.ok(usadas > 0.001, `nenhuma cena usa as cores do tema: ${usadas}`);
  });
}

export function conferirMovimento(modelo: Modelo, tarefa: string, cenaParada: string): void {
  prepararAuditoria();

  test(`${tarefa} comp. 6: fora da cena final, nenhum trecho de 2 s fica parado`, async (t) => {
    const tl = modelo.mudo(modelo.lerDemo());
    for (const cena of tl.cenas.filter((c) => c.tipo !== cenaParada)) {
      await t.test(`${cena.id} ${cena.tipo}`, async () => {
        const amostras: Tela[] = [];
        for (let f = 0; f < cena.duracao; f += tl.formato.fps) amostras.push(await tela(tl, cena.inicio + f));
        // Três amostras iguais, uma por segundo, são 2 s parados.
        const parados = amostras.slice(2).flatMap((c, i) =>
          mudados(amostras[i], c) < 0.0001 && mudados(amostras[i + 1], c) < 0.0001 && mudados(amostras[i], amostras[i + 1]) < 0.0001
            ? [`de ${i} s a ${i + 2} s`] : []);
        assert.deepEqual(parados, []);
      });
    }
  });

  test(`${tarefa}: a cena final termina parada por 3 s ou mais`, async () => {
    const tl = modelo.mudo(modelo.lerDemo());
    const fim = await tela(tl, tl.duracao - 1);

    for (const segundos of [3, 1.5]) {
      const antes = await tela(tl, tl.duracao - 1 - Math.round(segundos * tl.formato.fps));
      await assertIguais(antes, fim, `${segundos} s antes do fim`);
    }
  });
}

const CORES_DIFICEIS: [string, string][] = [
  ['vermelho puro', '#FF0000'], ['vermelho', '#E53935'], ['cinza', '#808080'], ['azul-marinho', '#142D5C'], ['amarelo', '#FFD600'],
];

/** As 2 cores do tema viram a mesma cor difícil: toda faixa e todo botão passam por ela. */
export function conferirLetraSobreCorDoCliente(modelo: Modelo, tarefa: string, cenas: string[]): void {
  const { largura, altura } = FORMATOS[modelo.proporcaoDaDemo];
  const naTela = (t: Texto) => t.caixas.some((c) => c.x + c.l / 2 > 0 && c.x + c.l / 2 < largura && c.y + c.a / 2 > 0 && c.y + c.a / 2 < altura);
  prepararAuditoria();

  for (const [nome, cor] of CORES_DIFICEIS) {
    test(`${tarefa}: com ${nome} ${cor}, toda letra tem 4,5:1 ou mais`, async (t) => {
      for (const cena of cenas) {
        await t.test(cena.split(' titulo')[0], async () => {
          const base = modelo.mudo(modelo.roteiro(`== c1 ${cena}`));
          const tl = { ...base, tema: { ...base.tema, destaque: cor, destaque_secundario: cor } };
          const frame = Math.floor(tl.duracao * 0.8);
          const textos = (await tela(tl, frame)).textos.filter(naTela);

          assert.ok(textos.length > 0, 'sem texto na tela');
          conferirContrasteDosTextos(textos, await tela(tl, frame, true));
        });
      }
    });
  }
}
