// T10 comp. 1, 9, 10, 11, 12 e "Nunca": o perfil ensaio_escuro, lido dos arquivos do repositório.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { carregarPerfil, listarIdsPerfis } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { listarSonsDisponiveis, validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const PASTA = path.join(REPOSITORIO, 'perfis/ensaio_escuro');
// Em ordem alfabética. A T11 acrescentou o dueto e o encerramento.
const TIPOS = [
  'ensaio_comparacao', 'ensaio_definicao', 'ensaio_dueto', 'ensaio_encerramento', 'ensaio_frase', 'ensaio_imagem',
  'ensaio_imagem_texto', 'ensaio_linha_tempo', 'ensaio_mapa',
];
const ler = (relativo: string) => readFileSync(path.join(REPOSITORIO, relativo), 'utf-8');

function arquivos(pasta: string): string[] {
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));
}

const ROTEIRO = `
titulo: Seis cenas
perfil: ensaio_escuro
musica: nenhuma
== a ensaio_frase | 5s | texto="Quem lembra escolhe o que esquecer." destaque="lembra" chapeu="MEMÓRIA"
== b ensaio_comparacao | 5s | esq_titulo="Muro" esq_texto="Separa" dir_titulo="Ponte" dir_texto="Une" carimbo="TESE" carimbo_lado="direita" foco="direita"
== c ensaio_imagem_texto | 5s | busca_imagem="ruínas" lado="esquerda" chapeu="ROMA" titulo="O fim" destaque="fim" texto="Nada dura." carimbo="FATO"
== d ensaio_imagem | 5s | busca_imagem="mapa antigo" faixa="Um mapa antigo" carimbo="VEJA"
== e ensaio_mapa | 5s | centro="Poder" ramos="Fé: igreja, dogma; Força: exército" alerta="Força"
== f ensaio_linha_tempo | 5s | titulo="Disputa" subtitulo="Dois marcos" eventos="1277|Condenação;1323|Resposta" alerta="1323"
`;

const validar = (roteiro: string) =>
  validarRoteiroContraPerfil(interpretarRoteiro(roteiro), carregarPerfil('ensaio_escuro'), 'sem_voz');

test('T10 comp. 1: o perfil aparece na lista com as cenas do ensaio', () => {
  assert.ok(listarIdsPerfis().includes('ensaio_escuro'));
  assert.deepEqual([...carregarPerfil('ensaio_escuro').cenas_permitidas].sort(), TIPOS);
});

test('T10 comp. 1: um roteiro com as seis cenas passa na validacao, sem avisos', () => {
  const r = validar(ROTEIRO);

  assert.deepEqual([r.valido, r.erros, r.avisos], [true, [], []]);
});

test('T10: titulo e faixa aceitam 60 caracteres e avisam com 61', async (t) => {
  const casos: [string, string][] = [['titulo', 'ensaio_imagem_texto'], ['faixa', 'ensaio_imagem']];
  for (const [chave, tipo] of casos) {
    await t.test(chave, () => {
      const com = (n: number) =>
        validar(`titulo: L\nperfil: ensaio_escuro\n== a ${tipo} | 5s | ${chave}="${'é'.repeat(n)}"\n`)
          .avisos.filter((a) => a.includes(`"${chave}"`)).length;
      assert.deepEqual([com(60), com(61)], [0, 1]);
    });
  }
});

test('T10: o texto da imagem com 140 caracteres nao avisa e com 141 avisa', () => {
  const com = (n: number) =>
    validar(`titulo: L\nperfil: ensaio_escuro\n== a ensaio_imagem_texto | 5s | texto="${'a'.repeat(n)}"\n`)
      .avisos.filter((a) => a.includes('"texto"')).length;

  assert.deepEqual([com(140), com(141)], [0, 1]);
});

test('T10 comp. 11: valores do perfil', () => {
  const p = carregarPerfil('ensaio_escuro');

  assert.deepEqual(
    [p.proporcao_padrao, p.fps_padrao, p.grao_1080p, p.transicao_padrao], ['16:9', 24, 0, 'dissolve'],
  );
  assert.equal(p.legenda.modo, 'editorial_limpa');
  assert.match(p.legenda.fonte, /^Inter/);
  assert.deepEqual([p.qualidade.max_cenas, p.qualidade.min_cenas], [200, 3]);
  assert.equal(typeof p.qualidade.brilho_min_yavg, 'number');
});

test('T12: o perfil usa as cores da referencia', () => {
  const { tema } = carregarPerfil('ensaio_escuro');

  assert.deepEqual(
    [tema.fundo, tema.texto, tema.texto_suave, tema.destaque].map((c) => c.toUpperCase()),
    // As cores da referência visual da T12.
    ['#0C0B0A', '#F3EDE2', '#B8AEA0', '#D4A857'],
  );
});

test('T10: as quatro fontes estao em assets/fontes, em LICENCA.txt e em fontes.ts', async (t) => {
  const fontes: [string, RegExp][] = [
    ['Cormorant Garamond', /^cormorant.*\.ttf$/i], ['Inter', /^inter(?![a-z]).*\.ttf$/i],
    ['Bebas Neue', /^bebas.*\.ttf$/i], ['IBM Plex Mono Regular', /^ibmplexmono-regular\.ttf$/i],
  ];
  for (const [nome, padrao] of fontes) {
    await t.test(nome, () => {
      const arquivo = readdirSync(path.join(REPOSITORIO, 'assets/fontes')).find((n) => padrao.test(n));
      assert.ok(arquivo, `falta o arquivo de ${nome}`);
      assert.ok(ler('assets/fontes/LICENCA.txt').includes(arquivo), `LICENCA.txt sem ${arquivo}`);
      assert.ok(ler('perfis/_base/fontes.ts').includes(arquivo), `fontes.ts sem ${arquivo}`);
    });
  }
});

test('T10 comp. 11: todo som do foley existe e e de uma cena do perfil', () => {
  const p = carregarPerfil('ensaio_escuro');
  const sons = new Set(listarSonsDisponiveis());

  for (const [tipo, regras] of Object.entries(p.foley_padrao)) {
    assert.ok(TIPOS.includes(tipo), tipo);
    for (const r of regras) assert.ok(sons.has(r.som), `${tipo}: som ${r.som}`);
  }
});

test('T10: o catalogo tem um arquivo proprio para cada cena', () => {
  for (const tipo of TIPOS) {
    const meta = METADADOS_CENAS[tipo];
    assert.equal(meta?.tipo, tipo);
    assert.match(meta.arquivo_fonte, /^ensaio_escuro\/cenas\/[a-z_]+\.tsx$/);
    assert.ok(existsSync(path.join(REPOSITORIO, 'perfis', meta.arquivo_fonte)), meta.arquivo_fonte);
  }
});

test('T10: o catalogo e o registro tem os mesmos tipos', () => {
  // O registro importa .tsx, que o Node não carrega: lê as chaves do mapa.
  const mapa = /const COMPONENTES_CENAS[^=]*=\s*\{([\s\S]*?)\n\};/.exec(ler('perfis/registro_cenas.ts'))?.[1] ?? '';
  const registrados = [...mapa.matchAll(/^\s*([a-z0-9_]+)\s*[,:]/gm)].map((m) => m[1]);

  assert.deepEqual(registrados.sort(), Object.keys(METADADOS_CENAS).sort());
});

test('T10 comp. 10: o exemplo nao tem narracao e mostra frase, comparacao com carimbo e imagem com texto', () => {
  const roteiro = interpretarRoteiro(ler('perfis/ensaio_escuro/exemplo.txt'));
  const tipos = roteiro.cenas.map((c) => c.tipo);

  assert.equal(validar(ler('perfis/ensaio_escuro/exemplo.txt')).valido, true);
  assert.equal(roteiro.cenas.flatMap((c) => c.falas).length, 0);
  assert.ok(['ensaio_frase', 'ensaio_comparacao', 'ensaio_imagem_texto'].every((t) => tipos.includes(t)), `${tipos}`);
  assert.ok(roteiro.cenas.find((c) => c.tipo === 'ensaio_comparacao')?.params.carimbo);
  assert.ok(existsSync(path.join(PASTA, 'corte_do_exemplo.json')));
});

test('T10 comp. 12: REGRAS.md explica as cenas, os limites, o carimbo, as licencas e quando_', () => {
  const regras = ler('perfis/ensaio_escuro/REGRAS.md');

  for (const trecho of [...TIPOS, '110', '140', '60', 'carimbo', 'CC0', 'CC BY', 'quando_']) {
    assert.ok(regras.includes(trecho), `REGRAS.md sem "${trecho}"`);
  }
});

test('T10 comp. 9: as cenas do ensaio nao usam Math.random nem Date', () => {
  const fontes = arquivos(PASTA).filter((a) => /\.tsx?$/.test(a));

  assert.ok(fontes.length >= 7, `${fontes.length} arquivos`);
  for (const a of fontes) assert.doesNotMatch(readFileSync(a, 'utf-8'), /Math\.random|Date\.now|new Date\(/, a);
});

test('T10 "Nunca": a engine nao compara id de perfil nem cita o ensaio', () => {
  for (const a of arquivos(path.join(REPOSITORIO, 'engine')).filter((n) => /\.(tsx?|py)$/.test(n))) {
    const codigo = readFileSync(a, 'utf-8');
    assert.doesNotMatch(codigo, /perfil(Id|\.id)?\s*[!=]==?\s*['"`]/, a);
    assert.doesNotMatch(codigo, /ensaio_/, a);
  }
});

test('T10 "Nunca": nada em perfis/ cita out/', () => {
  for (const a of arquivos(path.join(REPOSITORIO, 'perfis')).filter((n) => /\.(tsx?|json|txt|md)$/.test(n))) {
    assert.doesNotMatch(readFileSync(a, 'utf-8'), /(?<![\w-])out[\\/]/, a);
  }
});

test('T10 "Nunca": nenhuma imagem das referencias foi copiada para o projeto', (t) => {
  const referencias = arquivos(path.join(REPOSITORIO, 'out/referencias_ensaio'));
  if (referencias.length === 0) return t.skip('sem a pasta de referencias');
  const resumo = (a: string) => createHash('sha1').update(readFileSync(a)).digest('hex');
  const proibidas = new Set(referencias.map(resumo));
  const doProjeto = ['perfis', 'assets'].flatMap((p) => arquivos(path.join(REPOSITORIO, p)));

  assert.deepEqual(doProjeto.filter((a) => proibidas.has(resumo(a))), []);
});
