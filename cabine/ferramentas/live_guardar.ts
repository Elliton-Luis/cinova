import path from 'node:path';
import { FalhaDeExtracao } from '../../engine/audio/bruto/falha_de_extracao.ts';
import { guardarLive, type Guarda } from '../../engine/live/guardar.ts';
import { ensinarACorrigir } from './como_corrigir_a_extracao.ts';
import { FalhaDaFerramenta } from './falha.ts';
import { traduzirFalhaDaLive } from './falhas_da_live.ts';
import type { Entrada, Ferramenta, Retorno } from './tipos.ts';

function pedirODono({ pasta, ficha }: Guarda): string {
  const original = path.join(pasta, ficha.original);
  return 'sem_dono: pergunte ao usuário de quem é a live. Depois grave com: '
    + `npm run -s cli -- live-guardar --arquivo="${original}" --dono="<nome>"`;
}

function listarAvisos(guarda: Guarda): string[] {
  const { ficha, repetido, ja_na_pasta, origem_nao_apagada } = guarda;
  return [
    ...(ficha.dono ? [] : [pedirODono(guarda)]),
    ...(repetido && !ja_na_pasta ? ['arquivo_sobrando: a live já estava guardada; o arquivo em input/lives/ não foi apagado.'] : []),
    ...(origem_nao_apagada ? ['origem_nao_apagada: a live está guardada, mas o arquivo ficou em input/lives/.'] : []),
  ];
}

function montarRetorno(guarda: Guarda): Retorno {
  const { pasta, nome, ficha, repetido } = guarda;
  const { id, original, dono, marca, duracao_s, largura, altura, fps } = ficha;
  return {
    resultado: {
      live: nome,
      pasta,
      id,
      original: path.join(pasta, original),
      dono,
      marca,
      duracao_s,
      largura,
      altura,
      fps,
      ...(repetido ? { repetido } : {}),
    },
    avisos: listarAvisos(guarda),
    proximo: `npm run -s cli -- audio-extrair --live="${nome}"`,
  };
}

async function executar(entrada: Entrada): Promise<Retorno> {
  const arquivo = entrada.arquivo as string;
  try {
    return montarRetorno(await guardarLive({
      arquivo,
      nome: entrada.nome as string | undefined,
      dono: entrada.dono as string | undefined,
      marca: entrada.marca as string | undefined,
    }));
  } catch (falha) {
    if (!(falha instanceof FalhaDeExtracao)) throw traduzirFalhaDaLive(falha);
    throw new FalhaDaFerramenta(falha.codigo, falha.message, ensinarACorrigir(falha.codigo, arquivo));
  }
}

export const liveGuardar: Ferramenta = {
  nome: 'live-guardar',
  descricao: 'Move o vídeo de uma live, de input/lives/ para uma pasta só dela em lives/.',
  parametros: [
    { nome: 'arquivo', tipo: 'arquivo', obrigatorio: true, descricao: 'O vídeo em input/lives/, ou o original de uma live já guardada.' },
    { nome: 'nome', tipo: 'texto', descricao: 'Nome curto da live. Sem ele, vale o nome do arquivo.' },
    { nome: 'dono', tipo: 'texto', descricao: 'De quem é a live.' },
    { nome: 'marca', tipo: 'texto', descricao: 'Pasta de marcas/ com a identidade do canal.' },
  ],
  exemplo: 'npm run -s cli -- live-guardar --arquivo=input/lives/live.mp4 --dono="<nome>"',
  gasta: false,
  executar,
};
