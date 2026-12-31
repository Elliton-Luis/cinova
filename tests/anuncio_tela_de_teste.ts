// T42: os quadros do anúncio de um formato, com o auditor: tela, margens, sobreposição, contraste e fim.
import { prepararAuditoria, tela, type Caixa, type Tela, type Texto } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { ANUNCIOS, lerAnuncio, linhaDoAnuncio, normalizar, textosEsperados } from './anuncio_de_teste.ts';
import { conferirContrasteDosTextos } from './contraste_de_teste.ts';
import { repetirSeDiferem } from './repetir_quadro_de_teste.ts';

const FOLGA_PX = 2;

/** Fração dos canais que diferem; o Remotion varia pouco entre renders iguais. */
export const mudados = (a: Tela, b: Tela): number => a.rgb.reduce((n, v, i) => n + (Math.abs(v - b.rgb[i]) > 8 ? 1 : 0), 0) / a.rgb.length;
export async function assertIguais(a: Tela, b: Tela, nome: string): Promise<void> {
  // O Chrome às vezes cobre a borda de 1 px de outro jeito na escala 0,25: só falha a diferença que se repete.
  const [x, y] = await repetirSeDiferem(a, b, (p, q) => mudados(p, q) >= 0.0005);
  assert.ok(mudados(x, y) < 0.0005, `${nome}: deviam ser iguais (${mudados(x, y)})`);
}
export const assertDiferentes = (a: Tela, b: Tela, nome: string): void =>
  assert.ok(mudados(a, b) > 0.002, `${nome}: deviam diferir (${mudados(a, b)})`);

export function anuncioMudo(texto: string): TimelineProjeto {
  return { ...linhaDoAnuncio(texto), sons: [] };
}

/** A caixa das letras: sem a sobra de cima e de baixo que a fonte reserva. */
const miolo = (c: Caixa, letra: number): Caixa =>
  ({ x: c.x + FOLGA_PX, y: c.y + letra * 0.2, l: c.l - 2 * FOLGA_PX, a: c.a - letra * 0.4 });

export function conferirDentro(textos: Texto[], largura: number, altura: number, topo = 0, base = altura): void {
  for (const t of textos) {
    for (const c of t.caixas.map((x) => miolo(x, t.letra))) {
      assert.ok(c.x >= 0 && c.x + c.l <= largura, `"${t.texto}" sai pelo lado: ${Math.round(c.x)}..${Math.round(c.x + c.l)}`);
      assert.ok(c.y >= topo && c.y + c.a <= base, `"${t.texto}" fora de ${topo}..${base}: ${Math.round(c.y)}..${Math.round(c.y + c.a)}`);
    }
  }
}

const cruzam = (a: Caixa, b: Caixa): boolean =>
  a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.a && b.y < a.y + a.a;

export function conferirSemSobreposicao(textos: Texto[]): void {
  const caixas = textos.flatMap((t, dono) => t.caixas.map((c) => ({ dono, texto: t.texto, letra: t.letra, c: miolo(c, t.letra) })));
  // Camada de impressão: o mesmo texto quase no mesmo lugar conta como um só.
  const mesmaPalavra = (a: (typeof caixas)[number], b: (typeof caixas)[number]) =>
    a.texto === b.texto && Math.abs(a.c.x - b.c.x) <= a.letra * 0.15 && Math.abs(a.c.y - b.c.y) <= a.letra * 0.15;
  const batidas = caixas.flatMap((a, i) => caixas.slice(i + 1)
    .filter((b) => a.dono !== b.dono && !mesmaPalavra(a, b) && cruzam(a.c, b.c))
    .map((b) => `"${a.texto}" sobre "${b.texto}"`));
  assert.deepEqual(batidas, []);
}

export function conferirPresentes(textos: Texto[], esperados: string[]): void {
  const junto = normalizar(textos.map((t) => t.texto).join(''));
  assert.deepEqual(esperados.filter((e) => !junto.includes(normalizar(e))), [], `na tela: ${junto}`);
}

// As publicações do celular sobem e saem da tela dele: no feed, só o título e a parada são medidos.
function medidos(tipo: string, params: Record<string, unknown>, quadro: Tela): Texto[] {
  if (tipo !== 'venda_feed') return quadro.textos;
  const proprios = normalizar(textosEsperados(tipo, params).join('|'));
  return quadro.textos.filter((t) => proprios.includes(normalizar(t.texto)));
}

export function conferirFormato(formato: '9x16' | '16x9'): void {
  const emPe = formato === '9x16';
  const [largura, altura] = emPe ? [1080, 1920] : [1920, 1080];
  const [topo, base] = emPe ? [altura * 0.12, altura * 0.82] : [0, altura];
  const larguraUtil = emPe ? 940 : 1700;
  const pequeno = emPe ? 28 : 24;
  prepararAuditoria();

  for (const nome of ANUNCIOS) {
    test(`T42 comp. 8: o quadro 0 de ${nome}_${formato} ja tem texto legivel`, async () => {
      const zero = await tela(anuncioMudo(lerAnuncio(nome, formato)), 0);

      const legiveis = zero.textos.filter((t) => t.opacidade >= 0.9 && t.letra >= pequeno);
      assert.ok(legiveis.length > 0, 'quadro 0 sem texto legivel');
      conferirDentro(legiveis, largura, altura, topo, base);
    });

    test(`T42 comp. 2, 6 e 7: cada cena de ${nome}_${formato} mostra os textos, dentro da tela e com contraste`, async (t) => {
      const tl = anuncioMudo(lerAnuncio(nome, formato));
      for (const cena of tl.cenas) {
        await t.test(`${cena.id} ${cena.tipo}`, async () => {
          const frame = cena.inicio + Math.floor(cena.duracao * 0.85);
          const com = await tela(tl, frame);
          const textos = medidos(cena.tipo, cena.params, com);

          conferirPresentes(textos, textosEsperados(cena.tipo, cena.params));
          conferirDentro(textos, largura, altura, topo, base);
          conferirSemSobreposicao(textos);
          if (cena.tipo === 'venda_gancho') {
            const caixas = textos.flatMap((x) => x.caixas);
            const ocupado = Math.max(...caixas.map((c) => c.x + c.l)) - Math.min(...caixas.map((c) => c.x));
            assert.ok(ocupado >= larguraUtil * 0.6, `as letras ocupam ${Math.round(ocupado)} de ${larguraUtil}`);
          }
          conferirContrasteDosTextos(textos, await tela(tl, frame, true));
        });
      }
    });

    test(`T42 comp. 9: ${nome}_${formato} termina com marca, chamada e aviso por 2 s ou mais`, async () => {
      const tl = anuncioMudo(lerAnuncio(nome, formato));
      const { params } = tl.cenas.at(-1)!;
      const finais = [params.marca, params.chamada, params.aviso].map(String);

      for (const frame of [tl.duracao - 1 - 2 * tl.formato.fps, tl.duracao - 1]) {
        const quadro = await tela(tl, frame);
        conferirPresentes(quadro.textos, finais);
        const aviso = quadro.textos.filter((x) => normalizar(String(params.aviso)).includes(normalizar(x.texto)));
        assert.ok(aviso.every((x) => x.letra >= pequeno - 0.5 && x.opacidade >= 0.9), `aviso ilegivel no quadro ${frame}`);
      }
    });
  }
}
