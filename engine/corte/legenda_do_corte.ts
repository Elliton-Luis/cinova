import { corAss, tempoAss } from '../audio/legendas_ass.ts';
import { calcularTamanhoQueCabe, contarLetrasNaTela, limparTexto } from './texto_na_tela.ts';
import {
  ALTURA_DO_CORTE,
  emQuadros,
  LARGURA_DO_CORTE,
  QUADROS_POR_SEGUNDO,
  type EstiloDoCorte,
  type PalavraDoCorte,
} from './tipos.ts';
import { disporTitulo } from './titulo_do_corte.ts';

const SEGURA_A_ULTIMA_S = 0.4;
const CRESCIMENTO_MS = 70;
const CENTESIMOS = 100;
const MINIMO_DE_QUADROS = 2;

type Pedido = { grupos: PalavraDoCorte[][]; titulo: string; duracao_s: number; estilo: EstiloDoCorte };

// Arredonda para baixo: o texto entra no quadro dele, e não no seguinte.
const tempoDoQuadro = (quadro: number): string =>
  tempoAss(Math.floor((quadro * CENTESIMOS) / QUADROS_POR_SEGUNDO) / CENTESIMOS);

function escreverEvento(estilo: 'Titulo' | 'Legenda', de: number, ate: number, y: number, texto: string): string {
  const camada = estilo === 'Titulo' ? 3 : 2;
  const posicao = `{\\an5\\pos(${LARGURA_DO_CORTE / 2},${y})}`;
  return `Dialogue: ${camada},${tempoDoQuadro(de)},${tempoDoQuadro(ate)},${estilo},,0,0,0,,${posicao}${texto}`;
}

function escreverTitulo({ titulo, duracao_s, estilo }: Pedido): string {
  const { linhas, tamanho } = disporTitulo(titulo, estilo.titulo.tamanho);
  const { cores, y } = estilo.titulo;
  const texto = linhas
    .map((linha, i) => `{\\fs${tamanho}\\1c${corAss(cores[i % cores.length]!)}&}${linha.toLocaleUpperCase('pt-BR')}`)
    .join('\\N');
  return escreverEvento('Titulo', 0, emQuadros(duracao_s), y, texto);
}

// Pessoas 1 a 4, na ordem em que falam no corte, têm cor própria; as demais, o destaque.
function escolherCores({ grupos, estilo }: Pedido): (pessoa: number | null) => string {
  const ordem = [...new Set(grupos.flat().map((p) => p.pessoa).filter((p) => p !== null))];
  return (pessoa) => estilo.cores_das_pessoas[ordem.indexOf(pessoa as number)] ?? estilo.legenda.destaque;
}

function realcar(palavras: string[], falada: number, cor: string, { legenda }: EstiloDoCorte): string {
  const escala = legenda.escala_do_destaque;
  const abre = `{\\1c${corAss(cor)}&\\t(0,${CRESCIMENTO_MS},\\fscx${escala}\\fscy${escala})}`;
  const fecha = `{\\1c${corAss(legenda.cor)}&\\fscx100\\fscy100}`;
  return palavras.map((p, i) => (i === falada ? `${abre}${p}${fecha}` : p)).join(' ');
}

// Cada palavra acende por pelo menos 2 quadros, sem dois eventos juntos, mesmo com tempos iguais.
function marcarComecos({ grupos, duracao_s }: Pedido): number[] {
  const comecos = grupos.flat().map((p) => emQuadros(p.de));
  for (let i = 1; i < comecos.length; i++) comecos[i] = Math.max(comecos[i]!, comecos[i - 1]! + MINIMO_DE_QUADROS);
  let limite = emQuadros(duracao_s);
  for (let i = comecos.length - 1; i >= 0; i--) {
    limite = Math.max(0, Math.min(comecos[i]!, limite - MINIMO_DE_QUADROS));
    comecos[i] = limite;
  }
  return comecos;
}

// O grupo acaba um pouco depois da última palavra, ou quando o seguinte começa.
function escreverGrupo(
  grupo: PalavraDoCorte[],
  { comecos, seguinte }: { comecos: number[]; seguinte: number },
  estilo: EstiloDoCorte,
  corDa: (pessoa: number | null) => string,
): string[] {
  const palavras = grupo.map((p) => limparTexto(p.texto).replace(/[,.]+$/, '').toLocaleUpperCase('pt-BR'));
  const { tamanho, escala_do_destaque, y } = estilo.legenda;
  const letras = contarLetrasNaTela(palavras.join(' '));
  const cabe = calcularTamanhoQueCabe(Math.max(1, letras), tamanho, escala_do_destaque / 100);
  const fim = Math.max(comecos.at(-1)! + MINIMO_DE_QUADROS, emQuadros(grupo.at(-1)!.ate + SEGURA_A_ULTIMA_S));

  return grupo.map((palavra, i) => {
    const ate = comecos[i + 1] ?? Math.min(seguinte, fim);
    const texto = `{\\fs${cabe}}${realcar(palavras, i, corDa(palavra.pessoa), estilo)}`;
    return escreverEvento('Legenda', comecos[i]!, ate, y, texto);
  });
}

function escreverFalas(pedido: Pedido): string[] {
  const { grupos, duracao_s, estilo } = pedido;
  const corDa = escolherCores(pedido);
  const comecos = marcarComecos(pedido);
  let primeira = 0;
  return grupos.flatMap((grupo) => {
    const depois = primeira + grupo.length;
    const tempos = { comecos: comecos.slice(primeira, depois), seguinte: comecos[depois] ?? emQuadros(duracao_s) };
    primeira = depois;
    return escreverGrupo(grupo, tempos, estilo, corDa);
  });
}

function escreverCabecalho(estilo: EstiloDoCorte): string {
  const contorno = corAss(estilo.cor_do_contorno);
  const linha = (nome: string, { tamanho, contorno: borda, sombra }: EstiloDoCorte['titulo' | 'legenda']) =>
    `Style: ${nome},${estilo.fonte},${tamanho},${corAss(estilo.legenda.cor)},${corAss(estilo.legenda.cor)},${contorno},&H80000000,0,0,0,0,100,100,0,0,1,${borda},${sombra},5,40,40,40,1`;
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${LARGURA_DO_CORTE}
PlayResY: ${ALTURA_DO_CORTE}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
${linha('Titulo', estilo.titulo)}
${linha('Legenda', estilo.legenda)}

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
}

// Os tempos dos grupos e a duração já são os do vídeo cortado.
export function escreverLegenda(pedido: Pedido): string {
  return `${escreverCabecalho(pedido.estilo)}${[escreverTitulo(pedido), ...escreverFalas(pedido)].join('\n')}\n`;
}
