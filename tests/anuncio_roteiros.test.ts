// T42: perfil, roteiros, textos exatos, parâmetros obrigatórios e o que o anúncio nunca diz. Sem navegador.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { carregarPerfil, listarIdsPerfis } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';
import {
  ANUNCIOS, FORMATOS, lerAnuncio, linhaDoAnuncio, PERFIL, REPOSITORIO, roteiroDeAnuncio,
} from './anuncio_de_teste.ts';

const CENAS = ['venda_gancho', 'venda_feed', 'venda_conversa', 'venda_oferta'];
const validar = (texto: string) =>
  validarRoteiroContraPerfil(interpretarRoteiro(texto), carregarPerfil(PERFIL), 'sem_voz');

const ESPERADOS: Record<string, [string, Record<string, unknown>][]> = {
  cinova: [
    ['venda_gancho', { texto: 'Seu cliente / passou direto.', destaque: 'passou direto.' }],
    ['venda_feed', {
      texto: 'Mais um post igual.', publicacoes: 'Promoção!;Bom dia!;Confira;Promoção!;Novidade', parada: 'Peraí. / O que é isso?',
    }],
    ['venda_gancho', { texto: 'Quem para, / olha. / Quem olha, / pergunta.', destaque: 'pergunta.' }],
    ['venda_conversa', {
      mensagens: 'Oi, vi o vídeo de vocês;Quanto custa?;Tem pra essa semana?;Quero um orçamento',
      texto: 'É aqui que a venda começa.',
    }],
    ['venda_oferta', {
      marca: 'Cinova', chamada: 'Peça o seu vídeo', apoio: 'Anúncios que fazem o cliente parar.',
      aviso: 'Conversa ilustrativa.',
    }],
  ],
};

test('T42: o perfil anuncio_venda tem so as 4 cenas, o catalogo, o REGRAS.md e o exemplo valido', () => {
  assert.ok(listarIdsPerfis().includes(PERFIL));
  const perfil = carregarPerfil(PERFIL);

  assert.deepEqual([...perfil.cenas_permitidas].sort(), [...CENAS].sort());
  assert.deepEqual(CENAS.filter((c) => !METADADOS_CENAS[c]), []);
  assert.ok(perfil.regras_md && perfil.regras_md.length > 100);
  const exemplo = readFileSync(path.join(REPOSITORIO, 'perfis', PERFIL, 'exemplo.txt'), 'utf-8');
  assert.equal(interpretarRoteiro(exemplo).perfil, PERFIL);
  assert.deepEqual(validar(exemplo).erros, []);
  assert.ok(existsSync(path.join(REPOSITORIO, 'perfis', PERFIL, 'corte_do_exemplo.json')));
});

for (const nome of ANUNCIOS) {
  for (const [sufixo, proporcao] of FORMATOS) {
    test(`T42 comp. 1: validar aceita ${nome}_${sufixo} sem erro`, () => {
      const roteiro = interpretarRoteiro(lerAnuncio(nome, sufixo));

      assert.equal(roteiro.perfil, PERFIL);
      assert.equal(roteiro.formato.proporcao, proporcao);
      assert.deepEqual(validar(lerAnuncio(nome, sufixo)).erros, []);
      assert.equal(roteiro.cenas.reduce((n, c) => n + c.falas.length, 0), 0, 'o anuncio nao tem narracao');
    });

    test(`T42: ${nome}_${sufixo} tem as cenas e os textos exatos do contrato`, () => {
      const { cenas } = interpretarRoteiro(lerAnuncio(nome, sufixo));

      assert.deepEqual(cenas.map((c) => c.tipo), ESPERADOS[nome].map(([tipo]) => tipo));
      ESPERADOS[nome].forEach(([, params], i) => {
        for (const [chave, valor] of Object.entries(params)) assert.equal(cenas[i].params[chave], valor, `cena ${i} ${chave}`);
      });
    });

    test(`T42: ${nome}_${sufixo} dura de 15 a 22 s e a oferta fica 2 s ou mais`, () => {
      const tl = linhaDoAnuncio(lerAnuncio(nome, sufixo));
      const segundos = tl.duracao / tl.formato.fps;

      assert.ok(segundos >= 15 && segundos <= 22, `${segundos} s`);
      assert.ok(tl.cenas.at(-1)!.duracao / tl.formato.fps >= 2);
    });
  }
}

const OBRIGATORIOS: [string, string, string][] = [
  ['venda_gancho', 'texto', 'destaque="x"'],
  ['venda_feed', 'texto', 'parada="Oi"'],
  ['venda_conversa', 'mensagens', 'texto="Oi"'],
  ['venda_oferta', 'marca', 'chamada="Ligue"'],
  ['venda_oferta', 'chamada', 'marca="Loja"'],
];

for (const [tipo, parametro, resto] of OBRIGATORIOS) {
  test(`T42 comp. 1: ${tipo} sem ${parametro} (ausente ou vazio) e erro que cita a cena e o parametro`, () => {
    for (const params of [resto, `${resto} ${parametro}=""`]) {
      const r = validar(roteiroDeAnuncio(`== cena_sem_campo ${tipo} | 3s | ${params}`));

      assert.equal(r.valido, false, params);
      assert.ok(r.erros.some((e) => e.includes('cena_sem_campo') && e.includes(parametro)), r.erros.join(' | '));
    }
  });
}

test('T42 comp. 1 e 2: so os obrigatorios bastam; valor fora da faixa e fundo desconhecido nao sao erro', () => {
  const cenas = [
    '== a venda_gancho | 3s | texto="Oi" fundo=roxo',
    '== b venda_feed | 3s | texto="Oi" publicacoes="a;b;c;d;e;f;g"',
    '== c venda_conversa | 3s | mensagens="a;b;c;d;e;f;g"',
    '== d venda_oferta | 3s | marca="Loja" chamada="Venha"',
  ];

  assert.deepEqual(validar(roteiroDeAnuncio(cenas.join('\n'))).erros, []);
});

const PROIBIDOS: [string, RegExp][] = [
  ['porcentagem', /%|por\s?cento/i],
  ['preco', /R\$|\breais\b|\d+,\d{2}\b/i],
  ['telefone', /\(?\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}|\b0800\b/],
  ['prazo', /\bem\s+\d+\s+(dias?|horas?|semanas?|meses|m[eê]s)\b/i],
  ['depoimento', /depoimento/i],
];

test('T42 nunca: nenhum texto dos roteiros tem porcentagem, preco, telefone, prazo ou depoimento', () => {
  const arquivos = [
    ...ANUNCIOS.flatMap((nome) => FORMATOS.map(([sufixo]) => lerAnuncio(nome, sufixo))),
    readFileSync(path.join(REPOSITORIO, 'perfis', PERFIL, 'exemplo.txt'), 'utf-8'),
  ];
  for (const texto of arquivos) {
    const { titulo, cenas } = interpretarRoteiro(texto);
    const escritos = [titulo, ...cenas.flatMap((c) => Object.values(c.params).filter((v) => typeof v === 'string'))].join(' \n ');
    for (const [nome, padrao] of PROIBIDOS) assert.doesNotMatch(escritos, padrao, `${titulo}: ${nome}`);
  }
});

test('T42: as cenas nao fixam marca, e a engine nao conhece o perfil', () => {
  const cenas = path.join(REPOSITORIO, 'perfis', PERFIL, 'cenas');
  for (const arquivo of readdirSync(cenas, { recursive: true }) as string[]) {
    if (!/\.tsx?$/.test(arquivo)) continue;
    // Comentário pode citar a marca de exemplo; o código não.
    const codigo = readFileSync(path.join(cenas, arquivo), 'utf-8').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(codigo, /Cinova/, arquivo);
  }
  const engine = path.join(REPOSITORIO, 'engine');
  for (const arquivo of readdirSync(engine, { recursive: true }) as string[]) {
    if (!/\.(tsx?|py)$/.test(arquivo)) continue;
    assert.doesNotMatch(readFileSync(path.join(engine, arquivo), 'utf-8'), /anuncio_venda/, arquivo);
  }
});
