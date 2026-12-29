// T24, Cuidados: o que refaz o áudio e o que refaz a imagem.
import { PASTA_DADOS_TESTE, SEM_SOM_DO_FILME, amostras, ensaio, ffmpeg, textoDoRoteiro } from './ensaio_som_de_teste.ts';
import { ler, orquestrador, pastaDe, rendersPedidos, mudarManifesto } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { DIR_PERFIS } from '../engine/caminhos.ts';
import { reavaliarVideoFinal } from '../engine/ciclo/qualidade_do_projeto.ts';
import { calcularHashAudio, hashTexto } from '../engine/ciclo/timeline_do_projeto.ts';
import type { ManifestoProjeto, PerfilVideo, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { hashSegmentoCena } from '../engine/render/renderizador.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { caminhoRelativoFonteCena } from '../perfis/catalogo_cenas.ts';

const semVoz = (texto: string, perfil: PerfilVideo): TimelineProjeto =>
  montarTimelineProjeto(interpretarRoteiro(texto), perfil, { modo: 'sem_voz' }, (n) => n);
const hashDaCena = (tl: TimelineProjeto) => hashSegmentoCena(tl, tl.cenas[0], 1, 'base', PASTA_DADOS_TESTE);

test('T24 Cuidados: sons=nenhum nao muda o hash da imagem da cena', async (t) => {
  for (const tipo of ['ensaio_frase', 'ensaio_imagem_texto', 'ensaio_dueto']) {
    await t.test(tipo, () => {
      const hash = (extra: string) => hashDaCena(semVoz(textoDoRoteiro([{ tipo, params: `texto="Ideia"${extra}` }]), ensaio()));

      assert.equal(hash(' sons=nenhum'), hash(''));
    });
  }
});

test('T24 Cuidados: a cena sem sons=nenhum mantem o hash de um projeto antigo', () => {
  const texto = 'titulo: H\nperfil: colagem_editorial\n== c1 colagem_duelo | corte 4s | topo_titulo="DOLAR"\n';
  // Sem legenda, o segmento não assina falas nem a tira de papel.
  const tl = { ...semVoz(texto, carregarPerfil('colagem_editorial')), legendas: false };
  const c = tl.cenas[0];
  // A fórmula do segmento, copiada de antes da task.
  const payload = JSON.stringify({
    v: '2d_jpeg100_crf0_v1', escala: 1, formato: tl.formato, tema: tl.tema, vinheta: tl.vinheta, legenda: null,
    falasCena: null,
    cena: { id: c.id, primeira: true, duracao: c.duracao, tipo: c.tipo, transicao: c.transicao, params: c.params },
    assinaturaMidia: '',
  });
  const codigo = readFileSync(path.join(DIR_PERFIS, caminhoRelativoFonteCena(c.tipo)), 'utf-8');

  assert.equal(hashDaCena(tl), createHash('sha1').update(payload).update('base').update(codigo).digest('hex').slice(0, 10));
});

function hashDoAudio(perfil: PerfilVideo, imagem: string): { hash: string; texto: string } {
  const texto = textoDoRoteiro([{ tipo: 'ensaio_imagem_texto', params: 'titulo="Ler"' }], ['musica: nenhuma'], perfil.id);
  const roteiro = interpretarRoteiro(texto);
  if (imagem) roteiro.cenas[0].params.imagem = imagem;
  const manifesto = { modo_voz: 'sem_voz', caminhos: {} } as unknown as ManifestoProjeto;
  return { hash: calcularHashAudio(texto, roteiro, manifesto, perfil, PASTA_DADOS_TESTE), texto };
}

test('T24 Cuidados: a imagem que aparece muda o hash do audio do ensaio', () => {
  assert.notEqual(hashDoAudio(ensaio(), 'originais/a.jpg').hash, hashDoAudio(ensaio(), '').hash);
});

test('T24 Cuidados: outro perfil mantem o hash do audio de antes, com ou sem imagem', () => {
  const perfil = carregarPerfil('documentario_escuro');
  for (const imagem of ['', 'originais/a.jpg']) {
    const { hash, texto } = hashDoAudio(perfil, imagem);

    // A fórmula de antes da task, para vídeo sem voz e sem fala.
    assert.equal(hash, hashTexto(`${texto}|sem_voz|sem_arq|${JSON.stringify(perfil)}`), imagem);
  }
});

test('T24 Cuidados: o audio e refeito quando a imagem da cena aparece ou some', async () => {
  mkdirSync(path.join(PASTA_DADOS_TESTE, 'assets', 'sons'), { recursive: true });
  const roteiro = textoDoRoteiro([{ tipo: 'ensaio_imagem_texto', segundos: 3, params: 'titulo="Ler"' }], SEM_SOM_DO_FILME);
  const criado = await orquestrador.criarProjeto({ roteiroTexto: roteiro, modoVoz: 'sem_voz', autoAvancarPrevia: false });
  mkdirSync(path.join(pastaDe(criado), 'originais'), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', 'color=red:s=64x48', '-frames:v', '1', path.join(pastaDe(criado), 'originais', 'a.jpg')]);
  const previa = async () => {
    rendersPedidos.length = 0;
    await orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'previa' });
    return amostras(path.join(pastaDe(criado), 'audio_final.wav')).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  };
  assert.equal(await previa(), 0);

  mudarManifesto(criado, (m) => { m.imagens_por_cena = { c0: { caminho: 'originais/a.jpg' } }; });
  assert.ok((await previa()) > 0.01, 'a imagem apareceu e o áudio continua sem o som dela');

  mudarManifesto(criado, (m) => { delete m.imagens_por_cena; });
  assert.equal(await previa(), 0, 'a imagem sumiu e o áudio continua com o som dela');
});

test('T24 Cuidados: reavaliar o video final com imagem que nao existe usa o audio da producao', async () => {
  const cena = { tipo: 'ensaio_imagem_texto', segundos: 3, params: 'titulo="Ler" imagem="originais/sumida.jpg"' };
  const roteiro = textoDoRoteiro([cena], SEM_SOM_DO_FILME)
    .replace('titulo: Som', 'titulo: Sumida');
  const criado = await orquestrador.criarProjeto({ roteiroTexto: roteiro, modoVoz: 'sem_voz', autoAvancarPrevia: false });
  await orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'final' });
  const wav = path.join(pastaDe(criado), 'audio_final.wav');
  const pico = () => amostras(wav).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.equal(pico(), 0, 'a produção tocou o som de uma imagem que não existe');
  const mixadoEm = statSync(wav).mtimeMs;

  await reavaliarVideoFinal(ler(criado.id));

  assert.equal(pico(), 0, 'a reavaliação ganhou o som da imagem');
  assert.equal(statSync(wav).mtimeMs, mixadoEm, 'a reavaliação mixou de novo');
});
