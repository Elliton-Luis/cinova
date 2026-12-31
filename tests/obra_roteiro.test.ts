// T45: perfil, demonstração, textos exatos, obrigatórios, faixas e o que ela nunca promete. Sem navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { lerExemplo, testarRoteiroDoModelo, textosEscritos, validarModelo } from './modelo_roteiro_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

const etapa = (numero: number, titulo: string, texto: string, rotulos?: string): [string, Record<string, unknown>] =>
  ['obra_etapa', { numero, titulo, texto, ...(rotulos ? { rotulos } : {}) }];

testarRoteiroDoModelo(MODELO, {
  tarefa: 'T45',
  cenas: {
    obra_antes: ['titulo'],
    obra_etapa: ['numero', 'titulo'],
    obra_comparacao: ['titulo'],
    obra_dados: ['itens'],
    obra_final: ['chamada', 'marca'],
  },
  tema: { fundo: '#12343B', destaque: '#FFC23C', destaque_secundario: '#E4572E' },
  fontes: { fonte_titulo: /Barlow/ },
  esperadas: [
    ['obra_antes', { titulo: 'Hoje, só o terreno.', rotulos: 'Terra solta;Solo firme' }],
    etapa(1, 'Preparar o terreno', 'Limpar, medir e cavar.', 'Escavação'),
    etapa(2, 'Fazer a fundação', 'O que ninguém vê segura tudo.', 'Sapata;Viga baldrame'),
    etapa(3, 'Levantar a estrutura', 'Parede, laje e telhado.', 'Laje;Alvenaria'),
    etapa(4, 'Dar o acabamento', 'Pintura, janelas e jardim.'),
    ['obra_comparacao', { titulo: 'Do chão à chave.', antes: 'Antes', depois: 'Depois' }],
    ['obra_final', {
      marca: 'Construtora Exemplo', chamada: 'Veja a sua obra antes de começar',
      aviso: 'Empresa fictícia. Desenho ilustrativo, sem valor técnico.',
    }],
  ],
  segundos: [32, 42],
  obrigatorios: [
    ['obra_antes', 'titulo', 'obra=casa'],
    ['obra_etapa', 'numero', 'titulo="Oi"'],
    ['obra_etapa', 'titulo', 'numero=1'],
    ['obra_comparacao', 'titulo', 'antes="Antes"'],
    ['obra_dados', 'itens', 'fonte="x"'],
    ['obra_final', 'marca', 'chamada="Ligue"'],
    ['obra_final', 'chamada', 'marca="Loja"'],
  ],
  marcaDaDemo: 'Construtora Exemplo',
});

test('T45 visual: os dados usam IBM Plex Mono', () => {
  const fontes = Object.entries(carregarPerfil(MODELO.perfil).tema).filter(([campo]) => campo.startsWith('fonte_'));

  assert.ok(fontes.some(([, fonte]) => /Plex/.test(String(fonte))), JSON.stringify(fontes));
});

test('T45: toda cena da demonstracao mostra a casa', () => {
  for (const cena of interpretarRoteiro(MODELO.lerDemo()).cenas) assert.equal(cena.params.obra ?? 'casa', 'casa', cena.id);
});

test('T45: obra desconhecida, numero fora da faixa e listas longas nao sao erro', () => {
  const cenas = [
    '== a obra_antes | 3s | titulo="Oi" obra=ponte rotulos="a;b;c;d;e"',
    '== b obra_etapa | 3s | titulo="Oi" numero=0',
    '== c obra_etapa | 3s | titulo="Oi" numero=9 obra=rua',
    '== d obra_dados | 3s | itens="1|a;2|b;3|c;4|d"',
  ];

  assert.deepEqual(validarModelo(MODELO, MODELO.roteiro(cenas.join('\n'))).erros, []);
});

test('T45 nunca: a demonstracao e o exemplo nao prometem prazo, custo ou seguranca', () => {
  for (const texto of [MODELO.lerDemo(), lerExemplo(MODELO)]) {
    assert.doesNotMatch(
      textosEscritos(texto),
      /%|R\$|\b\d+\s+(dias?|semanas?|meses|anos?)\b|\bprazo\b|\bbarat|\bseguran[cç]a\b|\bseguro\b|garant/i,
    );
  }
});
