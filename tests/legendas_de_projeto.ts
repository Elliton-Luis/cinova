// Um projeto com áudio externo até o MP4 final (Remotion dublê), e a leitura do .srt e da legenda gravada.
import { ffmpeg, orquestrador, PASTA_DADOS_TESTE, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ManifestoProjeto } from '../engine/contratos.ts';

/** `inicios`: o segundo, dentro da cena, em que o áudio diz cada palavra. Sem ele, a fala ocupa 3 s iguais. */
export type CenaFalada = { fala: string; tipo?: string; params?: string; inicios?: number[] };

const SEGUNDOS = 4;

/** Alinhamento no cache que o motor lê: cada fala ocupa 3 s, sem rodar o alinhador. */
function gravarAlinhamento(pasta: string, audio: string, cenasFaladas: CenaFalada[]): void {
  const falas = cenasFaladas.map((c) => c.fala);
  const pedido = falas.map((texto, i) => ({ id: `c${i}`, texto, duracao_min: SEGUNDOS }));
  const hash = createHash('sha1').update(readFileSync(audio)).update(JSON.stringify(pedido)).digest('hex').slice(0, 12);
  const cenas = falas.map((fala, i) => {
    const [palavras, comeco] = [fala.split(' '), i * SEGUNDOS];
    const inicios = cenasFaladas[i].inicios ?? palavras.map((_, k) => 0.5 + (3 * k) / palavras.length);
    const tempos = inicios.map((s, k) => [comeco + s, comeco + Math.min(inicios[k + 1] ?? 3.5, s + 3 / palavras.length)]);
    return {
      id: `c${i}`, inicio_s: comeco, fim_s: comeco + SEGUNDOS,
      fala_inicio_s: tempos[0][0], fala_fim_s: tempos[tempos.length - 1][1], palavras: tempos,
    };
  });
  mkdirSync(path.join(pasta, 'intermediarios'), { recursive: true });
  writeFileSync(
    path.join(pasta, 'intermediarios', `alinhamento_${hash}.json`),
    JSON.stringify({ duracao_s: falas.length * SEGUNDOS, metodo: 'mms_fa', cenas }),
  );
}

export async function produzirFinal(
  titulo: string, cenas: CenaFalada[], legendas = true, perfil = 'ensaio_escuro', formato = '16:9',
): Promise<ManifestoProjeto> {
  const projeto = await orquestrador.criarProjeto({
    roteiroTexto: [
      `titulo: ${titulo}`, `perfil: ${perfil}`, `formato: ${formato}`, 'fps: 12', `legendas: ${legendas}`,
      ...cenas.flatMap((c, i) => [
        `== c${i} ${c.tipo ?? 'ensaio_frase'} | ${SEGUNDOS}s | ${c.params ?? 'texto="Ideia"'}`, `narrador: ${c.fala}`,
      ]),
    ].join('\n'),
    modoVoz: 'externo', consumirInput: false,
  });
  const audio = path.join(pastaDe(projeto), 'originais', 'voz.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=300:sample_rate=48000', '-t', String(cenas.length * SEGUNDOS), audio]);
  orquestrador.anexarAudioAoProjeto(projeto.id, audio);
  gravarAlinhamento(pastaDe(projeto), audio, cenas);
  return orquestrador.avancarOuRetomarProjeto(projeto.id, { ateEtapa: 'final' });
}

export const emSegundos = (hora: string): number =>
  hora.replace(',', '.').split(':').reduce((total, parte) => total * 60 + Number(parte), 0);
export const limpar = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function lerSrt(m: ManifestoProjeto) {
  const mp4 = path.join(PASTA_DADOS_TESTE, String(m.caminhos.output_final_mp4));
  const srt = mp4.replace(/\.mp4$/, '.srt');
  assert.ok(existsSync(mp4) && existsSync(srt), `falta o .srt ao lado de ${mp4}`);
  const texto = readFileSync(srt, 'utf-8').replace(/\r\n/g, '\n').trim();
  const blocos = texto.split(/\n{2,}/).map((bloco) => {
    const [, tempos, ...linhas] = bloco.split('\n');
    const [inicio, fim] = tempos.split(' --> ').map(emSegundos);
    return { inicio, fim, linhas };
  });
  return { texto, blocos };
}

export function dialogosDaLegenda(ass: string) {
  return [...readFileSync(ass, 'utf-8').matchAll(/^Dialogue: \d+,([\d:.]+),([\d:.]+),[^\n]*$/gm)]
    .map((m) => ({ inicio: emSegundos(m[1]), fim: emSegundos(m[2]), linha: m[0] }));
}

export const assDe = (m: ManifestoProjeto): string => path.join(pastaDe(m), 'intermediarios', 'legendas.ass');

/** O que um diálogo mostra: sem as marcas e sem o trecho com alfa total (escondido). */
function visivel(linha: string): string {
  const texto = linha.split(',').slice(9).join(',');
  let [escondido, saida] = [false, ''];
  for (const [, marcas, trecho] of texto.matchAll(/(?:\{([^}]*)\})?([^{]*)/g)) {
    for (const [, alfa] of (marcas ?? '').matchAll(/\\(?:1a|alpha)&H([0-9A-Fa-f]{2})&/g)) escondido = alfa.toUpperCase() === 'FF';
    if (/\\r(?![a-z])/.test(marcas ?? '')) escondido = false;
    if (!escondido) saida += trecho;
  }
  return saida.replace(/\\[Nnh]/g, ' ');
}

/** As palavras que a legenda gravada mostra em algum momento entre os dois tempos. */
export function palavrasGravadas(m: ManifestoProjeto, de = 0, ate = Infinity): string[] {
  const ass = assDe(m);
  if (!existsSync(ass)) return [];
  const textos = dialogosDaLegenda(ass).filter((d) => d.fim > de + 0.05 && d.inicio < ate - 0.05)
    .map((d) => limpar(visivel(d.linha)));
  return textos.join(' ').split(' ').filter(Boolean);
}
