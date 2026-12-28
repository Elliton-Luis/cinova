// O que cada cena do ensaio mostra para ler e quando, e os `quando_` que ela lê.
import type { LeituraDaCena, TextoNaTela } from '../../engine/roteiro/comeco_vazio.ts';
import { ultimaEntradaParaLer } from '../../engine/roteiro/tempo_de_leitura.ts';
import { quadroMandado, type PalavraDaCena, type TempoDaCena } from '../../engine/roteiro/tempo_dos_elementos.ts';
import { txt } from '../_base/leitura_de_params.ts';
import { lerEventos, lerRamos } from './cenas/parametros.ts';
import { ehCitacaoDita } from './cenas/tempos_da_frase.ts';
import {
  ATRASO_DO_ITEM_DO_MAPA,
  ATRASO_DO_SIGNIFICADO,
  destaqueSolto,
  entradaDoDestaqueSolto,
  entradasDaDefinicao,
  entradasDaImagem,
  entradasDaImagemTexto,
  entradasDaLinhaDoTempo,
  entradasDoEncerramento,
  entradasDoMapa,
  temposDaComparacao,
  temposDaFrase,
  temposDoDueto,
} from './cenas/tempos_das_cenas.ts';
import { lerTextosDaImagem, temTextoAoLadoDaObra } from './cenas/textos_da_imagem.ts';

type Params = Record<string, unknown>;
export type Leitura = (params: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) => LeituraDaCena;
export type QuandosLidos = (params: Params, ditas: PalavraDaCena[]) => readonly string[];

const listar = (textos: [string, number][]): TextoNaTela[] =>
  textos.filter(([texto]) => texto.trim()).map(([texto, em]) => ({ texto, em }));

const semObra = (textos: TextoNaTela[]): LeituraDaCena => ({ textos, emObra: null, ladoReservado: false });

type Entrada = [chave: string, em: number];

// O título pedido para depois do último quadro em que os dois ainda são lidos, e que entrou antes, junto com ele.
function acharAdiantado(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena, [titulo, emTitulo]: Entrada, [apoio, emApoio]: Entrada): string[] {
  const pedido = quadroMandado(txt(p, `quando_${titulo}`), palavras);
  if (pedido === null || !txt(p, titulo) || !txt(p, apoio) || emTitulo !== emApoio) return [];
  const semApoio = Math.min(pedido, ultimaEntradaParaLer(txt(p, titulo), tempo));
  return semApoio > ultimaEntradaParaLer(`${txt(p, titulo)} ${txt(p, apoio)}`, tempo) && emTitulo < semApoio ? [titulo] : [];
}

export const leituraDaFrase: Leitura = (p, palavras, tempo) => {
  const t = temposDaFrase(p, palavras, tempo);
  const frase: TextoNaTela[] = t.frase.length
    ? [{ texto: txt(p, 'texto'), em: t.frase.at(-1)!.inicio, segueAFala: ehCitacaoDita(p, palavras) }]
    : [];
  const rotulos = listar([[txt(p, 'chapeu'), t.emChapeu], [txt(p, 'resposta'), t.emResposta], [txt(p, 'termo'), t.emTermo], [txt(p, 'significado'), t.emTermo]]);
  return {
    textos: [...frase, ...rotulos],
    novidades: [...t.frase.map((w) => w.inicio), ...(t.risco ? [t.risco.em] : [])],
    emObra: txt(p, 'imagem').trim() ? 0 : null,
    ladoReservado: false,
  };
};

export const leituraDaImagem: Leitura = (p, palavras, tempo) => {
  const entradas = entradasDaImagem(p, palavras, tempo);
  const t = lerTextosDaImagem(p, entradas);
  const linhas = [t.titulo, t.apoio, t.chapeu, t.carimbo].map((l): [string, number] => [l.conteudo, l.em]);
  const textos = listar([...linhas, [t.termo, t.emTermo], [t.significado, t.emTermo]]);
  const obra = Boolean(txt(p, 'imagem').trim());
  const titulosAdiantados = acharAdiantado(p, palavras, tempo, ['titulo', entradas[2]], ['texto', entradas[3]]);
  return { textos, titulosAdiantados, emObra: obra ? entradas[0] : null, ladoReservado: temTextoAoLadoDaObra(p) };
};

export const leituraDaImagemTexto: Leitura = (p, palavras, tempo) => {
  const [emImagem, emChapeu, emTitulo, emTexto, emTermo, emMarca, emCarimbo] = entradasDaImagemTexto(p, palavras, tempo);
  const textos = listar([
    [txt(p, 'chapeu'), emChapeu], [txt(p, 'titulo'), emTitulo], [txt(p, 'texto'), emTexto],
    [txt(p, 'termo'), emTermo], [txt(p, 'significado'), emTermo], [txt(p, 'carimbo'), emCarimbo],
    [destaqueSolto(p), entradaDoDestaqueSolto(p, palavras, tempo, emTitulo)],
  ]);
  const obra = Boolean(txt(p, 'imagem').trim());
  const novidades = txt(p, 'marca').toLowerCase() === 'x' ? [emMarca] : [];
  const titulosAdiantados = acharAdiantado(p, palavras, tempo, ['titulo', emTitulo], ['texto', emTexto]);
  return { textos, novidades, titulosAdiantados, emObra: obra ? emImagem : null, ladoReservado: obra };
};

export const leituraDaDefinicao: Leitura = (p, palavras, tempo) => {
  const [emImagem, emChapeu, emTermo, emTexto] = entradasDaDefinicao(p, palavras, tempo);
  const doTermo: [string, number][] = [[txt(p, 'termo'), emTermo], [txt(p, 'origem'), emTermo], [txt(p, 'significado'), emTermo + ATRASO_DO_SIGNIFICADO]];
  const textos = listar([[txt(p, 'chapeu'), emChapeu], ...doTermo, [txt(p, 'texto'), emTexto]]);
  const obra = Boolean(txt(p, 'imagem').trim());
  const caixa: [number, number] | undefined = txt(p, 'chapeu') ? [emChapeu, emTermo] : undefined;
  const titulosAdiantados = acharAdiantado(p, palavras, tempo, ['termo', emTermo], ['texto', emTexto]);
  return { textos, titulosAdiantados, emObra: obra ? emImagem : null, ladoReservado: obra, caixa };
};

export const leituraDaComparacao: Leitura = (p, palavras, tempo) => {
  const { entradas, emFoco } = temposDaComparacao(p, palavras, tempo);
  const textos = listar(['esq_titulo', 'esq_texto', 'dir_titulo', 'dir_texto', 'carimbo'].map((k, i) => [txt(p, k), entradas[i]]));
  const titulosAdiantados = ['esq', 'dir'].flatMap((lado, i) =>
    acharAdiantado(p, palavras, tempo, [`${lado}_titulo`, entradas[2 * i]], [`${lado}_texto`, entradas[2 * i + 1]]));
  return { ...semObra(textos), titulosAdiantados, novidades: txt(p, 'foco') ? [emFoco] : [] };
};

export const leituraDoDueto: Leitura = (p, palavras, tempo) => {
  const t = temposDoDueto(p, palavras, tempo);
  const ate = t.cresce ?? undefined;
  const dosLados = listar([[txt(p, 'esq_texto'), t.emEsqTexto], [txt(p, 'dir_texto'), t.emDirTexto]]).map((l) => ({ ...l, ate }));
  const finais = t.cresce === null ? [] : listar([[txt(p, 'final_titulo'), t.emTitulo], [txt(p, 'final_texto'), t.emTexto]]);
  const obra = Boolean(txt(p, 'esq_imagem') || txt(p, 'dir_imagem'));
  const novidades = t.cresce === null ? [] : [t.cresce];
  const titulosAdiantados = acharAdiantado(p, palavras, tempo, ['final_titulo', t.emTitulo], ['final_texto', t.emTexto]);
  return { textos: [...dosLados, ...finais], novidades, titulosAdiantados, emObra: obra ? t.emEsquerda : null, ladoReservado: false };
};

export const leituraDoMapa: Leitura = (p, palavras, tempo) => {
  const [emCentro, ...emRamos] = entradasDoMapa(p, palavras, tempo);
  const ramos = lerRamos(txt(p, 'ramos')).flatMap((r, i) => [r.titulo, ...r.itens].map((texto, k): [string, number] => [texto, emRamos[i] + ATRASO_DO_ITEM_DO_MAPA * k]));
  return semObra(listar([[txt(p, 'centro'), emCentro], ...ramos]));
};

export const leituraDaLinhaDoTempo: Leitura = (p, palavras, tempo) => {
  const [emTitulo, emSubtitulo, ...emEventos] = entradasDaLinhaDoTempo(p, palavras, tempo);
  const eventos = lerEventos(txt(p, 'eventos')).flatMap((e, i): [string, number][] => [[e.data, emEventos[i]], [e.texto, emEventos[i]]]);
  const titulosAdiantados = acharAdiantado(p, palavras, tempo, ['titulo', emTitulo], ['subtitulo', emSubtitulo]);
  return { ...semObra(listar([[txt(p, 'titulo'), emTitulo], [txt(p, 'subtitulo'), emSubtitulo], ...eventos])), titulosAdiantados };
};

export const leituraDoEncerramento: Leitura = (p, palavras, tempo) => {
  const [emMarca, emTitulo] = entradasDoEncerramento(p, palavras, tempo);
  return { textos: listar([[txt(p, 'titulo'), emTitulo]]), emObra: txt(p, 'imagem').trim() ? emMarca : null, ladoReservado: false };
};

const sempre = (...chaves: string[]): QuandosLidos => () => chaves;

export const quandosDaFrase: QuandosLidos = (p, ditas) => [
  'chapeu', 'termo', 'resposta', 'risco',
  ...(ehCitacaoDita(p, ditas) ? [] : ['texto']),
];
export const quandosDaComparacao = sempre('esq_titulo', 'esq_texto', 'dir_titulo', 'dir_texto', 'carimbo', 'foco');
export const quandosDoDueto = sempre('esq_imagem', 'esq_texto', 'dir_texto', 'final_titulo', 'final_texto', 'cresce');
export const quandosDaImagem = sempre('imagem', 'chapeu', 'titulo', 'texto', 'faixa', 'termo', 'carimbo');
export const quandosDaDefinicao = sempre('imagem', 'chapeu', 'termo', 'texto');
export const quandosDoMapa = sempre('centro', 'ramos');
export const quandosDaLinhaDoTempo = sempre('titulo', 'subtitulo', 'eventos');
export const quandosDoEncerramento = sempre('imagem', 'titulo');
export const quandosDaImagemTexto: QuandosLidos = (p) => [
  'imagem', 'chapeu', 'titulo', 'texto', 'termo', 'marca', 'marca_some', 'carimbo',
  ...(destaqueSolto(p) ? ['destaque'] : []),
];
