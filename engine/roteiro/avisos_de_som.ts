// Avisos sobre os sons: palavra que a fala não tem e efeitos demais.
import { RITMO_PADRAO } from '../audio/timeline.ts';
import { listarSonsDaTimeline, type CenaComSom } from '../audio/sons_da_timeline.ts';
import type { CenaRoteiro, PerfilVideo, RoteiroParsed } from '../contratos.ts';
import { camposDeImagem, lerImagemDaCena } from '../midia/imagens_das_cenas.ts';
import { planejarSelosDoRoteiro } from '../midia/logos.ts';
import { dividirPalavras } from './palavras.ts';
import { colocarSelos } from './selos.ts';
import { quadroMandado } from './tempo_dos_elementos.ts';

const PALAVRAS_POR_SEGUNDO = 2.4;

const palavrasDaFala = (cena: CenaRoteiro): string[] => cena.falas.flatMap((f) => dividirPalavras(f.texto));

export function listarAvisosDePalavraDoSom(cena: CenaRoteiro): string[] {
  // Sem tempo de fala ainda, só vale saber se a palavra está no texto.
  const palavras = palavrasDaFala(cena).map((texto) => ({ texto, inicio: 0, fim: 0 }));
  return cena.sons
    .filter((s) => s.quando && quadroMandado(s.quando, palavras) === null)
    .map((s) => `Cena "${cena.id}": a fala não tem a palavra "${s.quando}" do som "${s.som}". Ele toca no começo da cena.`);
}

// Antes da busca, a imagem pedida conta como presente.
function contarImagensPedidas(cena: CenaRoteiro): CenaRoteiro {
  const pedidas = camposDeImagem(cena.tipo)
    .map((campo) => [campo, lerImagemDaCena(cena, campo) || lerImagemDaCena(cena, campo.replace(/imagem$/, 'busca_imagem'))])
    .filter(([, valor]) => valor);
  return { ...cena, params: { ...cena.params, ...Object.fromEntries(pedidas) } };
}

// Antes do áudio, a duração de cada cena sai do número de palavras.
function estimarCenas(roteiro: RoteiroParsed, perfil: PerfilVideo): CenaComSom[] {
  const { fps } = roteiro.formato;
  const selos = planejarSelosDoRoteiro(roteiro, perfil).porCena;
  let inicio = 0;
  return roteiro.cenas.map(contarImagensPedidas).map((cena, i) => {
    const fala = palavrasDaFala(cena).length / PALAVRAS_POR_SEGUNDO;
    const segundos = Math.max(cena.duracao_min ?? 0, fala) || RITMO_PADRAO.cenaSemFalaPadraoS;
    const duracao = Math.round(segundos * fps);
    const timeline = { id: cena.id, tipo: cena.tipo, transicao: 'corte' as const, params: cena.params, inicio, duracao };
    inicio += duracao;
    colocarSelos(timeline, selos[i], [], roteiro.formato);
    return { roteiro: cena, timeline, duracaoDaFala: duracao, tempo: { duracao, fps, semSegurar: i === 0 }, atraso: 0 };
  });
}

export function avisoDeEfeitosDemais(roteiro: RoteiroParsed, perfil: PerfilVideo): string | null {
  const maximo = perfil.mixagem?.efeitos_max_por_minuto;
  const cenas = estimarCenas(roteiro, perfil);
  const ultima = cenas.at(-1)?.timeline;
  if (!maximo || !ultima) return null;
  const { fps } = roteiro.formato;
  const sons = listarSonsDaTimeline(cenas, [], { fps, perfil, resolverSom: (nome) => nome });
  const porMinuto = (sons.length * 60 * fps) / (ultima.inicio + ultima.duracao);
  if (porMinuto <= maximo) return null;
  return `O roteiro tem cerca de ${Math.round(porMinuto)} efeitos sonoros por minuto (máximo recomendado: ${maximo}). Tire sons "~" ou use sons=nenhum em algumas cenas.`;
}
