// T12, item 20: todo vídeo do ensaio tem música de fundo. O Remotion é um dublê; o FFmpeg mixa de verdade.
import { ffmpeg, orquestrador, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { DIR_ASSETS } from '../engine/caminhos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

const MUSICA = 'musica: arquivo="assets/musicas/trilha.wav" volume=0.2';
const roteiro = (perfil: string, cena: string, musica = '') =>
  `titulo: M ${perfil}${musica && ' com musica'}\nperfil: ${perfil}\nfps: 12\n${musica}\n${cena}\n`;
const ENSAIO = '== a ensaio_frase | 3s | texto="Ideia"';
mkdirSync(path.join(DIR_ASSETS, 'musicas'), { recursive: true });
ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=300:sample_rate=48000', '-t', '4', '-ac', '2',
  path.join(DIR_ASSETS, 'musicas/trilha.wav')]);

function avisosDeMusica(texto: string, perfil = carregarPerfil(interpretarRoteiro(texto).perfil)): string[] {
  const r = validarRoteiroContraPerfil(interpretarRoteiro(texto), perfil, 'sem_voz');
  assert.deepEqual(r.erros.filter((e) => /m[uú]sica/i.test(e)), [], 'falta de música não é erro');
  return r.avisos.filter((a) => /m[uú]sica/i.test(a));
}

test('T12 item 20: validar avisa o ensaio sem musica, e nao avisa com musica', () => {
  assert.equal(avisosDeMusica(roteiro('ensaio_escuro', ENSAIO)).length, 1);
  assert.deepEqual(avisosDeMusica(roteiro('ensaio_escuro', ENSAIO, MUSICA)), []);
});

test('T12 item 20: o aviso vem do perfil.json, nao do nome do perfil', () => {
  const copia = { ...carregarPerfil('ensaio_escuro'), id: 'outro_nome' };

  assert.equal(avisosDeMusica(roteiro('ensaio_escuro', ENSAIO), copia).length, 1);
});

test('T12 item 20: os outros perfis nao ganham aviso de musica', () => {
  const outros: [string, string][] = [
    ['arquivo_historico', 'doc_citacao'], ['colagem_editorial', 'colagem_jornal'],
    ['documentario_escuro', 'doc_citacao'], ['minimalista_dados', 'doc_citacao'],
  ];
  for (const [perfil, tipo] of outros) {
    assert.deepEqual(avisosDeMusica(roteiro(perfil, `== a ${tipo} | 3s | texto="Ideia"`)), [], perfil);
  }
});

/** O maior volume do áudio final do projeto, em dB. O silêncio fica perto de -90. */
async function volume(texto: string): Promise<number> {
  // Mede a música: o som do filme esconderia a diferença.
  const semFilme = texto.replace('fps: 12\n', 'fps: 12\nsom_do_filme: nao\n');
  const criado = await orquestrador.criarProjeto({ roteiroTexto: semFilme, modoVoz: 'sem_voz', autoAvancarPrevia: false });
  const depois = await orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'previa' });
  const wav = path.join(pastaDe(depois), 'audio_final.wav');
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf-8' });
  const medida = /max_volume: (-?[\d.]+) dB/.exec(r.stderr)?.[1];
  assert.ok(medida, r.stderr);
  return Number(medida);
}

test('T12 item 20: o ensaio sem voz toca a musica', async () => {
  const [com, sem] = [await volume(roteiro('ensaio_escuro', ENSAIO, MUSICA)), await volume(roteiro('ensaio_escuro', ENSAIO))];

  assert.ok(com > -50 && com > sem + 15, `com música ${com} dB; sem música ${sem} dB`);
});

test('T12 item 20: o REGRAS.md ensina a escolher e a escrever a faixa', () => {
  const regras = readFileSync(new URL('../perfis/ensaio_escuro/REGRAS.md', import.meta.url), 'utf-8');
  // T24: a engine calcula o volume, e a linha do REGRAS.md não o traz.
  const linha = /musica: arquivo="[^"\n]+"/.exec(regras)?.[0];

  assert.match(regras, /assets\/indice\.json/);
  assert.match(regras, /\btags?\b/i);
  assert.ok(linha, 'sem o exemplo da linha musica: arquivo="..."');
  assert.ok(interpretarRoteiro(roteiro('ensaio_escuro', ENSAIO, linha)).musica, 'a linha do exemplo não pede música');
});

test('T12 item 20: musica: nenhuma sai sem musica, sem aviso e sem procurar arquivo, em todos os perfis', async () => {
  const casos: [string, string][] = [
    ['ensaio_escuro', 'ensaio_frase'], ['arquivo_historico', 'doc_citacao'], ['colagem_editorial', 'colagem_jornal'],
    ['documentario_escuro', 'doc_citacao'], ['minimalista_dados', 'doc_citacao'],
  ];
  for (const [perfil, tipo] of casos) {
    const texto = roteiro(perfil, `== a ${tipo} | 3s | texto="Ideia"`, 'musica: nenhuma');
    assert.equal(interpretarRoteiro(texto).musica, undefined, perfil);
    assert.deepEqual(avisosDeMusica(texto), [], perfil);
  }

  const texto = roteiro('ensaio_escuro', ENSAIO, 'musica: nenhuma').replace('titulo: M', 'titulo: Silencio');
  const criado = await orquestrador.criarProjeto({ roteiroTexto: texto, modoVoz: 'sem_voz', autoAvancarPrevia: false });
  const depois = await orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'previa' });
  const itens = (depois.qualidade?.itens ?? []).map((i) => i.mensagem);

  assert.deepEqual(itens.filter((m) => /"nenhuma"|nenhuma\.(wav|mp3)|m[uú]sica.*n[ãa]o (foi )?encontrad/i.test(m)), []);
});
