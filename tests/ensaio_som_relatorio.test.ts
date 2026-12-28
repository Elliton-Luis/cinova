// T24 comp. 14 e 15, instruções do REGRAS.md, "Nunca if (perfil)" e Cuidados de refazer o áudio.
import { PASTA_DADOS_TESTE, FPS, amostras, ensaio, ffmpeg, mixar, textoDoRoteiro, tom, type Cena } from './ensaio_som_de_teste.ts';
import { rendersPedidos, orquestrador, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { registrarQualidade } from '../engine/ciclo/qualidade_do_projeto.ts';
import type { ManifestoProjeto, PerfilVideo, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

async function relatorio(pasta: string, timeline: TimelineProjeto, musica: string): Promise<ManifestoProjeto> {
  const video = path.join(pasta, 'video.mp4');
  ffmpeg(['-f', 'lavfi', '-i', 'color=gray:s=480x270:r=24:d=12', '-c:v', 'libx264', '-preset', 'ultrafast', video]);
  const manifesto = { modo_voz: 'externo', etapas: {}, caminhos: { pasta_projeto: path.relative(PASTA_DADOS_TESTE, pasta) } } as unknown as ManifestoProjeto;
  await registrarQualidade(manifesto, {
    caminhoVideoMp4: video, alvo: 'previa', escalaEsperada: 0.25, timeline, perfil: ensaio(), cenasSemImagem: [],
    roteiro: interpretarRoteiro(textoDoRoteiro([{ segundos: 12 }], [musica])),
  });
  return manifesto;
}

test('T24 comp. 14: o relatorio mostra a quantidade de efeitos e quantos dB a musica fica abaixo da voz', async () => {
  const faixa = tom('relatorio', 600, 0.6);
  const { pasta, timeline } = await mixar({ musica: `musica: arquivo="${faixa}"`, voz: [[1, 5], [8, 11]] });
  const apito = path.join(pasta, 'originais', 'apito.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.2', apito]);
  timeline.sons = [1, 4, 7].map((s) => ({ arquivo: apito, inicio: s * FPS, volume: 0.1 }));
  const manifesto = await relatorio(pasta, timeline, `musica: arquivo="${faixa}"`);

  const mensagens = manifesto.qualidade!.itens.map((i) => i.mensagem);
  assert.ok(mensagens.some((m) => /efeito/i.test(m) && /(^|\D)3(\D|$)/.test(m)), mensagens.join('\n'));
  const daMusica = mensagens.find((m) => /m[uú]sica/i.test(m) && /dB/.test(m) && /abaixo/i.test(m));
  assert.ok(daMusica, mensagens.join('\n'));
  const db = Number(/(\d+(?:[.,]\d+)?)\s*dB/.exec(daMusica)![1].replace(',', '.'));
  assert.ok(db >= 13 && db <= 17, daMusica);
});

test('T24 comp. 14: volume=0 na musica nao derruba o relatorio de qualidade', async (t) => {
  const faixa = tom('muda', 600, 0.6);
  for (const [nome, voz] of [['com voz', [[1, 5], [8, 11]] as [number, number][]], ['sem voz', undefined]] as const) {
    await t.test(nome, async () => {
      const musica = `musica: arquivo="${faixa}" volume=0`;
      const { pasta, timeline } = await mixar({ musica, voz });

      const manifesto = await relatorio(pasta, timeline, musica);

      const texto = JSON.stringify(manifesto.qualidade);
      assert.ok(manifesto.qualidade!.itens.length > 0);
      assert.doesNotMatch(texto, /NaN|Infinity/);
    });
  }
});

const SONS_DEMAIS = /(efeito|\bsom\b|sons).*minuto|minuto.*(efeito|sons)/i;
/** Seis cenas de 10 s (1 minuto) com `total` sons do roteiro. */
function avisosDeExcesso(total: number, perfil: PerfilVideo): string[] {
  const cenas: Cena[] = Array.from({ length: 6 }, (_, i) => ({
    sons: ['0.5', '3', '6'].slice(0, Math.floor(total / 6) + (i < total % 6 ? 1 : 0)).map((s) => `sino ${s}`),
    tipo: perfil.cenas_permitidas.includes('ensaio_frase') ? 'ensaio_frase' : 'doc_citacao',
  }));
  const roteiro = interpretarRoteiro(textoDoRoteiro(cenas, ['musica: nenhuma'], perfil.id));
  const r = validarRoteiroContraPerfil(roteiro, perfil, 'sem_voz', ['sino']);
  assert.deepEqual(r.erros, []);
  return r.avisos.filter((a) => SONS_DEMAIS.test(a));
}

test('T24 comp. 15: o validar do ensaio avisa com mais de 11 efeitos por minuto, e nao com 11 ou poucos', () => {
  assert.equal(avisosDeExcesso(12, ensaio()).length, 1);
  assert.deepEqual(avisosDeExcesso(11, ensaio()), []);
  assert.deepEqual(avisosDeExcesso(1, ensaio()), []);
  assert.deepEqual(avisosDeExcesso(0, ensaio()), []);
});

test('T24 comp. 15: os outros perfis nao ganham o aviso', () => {
  assert.deepEqual(avisosDeExcesso(18, carregarPerfil('documentario_escuro')), []);
});

const doEnsaio = (arquivo: string) => readFileSync(new URL(`../perfis/ensaio_escuro/${arquivo}`, import.meta.url), 'utf-8');

test('T24 instrucoes: o REGRAS.md pede a musica sem volume e sem a conta de antes', () => {
  const regras = doEnsaio('REGRAS.md');
  const linhas = regras.split('\n').filter((l) => /^\s*`?musica: arquivo=/.test(l));

  assert.ok(linhas.length > 0, 'falta a linha de exemplo');
  assert.deepEqual(linhas.filter((l) => /volume=/.test(l)), []);
  assert.doesNotMatch(regras, /10 \^|\| `volume` \||volume=0\.\d+\s*$\n== /m);
});

test('T24 instrucoes: o REGRAS.md explica o ~ com quando, a regra de poucos sons e o relogio antes da resposta', () => {
  const regras = doEnsaio('REGRAS.md');

  assert.match(regras, /^`?~ \w+[^\n]*quando="/m);
  assert.match(regras, /na d[uú]vida/i);
  assert.match(regras, /^`?~ relogio[^\n]*v0?\.\d+/m);
  assert.match(regras, /sons=nenhum|autom[aá]tic/i);
});

test('T24 Cuidados: o exemplo.txt do perfil perde o volume da musica', () => {
  assert.match(doEnsaio('exemplo.txt'), /^musica: arquivo="[^"]+"\s*$/m);
});

test('T24 Nunca: a engine nao decide nada pelo nome do perfil', () => {
  const engine = new URL('../engine/', import.meta.url);
  const fontes = readdirSync(engine, { recursive: true, encoding: 'utf-8' }).filter((a) => /\.tsx?$/.test(a));

  const culpados = fontes.filter((a) => /ensaio_escuro|perfil(\.id)?\s*[!=]==?\s*['"]/.test(readFileSync(new URL(a.replace(/\\/g, '/'), engine), 'utf-8')));

  assert.deepEqual(culpados, []);
});

test('T24 Cuidados: mudar o som do roteiro refaz o audio de um projeto pronto, sem refazer a imagem', async () => {
  mkdirSync(path.join(PASTA_DADOS_TESTE, 'assets', 'sons'), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='0.5*sin(2*PI*2000*t)':s=48000:d=0.5", '-ac', '2',
    path.join(PASTA_DADOS_TESTE, 'assets', 'sons', 'apito.wav')]);
  const roteiro = (segundo: number) => textoDoRoteiro([{ segundos: 3, sons: [`apito ${segundo}`] }]);
  const criado = await orquestrador.criarProjeto({ roteiroTexto: roteiro(0.5), modoVoz: 'sem_voz', autoAvancarPrevia: false });
  const previa = () => orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'previa' });
  const wav = () => path.join(pastaDe(criado), 'audio_final.wav');
  await previa();
  const antes = amostras(wav());
  rendersPedidos.length = 0;

  orquestrador.atualizarRoteiroProjeto(criado.id, roteiro(2));
  await previa();

  assert.notDeepEqual(amostras(wav()), antes);
  assert.equal(rendersPedidos.length, 0);
});

const validarTexto = (texto: string, pasta?: string) =>
  validarRoteiroContraPerfil(interpretarRoteiro(texto), ensaio(), 'externo', ['sino'], pasta);

test('T24 comp. 15: o aviso de efeitos demais conta a imagem pedida por busca_imagem', () => {
  const avisos = (imagem: string) => {
    const cena: Cena = { tipo: 'ensaio_imagem_texto', params: `${imagem} carimbo="PROVA"` };
    const roteiro = interpretarRoteiro(textoDoRoteiro(Array.from({ length: 6 }, () => cena)));
    return validarRoteiroContraPerfil(roteiro, ensaio(), 'sem_voz', []).avisos.filter((a) => SONS_DEMAIS.test(a));
  };

  assert.equal(avisos('busca_imagem="old map"').length, 1);
  assert.deepEqual(avisos('titulo="Ler"'), []);
});

test('T24 comp. 15: sem audio e sem duracao na cena contam 2,4 palavras por segundo', () => {
  // 12 sons: 144 palavras são 60 s (12 por minuto); 180 palavras são 75 s (9,6 por minuto).
  const avisos = (palavras: number) => {
    const cenas = Array.from({ length: 6 }, (_, i) =>
      [`== c${i} ensaio_frase | corte | texto="Ideia"`, '~ sino 0', '~ sino 4', Array(palavras / 6).fill('sim').join(' ')].join('\n'));
    const texto = ['titulo: Som', 'perfil: ensaio_escuro', 'musica: nenhuma', ...cenas, ''].join('\n');
    return validarTexto(texto).avisos.filter((a) => SONS_DEMAIS.test(a));
  };

  assert.equal(avisos(144).length, 1);
  assert.deepEqual(avisos(180), []);
});

test('T24 comp. 2: os avisos de musica do perfil com mixagem nao mandam escrever volume', async (t) => {
  const casos: [string, string[]][] = [
    ['sem a linha de musica', []],
    ['faixa que nao existe', ['musica: arquivo="assets/musicas/sumida.wav"']],
  ];
  for (const [nome, cabecalho] of casos) {
    await t.test(nome, () => {
      const avisos = validarTexto(textoDoRoteiro([{}], cabecalho), PASTA_DADOS_TESTE).avisos.filter((a) => /m[uú]sica/i.test(a));

      assert.equal(avisos.length, 1, avisos.join('\n'));
      assert.doesNotMatch(avisos[0], /volume/i);
    });
  }
});
