// T33 comp. 1 a 6 e "Nunca": quadros do Remotion de verdade, com e sem o efeito.
import { ALTURA, LARGURA, diferenca, linha, png, prepararFilme, rgb, trecho } from './filme_de_teste.ts';
import { assertDiferentes, assertIguais, type Png } from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

prepararFilme();

const OBRA = ['== c1 ensaio_imagem | 20s | imagem="quadrantes.png" modo="cheia" movimento="nenhum"'];
const COM = linha(OBRA);
const SEM = linha(OBRA, ['filme_antigo: 0']);

function doPerfil(filme: number | undefined, cabecalho = '') {
  const perfil = { ...carregarPerfil('ensaio_escuro') } as ReturnType<typeof carregarPerfil> & { filme_antigo?: number };
  if (filme === undefined) delete perfil.filme_antigo;
  else perfil.filme_antigo = filme;
  const texto = `titulo: Filme\nperfil: ensaio_escuro\nformato: 16:9\nfps: 24\nmusica: nenhuma\n${cabecalho}\n${OBRA[0]}\n`;
  const tl = montarTimelineProjeto(interpretarRoteiro(texto), perfil, { modo: 'sem_voz' }, (s) => s);
  return { ...tl, sons: [], falas: [] };
}

test('T33 comp. 1 e 2: forca 0 e igual ao perfil sem o campo, e o cabecalho vale mais que o perfil', async () => {
  for (const frame of [3, 240, 241]) {
    const base = await png(doPerfil(undefined), frame);

    await assertIguais(await png(doPerfil(0), frame), base, `perfil 0, quadro ${frame}`);
    await assertIguais(await png(doPerfil(1, 'filme_antigo: 0'), frame), base, `cabeçalho 0, quadro ${frame}`);
    assertDiferentes(await png(doPerfil(1), frame), base, `perfil 1, quadro ${frame}`);
    assertDiferentes(await png(doPerfil(undefined, 'filme_antigo: 1'), frame), base, `cabeçalho 1, quadro ${frame}`);
  }
});

test('T33 comp. 6: o mesmo quadro sai sempre igual', async () => {
  const primeiro = await png(COM, 240);
  await png(COM, 7);

  await assertIguais(await png(COM, 240), primeiro, 'quadro 240 pedido duas vezes');
});

test('T33 comp. 6: dois segmentos emendam sem salto', async () => {
  const [inteiro, emPartes] = [new Map<number, Png>(), new Map<number, Png>()];
  // Cada quadro guarda como renderizar de novo o segmento de que saiu.
  const juntar = async (destino: Map<number, Png>, intervalo: [number, number]) => trecho(COM, intervalo, (b, f) =>
    destino.set(f, Object.assign(b, { refazer: async () => {
      const outro = new Map<number, Png>();
      await juntar(outro, intervalo);
      return outro.get(f)!;
    } })));
  await juntar(inteiro, [234, 249]);
  await juntar(emPartes, [234, 241]);
  await juntar(emPartes, [242, 249]);

  assert.equal(emPartes.size, 16);
  for (const [frame, b] of inteiro) await assertIguais(emPartes.get(frame)!, b, `quadro ${frame}`);
});

test('T33 comp. 5: a forca 0,5 mexe menos que a forca 1', async () => {
  const meio = linha(OBRA, ['filme_antigo: 0.5']);
  let [fraca, forte] = [0, 0];
  for (const frame of [100, 137, 171, 203, 240, 299]) {
    const base = await rgb(SEM, frame);
    fraca += diferenca(await rgb(meio, frame), base);
    forte += diferenca(await rgb(COM, frame), base);
  }

  assert.ok(fraca > 0 && fraca < forte, `0,5: ${fraca.toFixed(2)}; 1: ${forte.toFixed(2)}`);
});

const CINZA = ['== c1 ensaio_imagem | 20s | imagem="medio.png" modo="cheia" movimento="nenhum"'];

/** Quanto o vermelho cresce mais que o azul com o efeito, na média de alguns quadros: a luz oscila em cada um. */
async function calor(quadros: number[]): Promise<number> {
  const [com, sem] = [linha(CINZA), linha(CINZA, ['filme_antigo: 0'])];
  let soma = 0;
  for (const frame of quadros) {
    const [a, b] = [await rgb(com, frame), await rgb(sem, frame)];
    for (let i = 0; i < a.length; i += 3) soma += ((a[i] - b[i]) - (a[i + 2] - b[i + 2])) / (a.length / 3);
  }
  return soma / quadros.length;
}

test('T33 comp. 3: o comeco e o fim do video tem luz quente, o meio nao', async () => {
  const ultimo = COM.duracao - 1;
  const comeco = await calor([2, 4, 6, 8]);
  const meio = await calor([236, 238, 240, 242]);
  const fim = await calor([ultimo - 1, ultimo - 3, ultimo - 5, ultimo - 7]);

  assert.ok(comeco > meio + 5, `começo ${comeco.toFixed(1)}, meio ${meio.toFixed(1)}`);
  assert.ok(fim > meio + 5, `fim ${fim.toFixed(1)}, meio ${meio.toFixed(1)}`);
});

const DUAS = (extra: string, transicao = '') => [
  '== c1 ensaio_imagem | 6s | imagem="vermelho.png" modo="cheia" movimento="nenhum"',
  `== c2 ensaio_imagem | ${transicao} 6s | imagem="quadrantes.png" modo="cheia" movimento="nenhum" ${extra}`,
];

test('T33 comp. 4 e 6: a troca escorrega, tem marca e luz na borda, e nao muda os outros quadros', async (t) => {
  // A troca sem transição escolhida entra por corte: a comparação é com um corte sem a troca.
  const [troca, lisa] = [linha(DUAS('filme=troca')), linha(DUAS('', 'corte'))];
  const inicio = troca.cenas[1].inicio;
  const difere = async (de: number) => diferenca(await rgb(troca, inicio + de), await rgb(lisa, inicio + de));

  await t.test('escorrega no começo da cena', async () => {
    for (const de of [0, 1]) assert.ok(await difere(de) > 200, `quadro +${de}`);
  });
  await t.test('marca de rolo cerca de 1 s antes', async () => {
    const medidas: number[] = [];
    for (let de = -28; de <= -20; de += 2) medidas.push(await difere(de));
    assert.ok(Math.max(...medidas) > 1, `diferenças: ${medidas}`);
  });
  await t.test('luz na borda depois do escorregão', async () => {
    assert.ok(await difere(6) > 1);
  });
  await t.test('os outros quadros não mudam', async () => {
    for (const de of [-60, -40, -10, 12, 40]) {
      await assertIguais(await png(troca, inicio + de), await png(lisa, inicio + de), `quadro ${de}`);
    }
  });
  await t.test('com força 0 a troca não faz nada', async () => {
    const [a, b] = ['filme=troca', ''].map((e) => linha(DUAS(e), ['filme_antigo: 0']));
    for (const de of [-24, 1, 12]) await assertIguais(await png(a, inicio + de), await png(b, inicio + de), `quadro ${de}`);
  });
});

/** Parte do quadro com verde ou azul forte: só a cena c2, de quatro cores, tem. */
async function cenaNova(transicao: string): Promise<number> {
  const tl = linha(DUAS('filme=troca', transicao));
  const q = await rgb(tl, tl.cenas[1].inicio);
  let n = 0;
  for (let i = 0; i < q.length; i += 3) n += Number(q[i + 1] > q[i] + 30 || q[i + 2] > q[i] + 30);
  return n / (q.length / 3);
}

test('T33 revisao 2: a troca sem transicao entra por corte, e a transicao escolhida vale', async () => {
  const [semEscolha, dissolve] = [await cenaNova(''), await cenaNova('dissolve')];

  assert.ok(semEscolha > 0.3, `sem transição, a cena nova ocupa ${semEscolha.toFixed(2)}`);
  assert.ok(dissolve < 0.05, `com dissolve, a cena nova ocupa ${dissolve.toFixed(2)}`);
});

test('T33 revisao 3: o borrao da troca nao muda a cor media da imagem', async () => {
  const tl = linha(['== c1 ensaio_imagem | 6s | imagem="medio.png" modo="cheia" movimento="nenhum"',
    '== c2 ensaio_imagem | 6s | imagem="vermelho.png" modo="cheia" movimento="nenhum" filme=troca']);
  // A faixa do meio não recebe a luz da borda.
  const media = async (de: number) => {
    const q = await rgb(tl, tl.cenas[1].inicio + de);
    const soma = [0, 0, 0];
    let n = 0;
    for (let y = 0; y < ALTURA; y++) {
      for (let x = Math.round(LARGURA * 0.4); x < LARGURA * 0.6; x++, n++) {
        for (const c of [0, 1, 2]) soma[c] += q[(y * LARGURA + x) * 3 + c];
      }
    }
    return soma.map((s) => s / n);
  };
  const parada = await media(20);
  for (const de of [0, 1]) {
    const agora = await media(de);
    // A barra escura entre os dois fotogramas tem cerca de 3% da altura.
    assert.ok(agora.every((v, c) => Math.abs(v - parada[c]) <= 16), `quadro +${de}: ${agora}; parada: ${parada}`);
  }
});

/** O menor retângulo, em pontos da composição, com tudo o que difere entre os dois quadros. */
function caixaDaDiferenca(a: Buffer, b: Buffer, largura: number, canais = [0, 1, 2]) {
  let [x0, x1, y0, y1] = [Infinity, -1, Infinity, -1];
  for (let i = 0; i < a.length / 3; i++) {
    if (canais.every((c) => Math.abs(a[i * 3 + c] - b[i * 3 + c]) <= 24)) continue;
    const [x, y] = [(i % largura) * 4, Math.floor(i / largura) * 4];
    [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
  }
  return { x0, x1, y0, y1 };
}
type Retangulo = ReturnType<typeof caixaDaDiferenca>;
const seTocam = (a: Retangulo, b: Retangulo) => a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1;

// A caixa do nome do canal, como a montagem final a desenha: "ALETHEIA FILOSOFIA", 18 letras.
const NOME_DO_CANAL: [string, number, Retangulo][] = [
  ['16:9', LARGURA, { x0: 66, x1: 500, y0: 27, y1: 57 }],
  ['9:16', ALTURA, { x0: 60, x1: 580, y0: 62, y1: 98 }],
];

test('T33 revisao 1: a marca de rolo nao toca o credito nem o nome do canal', async (t) => {
  for (const [formato, largura, canal] of NOME_DO_CANAL) {
    await t.test(formato, async () => {
      const cenas = (extra: string, credito: string) => linha([
        `== c1 ensaio_imagem | 6s | imagem="vermelho.png" modo="cheia" movimento="nenhum" ${credito}`,
        `== c2 ensaio_imagem | corte 6s | imagem="vermelho.png" modo="cheia" movimento="nenhum" ${extra}`,
      ], [`formato: ${formato}`]);
      const credito = 'credito="Gravura de um autor desconhecido, 1641, acervo aberto"';
      const [troca, lisa, semCredito] = [cenas('filme=troca', credito), cenas('', credito), cenas('', '')];
      const inicio = troca.cenas[1].inicio;
      const caixaDoCredito = caixaDaDiferenca(await rgb(lisa, inicio - 24), await rgb(semCredito, inicio - 24), largura, [1]);
      // Só o verde: sobre o vermelho, ele muda nas letras, e não no escurecimento atrás delas.
      assert.ok(caixaDoCredito.x1 >= 0, 'o crédito não apareceu');
      let marcas = 0;
      for (let de = -28; de <= -20; de++) {
        const marca = caixaDaDiferenca(await rgb(troca, inicio + de), await rgb(lisa, inicio + de), largura);
        if (marca.x1 < 0) continue;
        marcas++;
        const onde = `quadro ${de}: marca ${JSON.stringify(marca)}`;
        assert.ok(!seTocam(marca, caixaDoCredito), `${onde}; crédito ${JSON.stringify(caixaDoCredito)}`);
        assert.ok(!seTocam(marca, canal), `${onde}; canal ${JSON.stringify(canal)}`);
      }
      assert.ok(marcas > 0, 'sem marca de rolo');
    });
  }
});

/** Os pontos que a camada de cima pinta, sem a borda de 1 ponto, que mistura com o fundo. */
function miolo(comCamada: Buffer, semCamada: Buffer): number[] {
  const muda = (i: number) => [0, 1, 2].reduce((s, c) => s + Math.abs(comCamada[i * 3 + c] - semCamada[i * 3 + c]), 0) > 90;
  return Array.from({ length: LARGURA * (ALTURA - 2) }, (_, i) => i + LARGURA)
    .filter((i) => [i, i - 1, i + 1, i - LARGURA, i + LARGURA].every(muda));
}

const maiorMudanca = (a: Buffer, b: Buffer, pontos: number[]) =>
  Math.max(...pontos.flatMap((i) => [0, 1, 2].map((c) => Math.abs(a[i * 3 + c] - b[i * 3 + c]))));

test('T33 decisao e Nunca: a legenda fica firme, sem defeito por cima', async () => {
  const roteiro = ['== c1 colagem_jornal | 12s | manchete="Ideia"'];
  const [com, sem] = ['1', '0'].map((f) => {
    const tl = linha(roteiro, [`filme_antigo: ${f}`, 'legendas: true'], 'colagem_editorial');
    return { ...tl, falas: [{ id: 'f', arquivo: 'voz.wav', quem: 'narrador', texto: 'Uma frase bem comprida', inicio: 0,
      duracao: 280, palavras: [[0, 60], [61, 120], [121, 200], [201, 280]] as [number, number][] }] };
  });
  assert.equal(com.legenda.modo, 'tira_papel');
  const base = await rgb(sem, 5, true);
  const pontos = miolo(base, await rgb(sem, 5, false));
  // Os quadros da mesma palavra em destaque: no começo, com mais defeitos e luz quente, e depois dele.
  const primeiro = await rgb(com, 5, true);
  assert.ok(pontos.length > 100, 'sem legenda');
  assert.ok(diferenca(primeiro, base) > 0, 'o efeito não saiu');
  for (const frame of [12, 20, 40]) {
    const outro = await rgb(com, frame, true);

    assert.ok(diferenca(outro, primeiro) > 0, `o fundo não mudou no quadro ${frame}`);
    assert.ok(maiorMudanca(outro, primeiro, pontos) <= 16, `quadro ${frame}: ${maiorMudanca(outro, primeiro, pontos)}`);
  }
});
