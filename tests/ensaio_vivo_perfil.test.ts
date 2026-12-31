// T48: as decisões do perfil, as recusas do validar (comp. 12), o foley (14), a legenda (10) e o "Nunca".
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { gerarAssEmFrases, gerarSrt } from '../engine/audio/legendas_em_frases.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import { REPOSITORIO } from './anuncio_de_teste.ts';

const PERFIL = 'ensaio_vivo';
const PASTA = path.join(REPOSITORIO, 'perfis', PERFIL);
const AREA = 'area="0.3,0.3;0.7,0.3;0.5,0.7"';
const texto = (cenas: string) => `titulo: T\nperfil: ${PERFIL}\nmusica: nenhuma\n${cenas}\n`;
const validar = (conteudo: string) => validarRoteiroContraPerfil(interpretarRoteiro(conteudo), carregarPerfil(PERFIL), 'sem_voz');

test('T48: o perfil segue o ensaio_escuro em tema, legenda e sobreposicao, com filme 0,35 e dissolve', () => {
  const [vivo, escuro] = [carregarPerfil(PERFIL), carregarPerfil('ensaio_escuro')];

  assert.deepEqual(vivo.tema, { ...escuro.tema, moldura_foto: vivo.tema.moldura_foto });
  assert.deepEqual(vivo.legenda, escuro.legenda);
  assert.deepEqual(vivo.sobreposicao, escuro.sobreposicao);
  assert.equal((vivo as unknown as Record<string, unknown>).filme_antigo, 0.35);
  assert.equal(vivo.transicao_padrao, 'dissolve');
  assert.deepEqual([...vivo.cenas_permitidas].sort(), ['ensaio_comparacao', 'ensaio_encerramento', 'ensaio_frase',
    'ensaio_linha_tempo', 'ensaio_mapa', 'vivo_definicao', 'vivo_quadro', 'vivo_troca']);
});

test('T48: o catalogo tem os obrigatorios das 3 cenas', () => {
  const obrigatorios = (c: string) => [...(METADADOS_CENAS[c]?.parametros_obrigatorios ?? [])].sort();

  assert.deepEqual(obrigatorios('vivo_quadro'), ['imagem']);
  assert.deepEqual(obrigatorios('vivo_definicao'), ['imagem', 'significado', 'termo']);
  assert.deepEqual(obrigatorios('vivo_troca'), ['imagem', 'recorte']);
});

for (const [nome, params, falta] of [
  ['quebra sem area', 'efeito=quebra fundo_limpo="f.png"', 'area'],
  ['quebra sem fundo_limpo', `efeito=quebra ${AREA}`, 'fundo_limpo'],
  ['chao_cai sem area', 'efeito=chao_cai recorte="r.png"', 'area'],
  ['chao_cai sem recorte', 'efeito=chao_cai area="0.6"', 'recorte'],
]) {
  test(`T48 comp. 12: ${nome} e erro que cita a cena e o que falta`, () => {
    const { erros } = validar(texto(`== cena_torta vivo_quadro | 4s | imagem="a.png" ${params}`));

    assert.ok(erros.some((e) => e.includes('cena_torta') && new RegExp(`\\b${falta}\\b`).test(e)), erros.join(' | '));
  });
}

test('T48 comp. 12: efeitos completos e efeito=nenhum sem area passam, mesmo com arquivo ausente', () => {
  const cenas = [`== a vivo_quadro | 4s | imagem="a.png" efeito=quebra ${AREA} fundo_limpo="f.png"`,
    '== b vivo_quadro | 4s | imagem="a.png" efeito=chao_cai area="0.6" recorte="r.png"',
    '== c vivo_quadro | 4s | imagem="a.png" efeito=nenhum', '== d vivo_quadro | 4s | imagem="a.png"'];

  assert.deepEqual(validar(texto(cenas.join('\n'))).erros, []);
});

/** Sons como [nome, quadro]; a palavra "agora" é dita aos 3 s. */
function sons(cena: string): [string, number][] {
  const roteiro = interpretarRoteiro(texto(`== c1 ${cena}\nvamos agora`));
  const audio = {
    modo: 'externo' as const, arquivoAbsoluto: 'voz.wav', duracao_s: 9, metodo: 'teste',
    cenas: [{ id: 'c1', inicio_s: 0, fim_s: 9, fala_inicio_s: 0.5, fala_fim_s: 8, palavras: [[0.5, 1], [3, 3.5]] as [number, number][] }],
  };
  return montarTimelineProjeto(roteiro, carregarPerfil(PERFIL), audio, (s) => s).sons.map((s) => [s.arquivo, s.inicio]);
}
const quadrosDe = (lista: [string, number][], nome: string) => lista.filter(([n]) => n.startsWith(nome)).map(([, q]) => q);
const noEfeito = (lista: [string, number][], nome: string) =>
  assert.ok(quadrosDe(lista, nome).some((q) => q >= 66 && q <= 120), `${nome} nao toca no efeito: ${JSON.stringify(lista)}`);

for (const [efeito, params, tocam] of [
  ['quebra', `efeito=quebra ${AREA} fundo_limpo="f.png"`, ['impacto', 'livro_pousando']],
  ['chao_cai', 'efeito=chao_cai area="0.6" recorte="r.png"', ['impacto', 'whoosh_grave']],
] as const) {
  test(`T48 comp. 14: ${efeito} toca riser_suave antes e ${tocam.join(' e ')} no efeito`, () => {
    const lista = sons(`vivo_quadro | | imagem="a.png" ${params} quando_efeito="agora"`);

    for (const nome of tocam) noEfeito(lista, nome);
    assert.ok(quadrosDe(lista, 'riser_suave').some((q) => q < 72), JSON.stringify(lista));
  });
}

test('T48 comp. 14: sem efeito nao ha impacto', () => {
  assert.deepEqual(quadrosDe(sons('vivo_quadro | | imagem="a.png"'), 'impacto'), []);
});

test('T48 comp. 14: a troca toca riser_suave, e a aureola toca sino no momento dela', () => {
  const troca = sons('vivo_troca | | imagem="a.png" recorte="r.png"');
  const aureola = sons('vivo_troca | | imagem="a.png" recorte="r.png" aureola="0.5,0.3,0.1" quando_aureola="agora"');

  assert.ok(quadrosDe(troca, 'riser_suave').length > 0, JSON.stringify(troca));
  assert.deepEqual(quadrosDe(troca, 'sino'), []);
  noEfeito(aureola, 'sino');
});

const FALA = 'Repare bem. Ninguém é neutro, nem você.';
function comFala(titulo: string): TimelineProjeto {
  const roteiro = interpretarRoteiro(texto(`== c1 vivo_quadro | | imagem="a.png" titulo="${titulo}"\n${FALA}`));
  const palavras = FALA.split(' ').map((_, i): [number, number] => [i * 0.6, i * 0.6 + 0.5]);
  const audio = {
    modo: 'externo' as const, arquivoAbsoluto: 'voz.wav', duracao_s: 6, metodo: 'teste',
    cenas: [{ id: 'c1', inicio_s: 0, fim_s: 6, fala_inicio_s: 0, fala_fim_s: 4.1, palavras }],
  };
  return montarTimelineProjeto(roteiro, carregarPerfil(PERFIL), audio, (s) => s);
}
function legendaGravada(tl: TimelineProjeto): string {
  const arquivo = path.join(PASTA_DADOS_TESTE, 'legenda.ass');
  gerarAssEmFrases(tl, arquivo, 1920, 1080);
  return readFileSync(arquivo, 'utf-8').split('\n').filter((l) => l.startsWith('Dialogue')).join(' ').replace(/\\N/g, ' ');
}

test('T48 comp. 10: o trecho que o titulo repete some da legenda, comparando palavras; o .srt fica completo', () => {
  const tl = comFala('NINGUEM E NEUTRO');
  const legenda = legendaGravada(tl);
  const srt = path.join(PASTA_DADOS_TESTE, 'legenda.srt');
  gerarSrt(tl, srt);

  assert.doesNotMatch(legenda, /neutro/i);
  assert.match(legenda, /Repare bem/);
  assert.match(legenda, /nem você/);
  assert.match(readFileSync(srt, 'utf-8'), /neutro/);
});

test('T48 comp. 10: titulo que nao repete a fala deixa a legenda inteira', () => {
  assert.match(legendaGravada(comFala('Outra ideia qualquer')), /Ninguém é neutro/);
});

const ler = (nome: string) => readFileSync(path.join(PASTA, nome), 'utf-8');

test('T48: o exemplo e valido, sem voz humana e sem material do canal', () => {
  const exemplo = ler('exemplo.txt');

  assert.equal(interpretarRoteiro(exemplo).perfil, PERFIL);
  assert.deepEqual(validar(exemplo).erros, []);
  assert.doesNotMatch(exemplo, /^audio:/m);
  assert.deepEqual(exemplo.match(/^canal:(?!\s*Nome do canal\s*$).*$/m), null);
  assert.ok(existsSync(path.join(PASTA, 'corte_do_exemplo.json')));
  const video = statSync(path.join(PASTA, 'exemplo.mp4')).size;
  assert.ok(video > 0 && video <= 1.5 * 1024 * 1024, `${video} bytes`);
});

test('T48 "Nunca": nenhum arquivo de texto do perfil aponta para canal/', () => {
  const arquivos = (readdirSync(PASTA, { recursive: true }) as string[]).filter((a) => /\.(tsx?|json|md|txt|py)$/.test(a));

  assert.ok(arquivos.length >= 4);
  for (const arquivo of arquivos) assert.doesNotMatch(ler(arquivo), /\bcanal\//, arquivo);
});

test('T48: o REGRAS.md traz a pergunta, a tabela de gestos, a pausa e um roteiro que valida', () => {
  const regras = ler('REGRAS.md');

  assert.match(regras, /o que a pintura faz/i);
  for (const termo of [/\|.*quebra/i, /\|.*cai/i, /\|.*troca/i, /\|.*aur[eé]ola/i, /\|.*defini/i, /1,5.*2,5/]) assert.match(regras, termo);
  const bloco = [...regras.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1]).find((b) => b.includes('perfil: ensaio_vivo'));
  assert.ok(bloco, 'sem roteiro inteiro de exemplo');
  assert.deepEqual(validar(bloco).erros, []);
});

test('T48 comp. 28: o roteiro do REGRAS.md passa sem aviso, e o texto aponta o catalogo e a aureola', () => {
  const regras = ler('REGRAS.md');
  const bloco = [...regras.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((m) => m[1]).find((b) => b.includes('perfil: ensaio_vivo'));
  assert.ok(bloco, 'sem roteiro inteiro de exemplo');
  const resultado = validarRoteiroContraPerfil(interpretarRoteiro(bloco), carregarPerfil(PERFIL));

  assert.deepEqual([resultado.erros, resultado.avisos], [[], []]);
  assert.equal(bloco.match(/\bpausa=/g)?.length, 1, 'o exemplo tem de ter 1 pausa (comp. 30)');
  assert.ok(regras.includes('npm run -s cli -- referencia cenas --perfil=ensaio_vivo'), 'sem o comando do catalogo');
  assert.ok(regras.includes('aureola="x,y,raio"'), 'sem a explicacao da aureola');
});
