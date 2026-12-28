// T31 comp. 10c, 13 e 16 a 20: som e selo em cena segurada, apoio, mapa, citação, duas orações e plano.
import { FPS, PASTA_DADOS_TESTE, PRINT, hashes, montar, roteiroDe, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { cli, linhaDaCena } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { TimelineProjeto } from '../engine/contratos.ts';
import {
  entradasDaImagemTexto, entradasDoEncerramento, entradasDoMapa, temposDaComparacao, temposDaFrase, temposDoDueto,
} from '../perfis/ensaio_escuro/cenas/tempos_das_cenas.ts';

const fala = (texto: string, quadros: number[]) => texto.split(' ').map((t, i) => ({ texto: t, inicio: quadros[i], fim: quadros[i] + 4 }));
const cena = (segundos: number) => ({ duracao: segundos * FPS, fps: FPS });

// A cena nova fica vazia até 1,25 s: a anterior é segurada até a palavra "Bravo".
const ANTES: CenaDeSelo = { segundos: 4, params: 'texto="Alfa"', falas: [['Alfa', 0.5]] };
const SEGURADA: CenaDeSelo = {
  segundos: 6, params: 'texto="Bravo" quando_texto="Bravo"', falas: [['um', 0.1], ['dois', 0.6], ['Bravo', 1.25]],
};
const NOVA = 4 * FPS;
const somDe = (tl: TimelineProjeto, nome: string): number[] => tl.sons.filter((s) => s.arquivo === nome).map((s) => s.inicio);
const comAImagem = (quadros: number[]) => quadros.length === 1 && quadros[0] >= NOVA + 24 && quadros[0] <= NOVA + 36;

test('T31 comp. 16: o som ~ no comeco da cena segurada toca quando a imagem dela entra', () => {
  const quadros = somDe(montar([ANTES, { ...SEGURADA, sons: ['impacto 0'] }]), 'impacto');

  assert.ok(comAImagem(quadros), `impacto em ${quadros}; a cena começa em ${NOVA} e o texto em ${NOVA + 30}`);
});

test('T31 comp. 16: o sino do encerramento segurado toca quando a imagem dele entra', () => {
  const fim: CenaDeSelo = {
    tipo: 'ensaio_encerramento', segundos: 6, params: 'titulo="Bravo" quando_titulo="Bravo"', falas: [['Bravo', 1.25]],
  };

  const quadros = somDe(montar([ANTES, fim]), 'sino');

  assert.ok(comAImagem(quadros), `sino em ${quadros}; a cena começa em ${NOVA}`);
});

test('T31 comp. 16: o selo da cena segurada nao toca antes da imagem nova', () => {
  const quadros = somDe(montar([ANTES, { ...SEGURADA, selos: [`imagem="${PRINT}"`] }]), 'papel_pousando');

  assert.ok(comAImagem(quadros), `selo em ${quadros}`);
});

const COM_ATE_CEDO = { ...SEGURADA, selos: [`imagem="${PRINT}" quando="um" ate="dois"`] };

test('T31 comp. 16: o selo cujo ate cai antes da imagem nova nao toca', () => {
  assert.deepEqual(somDe(montar([ANTES, COM_ATE_CEDO]), 'papel_pousando'), []);
});

function gravar(nome: string, cenas: CenaDeSelo[]): string {
  const arquivo = path.join(PASTA_DADOS_TESTE, nome, 'roteiro.txt');
  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, roteiroDe(cenas), 'utf-8');
  // A CLI procura a imagem do selo ao lado do roteiro.
  mkdirSync(path.join(path.dirname(arquivo), path.dirname(PRINT)), { recursive: true });
  copyFileSync(path.join(PASTA_DADOS_TESTE, PRINT), path.join(path.dirname(arquivo), PRINT));
  return arquivo;
}
const plano = (nome: string, cenas: CenaDeSelo[]) =>
  cli(['plano', gravar(nome, cenas)], { dubles: ['plano_sem_render_duble.ts'] });
// Sem áudio o tempo é estimado pela ordem das palavras: "Bravo" é a 3.ª de 10, perto de 1,2 s.
const DEZ: [string, number][] = 'um dois Bravo quatro cinco seis sete oito nove dez'.split(' ').map((p, i) => [p, i * 0.5]);

test('T31 comp. 16: o plano avisa o selo que nao aparece', async () => {
  const saida = await plano('selo_sumido', [ANTES, { ...COM_ATE_CEDO, id: 'zeta_um', falas: DEZ }]);

  assert.ok(saida.split(/\r?\n/).some((l) => /aviso/i.test(l) && /selo/i.test(l) && l.includes('zeta_um')), saida);
});

test('T31 comp. 16: o hash do segmento da cena segurada muda quando a cena anterior muda', () => {
  const doQuadroSegurado = (texto: string): string => {
    const tl = montar([{ ...ANTES, params: `texto="${texto}"` }, SEGURADA]);
    const i = tl.cenas.findIndex((c) => NOVA + 12 >= c.inicio && NOVA + 12 < c.inicio + c.duracao);
    return hashes(tl)[i];
  };

  assert.notEqual(doQuadroSegurado('Beta'), doQuadroSegurado('Alfa'));
});

const IMAGEM = { imagem: 'originais/a.png', titulo: 'Titulo', quando_titulo: 'titulo' };

test('T31 comp. 17: o apoio nunca entra antes do titulo', async (t) => {
  const casos: [string, string, number[], number][] = [
    ['apoio dito antes', 'apoio titulo', [24, 120], 204],
    ['nao cabe: os dois juntos', 'um titulo', [6, 230], 168],
  ];
  for (const [nome, texto, quadros, maximo] of casos) {
    await t.test(nome, () => {
      const apoio = nome === 'apoio dito antes' ? { texto: 'apoio', quando_texto: 'apoio' }
        : { texto: 'um dois tres quatro cinco seis sete oito nove dez', quando_texto: 'titulo' };
      // Na lista, o título é o 3.º quadro e o apoio o 4.º.
      const [, , titulo, entrada] = entradasDaImagemTexto({ ...IMAGEM, ...apoio }, fala(texto, quadros), cena(10));

      assert.ok(entrada >= titulo, `apoio em ${entrada}, título em ${titulo}`);
      assert.ok(entrada <= maximo, `apoio em ${entrada}: o limite é ${maximo}`);
      if (nome !== 'apoio dito antes') assert.equal(entrada, titulo);
    });
  }
});

const APOIO = 'um dois tres quatro cinco seis sete oito nove dez onze doze';

test('T31 comp. 17: no dueto o texto final nunca entra antes do titulo final', () => {
  const params = {
    esq_imagem: 'a.png', dir_imagem: 'b.png', esq_texto: 'x', dir_texto: 'y', final_titulo: 'Titulo',
    final_texto: APOIO, quando_final_titulo: 'titulo', quando_final_texto: 'apoio',
  };

  const r = temposDoDueto(params, fala('apoio titulo', [24, 230]), cena(10));

  assert.ok(r.emTexto >= r.emTitulo, `texto em ${r.emTexto}, título em ${r.emTitulo}`);
});

test('T31 comp. 17: na comparacao o texto da direita nunca entra antes do titulo dela', () => {
  const params = {
    esq_titulo: 'A', dir_titulo: 'Titulo', dir_texto: APOIO, quando_dir_titulo: 'titulo', quando_dir_texto: 'apoio',
  };

  // Na lista: os dois da esquerda, o título e o texto da direita.
  const [, , titulo, texto] = temposDaComparacao(params, fala('apoio titulo', [24, 180]), cena(8)).entradas;

  assert.ok(texto >= titulo, `texto em ${texto}, título em ${titulo}`);
});

test('T31 comp. 20: com risco nao ha pausa entre as oracoes, e o risco acompanha a fala', () => {
  const r = temposDaFrase({ texto: ORACOES, risco: 'cinco' }, fala(ORACOES, [6, 150, 158, 166, 174]), cena(10));

  assert.deepEqual(r.frase.map((p) => p.inicio), [6, 12, 18, 24, 30]);
  assert.equal(r.risco!.em, 174);
});

// Numa cena de 8 s, o título pedido para "fim" não deixa os dois serem lidos; pedido para "dois", deixa.
const tituloEApoio = (nome: string, quando: string) => gravar(nome, [{
  id: 'zeta_um', tipo: 'ensaio_imagem_texto', segundos: 8,
  params: `imagem="${PRINT}" titulo="Titulo" texto="${APOIO}" quando_titulo="${quando}" quando_texto="um"`,
  falas: 'um dois tres quatro cinco seis sete oito nove fim'.split(' ').map((p, i): [string, number] => [p, i * 0.7]),
}]);
const avisoDoTitulo = (saida: string): boolean =>
  saida.split(/\r?\n/).some((l) => /aviso/i.test(l) && l.includes('zeta_um') && /t[íi]tulo/i.test(l));

test('T31 comp. 17: quando a leitura dos dois nao cabe, o titulo e adiantado para junto do apoio', () => {
  const params = { ...IMAGEM, quando_titulo: 'fim', texto: APOIO, quando_texto: 'um' };

  const [, , titulo, apoio] = entradasDaImagemTexto(params, fala('um fim', [6, 180]), cena(8));

  assert.ok(titulo <= 105 && apoio >= titulo, `título em ${titulo}, apoio em ${apoio}`);
});

test('T31 comp. 17: validar e plano avisam o titulo adiantado, e so quando nao cabe', async (t) => {
  const comandos: [string, (arquivo: string) => string[]][] = [
    ['validar', (arquivo) => ['roteiro', 'validar', arquivo, '--perfil=ensaio_escuro']],
    ['plano', (arquivo) => ['plano', arquivo]],
  ];
  for (const [nome, args] of comandos) {
    await t.test(nome, async () => {
      const rodar = (quando: string) =>
        cli(args(tituloEApoio(`${nome}_${quando}`, quando)), { dubles: ['plano_sem_render_duble.ts'] });

      const [naoCabe, cabe] = [await rodar('fim'), await rodar('dois')];

      assert.ok(avisoDoTitulo(naoCabe), naoCabe);
      assert.ok(!avisoDoTitulo(cabe), cabe);
    });
  }
});

test('T31 comp. 18: o ramo com mais itens entra mais cedo, para o ultimo item ficar 1,5 s na tela', () => {
  const ultimoRamo = (itens: string) => Math.max(...entradasDoMapa(
    { centro: 'Saber', ramos: `Um: dois; Tres: ${itens}` }, fala('Saber Um Tres', [6, 30, 232]), cena(10),
  ));

  const [um, tres] = [ultimoRamo('quatro'), ultimoRamo('quatro, cinco, seis')];

  assert.ok(um <= 204, `um item: ${um}`);
  assert.ok(tres < um, `três itens: ${tres}; um item: ${um}`);
});

const CITACAO = { texto: 'Quero viver perguntando', citacao: 'true' };

test('T31 comp. 19: quando_texto nao mexe na citacao que segue a fala', () => {
  const ditas = fala('Quero viver perguntando sempre', [200, 210, 220, 12]);

  const r = temposDaFrase({ ...CITACAO, quando_texto: 'sempre' }, ditas, cena(10));

  assert.deepEqual(r.frase.slice(1).map((p) => p.inicio), [210, 220]);
});

test('T31 comp. 19: o validar avisa o quando_texto ignorado na citacao e diz por que', async () => {
  const arquivo = gravar('citacao', [{
    id: 'zeta_um', params: `texto="${CITACAO.texto}" citacao=true quando_texto="agora"`,
    falas: [['agora', 0], ['Quero', 1], ['viver', 2], ['perguntando', 3]],
  }]);

  const saida = await cli(['roteiro', 'validar', arquivo, '--perfil=ensaio_escuro']);

  const linhas = saida.split(/\r?\n/).filter((l) => l.includes('zeta_um') && l.includes('quando_texto'));
  assert.ok(linhas.some((l) => /cita[çc]/i.test(l)), saida);
});

const ORACOES = 'um dois tres. quatro cinco';
const inicios = (segundos: number, quadros: number[]) =>
  temposDaFrase({ texto: ORACOES }, fala(ORACOES, quadros), cena(segundos)).frase.map((p) => p.inicio);

test('T31 comp. 20: no ritmo igual a segunda oracao entra 2 a 3 s depois da primeira', () => {
  const q = inicios(10, [6, 150, 158, 166, 174]);

  assert.deepEqual([q[1] - q[0], q[2] - q[1], q[4] - q[3]], [6, 6, 6], `${q}`);
  assert.ok(q[3] - q[0] >= 2 * FPS && q[3] - q[2] <= 3 * FPS, `${q}`);
});

test('T31 comp. 20: sem espaco no item 7, a segunda oracao nao atrasa a frase', () => {
  const q = inicios(3, [6, 50, 54, 58, 62]);

  assert.ok(Math.max(...q) <= 36, `${q}: o limite é 36`);
});

test('T31 comp. 10c: sem obra, o texto pedido para tarde entra no comeco da cena', () => {
  const [titulo] = entradasDoEncerramento({ titulo: 'Canal', quando_titulo: 'fim' }, fala('fim', [120]), cena(10))
    .slice(-1);

  assert.ok(titulo <= 12, `título em ${titulo}`);
});

test('T31 comp. 13: a coluna do plano mostra o vazio de cada cena em segundos', async () => {
  const saida = await plano('coluna', [{ ...ANTES, id: 'zeta_um' }, { ...SEGURADA, id: 'zeta_dois', falas: DEZ }]);

  for (const id of ['zeta_um', 'zeta_dois']) {
    const vazio = Number(/(\d+[.,]\d+) s\s*\|?\s*$/.exec(linhaDaCena(saida, id))?.[1].replace(',', '.'));
    assert.ok(vazio >= 0 && vazio <= 0.5, saida);
  }
});
