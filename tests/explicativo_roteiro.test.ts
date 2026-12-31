// T43: perfil, roteiro de demonstração, textos exatos, obrigatórios e o que ele nunca diz. Sem navegador.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { DESENHOS, lerDemo, MODELO, roteiroExplicativo } from './explicativo_de_teste.ts';
import { lerExemplo, pastaDoPerfil, testarRoteiroDoModelo, textosEscritos, validarModelo } from './modelo_roteiro_de_teste.ts';

const PASTA = pastaDoPerfil(MODELO);
const validar = (texto: string) => validarModelo(MODELO, texto);

const CENAS: Record<string, string[]> = {
  explica_pergunta: ['texto'],
  explica_mapa: ['desenhos'],
  explica_etapa: ['desenhos', 'numero', 'titulo'],
  explica_dado: ['rotulo', 'valor'],
  explica_acao: ['acao', 'marca'],
};

const LISTA = 'celular;documento;caixa;caminhao';
const etapa = (numero: number, titulo: string, texto: string): [string, Record<string, unknown>] =>
  ['explica_etapa', { desenhos: LISTA, numero, titulo, texto }];
const ESPERADAS: [string, Record<string, unknown>][] = [
  ['explica_pergunta', { texto: 'Seu cliente pediu. / E agora?', destaque: 'E agora?', desenho: 'celular' }],
  ['explica_mapa', { desenhos: LISTA, titulo: 'Do pedido à entrega' }],
  etapa(1, 'O pedido chega', 'O cliente compra pelo celular.'),
  etapa(2, 'A equipe confere', 'Nada segue com dado errado.'),
  etapa(3, 'O produto é separado', 'Cada caixa sai com o nome do cliente.'),
  etapa(4, 'A entrega acontece', 'O cliente recebe o aviso na hora.'),
  ['explica_mapa', { desenhos: LISTA, estado: 'aceso', titulo: 'Simples de ver. Simples de confiar.' }],
  ['explica_acao', { marca: 'Empresa Exemplo', acao: 'Faça o seu pedido', aviso: 'Empresa fictícia. Vídeo de demonstração.' }],
];

const OBRIGATORIOS: [string, string, string][] = [
  ['explica_pergunta', 'texto', 'destaque="x"'],
  ['explica_mapa', 'desenhos', 'titulo="Oi"'],
  ['explica_etapa', 'desenhos', 'numero=1 titulo="Oi"'],
  ['explica_etapa', 'numero', 'desenhos="caixa;loja;pessoa" titulo="Oi"'],
  ['explica_etapa', 'titulo', 'desenhos="caixa;loja;pessoa" numero=1'],
  ['explica_dado', 'valor', 'rotulo="Oi"'],
  ['explica_dado', 'rotulo', 'valor="10"'],
  ['explica_acao', 'marca', 'acao="Ligue"'],
  ['explica_acao', 'acao', 'marca="Loja"'],
];

testarRoteiroDoModelo(MODELO, {
  tarefa: 'T43',
  cenas: CENAS,
  tema: { fundo: '#F4F1EA', texto: '#1D2433', destaque: '#1F5AE0', destaque_secundario: '#FF8A3D' },
  fontes: { fonte_titulo: /Archivo/, fonte_corpo: /Inter/ },
  esperadas: ESPERADAS,
  segundos: [35, 45],
  obrigatorios: OBRIGATORIOS,
  marcaDaDemo: 'Empresa Exemplo',
});

test('T43: o mapa da demonstracao comeca apagado', () => {
  assert.equal(interpretarRoteiro(lerDemo()).cenas[1].params.estado ?? 'apagado', 'apagado');
});

test('T43: ha um arquivo por desenho, em cenas/desenhos', () => {
  const arquivos = readdirSync(path.join(PASTA, 'cenas', 'desenhos'));

  assert.deepEqual(DESENHOS.filter((d) => !arquivos.includes(`${d}.tsx`)), []);
});

test('T43 comp. 8: as cenas nao tem nenhuma cor fixa', () => {
  const cenas = path.join(PASTA, 'cenas');
  for (const arquivo of readdirSync(cenas, { recursive: true }) as string[]) {
    if (!/\.tsx?$/.test(arquivo)) continue;
    assert.doesNotMatch(readFileSync(path.join(cenas, arquivo), 'utf-8'), /#([0-9a-f]{6}|[0-9a-f]{3})\b/i, arquivo);
  }
});

test('T43 comp. 1 e 2: so os obrigatorios bastam; lista longa, desenho e numero fora da faixa nao sao erro', () => {
  const cenas = [
    '== a explica_pergunta | 3s | texto="Oi" desenho=foguete',
    '== b explica_mapa | 3s | desenhos="pessoa;loja;predio;caixa;celular;dinheiro;foguete"',
    '== c explica_etapa | 3s | desenhos="pessoa;loja;predio" numero=0 titulo="Oi"',
    '== d explica_etapa | 3s | desenhos="pessoa;loja;predio" numero=99 titulo="Oi"',
    '== e explica_dado | 3s | valor="10" rotulo="Oi"',
    '== f explica_acao | 3s | marca="Loja" acao="Venha"',
  ];

  assert.deepEqual(validar(roteiroExplicativo(cenas.join('\n'))).erros, []);
});

test('T43 nunca: a demonstracao e o exemplo nao trazem numero, preco, porcentagem ou telefone inventado', () => {
  for (const texto of [lerDemo(), lerExemplo(MODELO)]) {
    const { cenas } = interpretarRoteiro(texto);

    assert.doesNotMatch(textosEscritos(texto), /\d|%|R\$|por\s?cento|depoimento/i);
    assert.ok(!cenas.some((c) => c.tipo === 'explica_dado'), 'dado exige numero com origem');
  }
});

test('T43: o mapa e a etapa com 2 desenhos sao erro que cita a cena e o parametro; 3 bastam', () => {
  const com = (desenhos: string) => [
    `== curta explica_mapa | 3s | desenhos="${desenhos}"`,
    `== curta_etapa explica_etapa | 3s | desenhos="${desenhos}" numero=1 titulo="Oi"`,
  ].map((cena) => validar(roteiroExplicativo(cena)));

  for (const [i, r] of com('pessoa;loja').entries()) {
    assert.equal(r.valido, false);
    assert.ok(r.erros.some((e) => e.includes(['curta', 'curta_etapa'][i]) && e.includes('"desenhos"')), r.erros.join(' | '));
  }
  for (const r of com('pessoa;loja;caixa')) assert.deepEqual(r.erros, []);
});
