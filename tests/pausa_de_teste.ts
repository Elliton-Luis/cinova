// T48: roteiros com pausa, o alinhamento de um áudio único pelo dublê e a linha do tempo pelo caminho do pipeline.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import type { ManifestoProjeto, ModoVozProjeto, TimelineProjeto } from '../engine/contratos.ts';

export type Cena = {
  id: string;
  params?: string;
  segundos?: number;
  sons?: string[];
  palavras?: [string, number, number][]; // palavra, começo e fim em segundos do áudio original
  ate?: number; // fim da cena no alinhamento
};

// O alinhar.py não roda: o dublê grava no cache o alinhamento que o teste escolheu.
let alinhamento = '';
(globalThis as Record<string, unknown>).desviarProcessoDaPausa = (
  real: (...pedido: unknown[]) => unknown, comando: string, args: string[], opcoes?: unknown,
) => {
  if (!args[0]?.endsWith('alinhar.py')) return real(comando, args, opcoes);
  writeFileSync(args.at(-1)!, alinhamento);
  return Promise.resolve({ codigo: 0, saida: '', erro: '' });
};
registerHooks({
  load: (url, contexto, proximo) =>
    url.endsWith('/engine/ambiente/processos.ts')
      ? {
          format: 'module',
          source: `import { executarProcesso as real } from '${url}?real';
            export const executarProcesso = (...pedido) => globalThis.desviarProcessoDaPausa(real, ...pedido);`,
          shortCircuit: true,
        }
      : proximo(url, contexto),
});

const { montarTimelineDoProjeto, mixarTimelineDoProjeto } = await import('../engine/ciclo/timeline_do_projeto.ts');
const { carregarPerfil } = await import('../engine/perfis_loader.ts');
const { interpretarRoteiro } = await import('../engine/roteiro/parser.ts');

export const CABECALHO = ['musica: nenhuma', 'som_do_filme: nao', 'filme_antigo: 0'];

export function texto(cenas: Cena[], cabecalho = CABECALHO, perfil = 'ensaio_escuro', tipo = 'ensaio_frase', params = 'texto="Ideia"'): string {
  const blocos = cenas.map((c) => [
    `== ${c.id} ${tipo} | corte ${c.segundos ?? 3}s | ${params} ${c.params ?? ''}`,
    ...(c.sons ?? []).map((s) => `~ ${s}`),
    ...(c.palavras?.length ? [c.palavras.map(([p]) => p).join(' ')] : []),
  ].join('\n'));
  return ['titulo: Pausa', `perfil: ${perfil}`, 'fps: 24', ...cabecalho, ...blocos, ''].join('\n');
}

const pastaNova = (): string => {
  const pasta = mkdtempSync(path.join(PASTA_DADOS_TESTE, 'pausa_'));
  mkdirSync(path.join(pasta, 'intermediarios'), { recursive: true });
  mkdirSync(path.join(pasta, 'originais'), { recursive: true });
  return pasta;
};

export type Feito = { timeline: TimelineProjeto; pasta: string; mixar: () => Promise<string> };

async function montar(roteiroTexto: string, modo: ModoVozProjeto, pasta: string, perfilId: string): Promise<Feito> {
  const perfil = carregarPerfil(perfilId);
  const roteiro = interpretarRoteiro(roteiroTexto);
  const manifesto = { modo_voz: modo, idioma: 'pt-br', caminhos: { audio_original: 'originais/voz.wav' } } as unknown as ManifestoProjeto;
  const timeline = await montarTimelineDoProjeto(manifesto, roteiro, perfil, pasta);
  const mixar = async () => {
    const wav = path.join(pasta, 'audio_final.wav');
    await mixarTimelineDoProjeto({ ...timeline, sons: [] }, roteiro, perfil, pasta, wav);
    return wav;
  };
  return { timeline, pasta, mixar };
}

export const semVoz = (roteiroTexto: string, perfil = 'ensaio_escuro'): Promise<Feito> =>
  montar(roteiroTexto, 'sem_voz', pastaNova(), perfil);

/** Voz sintética: cada palavra é um tom de frequência própria. */
function gravarPalavras(arquivo: string, cenas: Cena[], segundos: number, hz: number[]): void {
  const palavras = cenas.flatMap((c) => c.palavras ?? []);
  const tons = palavras.map(([, de, ate], i) => `between(t,${de},${ate})*0.3*sin(2*PI*${hz[i % hz.length]}*t)`);
  ffmpeg(['-f', 'lavfi', '-i', `aevalsrc='${tons.join('+')}':s=48000:d=${segundos}`, '-ac', '2', arquivo]);
}

export type Externo = {
  cabecalho?: string[]; perfil?: string; tipo?: string; params?: string; hz?: number[];
  metodo?: string;
  estimadas?: [number, number][][]; // por cena, os tempos que o alinhamento diz, quando erram o áudio
};

/** Projeto de áudio único: grava a voz, entrega o alinhamento e monta a linha do tempo. */
export async function comAudioUnico(cenas: Cena[], segundos: number, o: Externo = {}): Promise<Feito> {
  const pasta = pastaNova();
  gravarPalavras(path.join(pasta, 'originais', 'voz.wav'), cenas, segundos, o.hz ?? [300, 430, 560, 690, 820, 950]);
  let inicio = 0;
  alinhamento = JSON.stringify({
    duracao_s: segundos,
    metodo: o.metodo ?? 'teste',
    cenas: cenas.map((c, i) => {
      const palavras = o.estimadas?.[i] ?? (c.palavras ?? []).map(([, de, ate]) => [de, ate]);
      const fim = i === cenas.length - 1 ? segundos : c.ate!;
      const cena = { id: c.id, inicio_s: inicio, fim_s: fim, fala_inicio_s: palavras[0]?.[0] ?? inicio, fala_fim_s: palavras.at(-1)?.[1] ?? fim, palavras };
      inicio = fim;
      return cena;
    }),
  });
  const perfil = o.perfil ?? 'ensaio_escuro';
  return montar(texto(cenas, o.cabecalho, perfil, o.tipo, o.params), 'externo', pasta, perfil);
}

export const lerArquivo = (arquivo: string): string => readFileSync(arquivo, 'utf-8');
