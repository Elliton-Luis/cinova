// Nome do canal e linha de progresso: entram na montagem final, sem refazer os segmentos.
import { writeFileSync } from 'node:fs';
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import { corAss, escaparAss, tempoAss } from '../audio/legendas_ass.ts';
import type { TimelineProjeto } from '../contratos.ts';

export type TrechoDoVideo = { inicio: number; duracao: number }; // em quadros do vídeo inteiro
export type Tela = { largura: number; altura: number };

// Medidas em pixels de um vídeo de 1080 de lado menor. O tamanho do .ass é maior que a letra.
const CANAL = { deitado: { x: 66, y: 42, tamanho: 30 }, em_pe: { x: 60, y: 80, tamanho: 36 } };
const ALTURA_DA_LINHA = 5;
const ESPACO_ENTRE_LETRAS = 0.2; // em partes do tamanho
// Avanço médio de uma maiúscula, em partes do tamanho do .ass.
const LARGURA_DA_MAIUSCULA = 0.56;
// Halo escuro e sem borda: o nome é lido também sobre uma obra clara.
const HALO = '\\3c&H0A0B0C&\\blur5';

// Trechos do vídeo em que as cenas mostram o nome do canal.
function listarTrechosComCanal(tl: TimelineProjeto, trecho: TrechoDoVideo): [number, number][] {
  const trechos: [number, number][] = [];
  for (const c of tl.cenas) {
    if (METADADOS_CENAS[c.tipo]?.sem_nome_do_canal) continue;
    const de = Math.max(0, c.inicio - trecho.inicio);
    const ate = Math.min(trecho.duracao, c.inicio + c.duracao - trecho.inicio);
    if (ate <= de) continue;
    const anterior = trechos[trechos.length - 1];
    if (anterior && anterior[1] === de) anterior[1] = ate;
    else trechos.push([de, ate]);
  }
  return trechos;
}

// Estimativa, em pixels de um vídeo de 1080 de lado menor, para a validação do roteiro.
export function nomeDoCanalCabe(nome: string, largura: number, altura: number): boolean {
  const m = altura > largura ? CANAL.em_pe : CANAL.deitado;
  const inicio = m.x + Math.round(m.tamanho * 0.2) * 4;
  const texto = nome.length * m.tamanho * (LARGURA_DA_MAIUSCULA + ESPACO_ENTRE_LETRAS);
  return inicio + texto + m.x <= (largura * 1080) / Math.min(largura, altura);
}

function desenharCanal(tl: TimelineProjeto, tela: Tela, trecho: TrechoDoVideo): string[] {
  const estilo = tl.sobreposicao?.nome_do_canal;
  if (!estilo || !tl.canal) return [];
  const k = tela.largura / tl.formato.largura;
  const m = tela.altura > tela.largura ? CANAL.em_pe : CANAL.deitado;
  const [x, y, tamanho] = [m.x, m.y, m.tamanho].map((v) => Math.round(v * k));
  const lado = Math.round(tamanho * 0.2);
  const losango = `m ${lado} 0 l ${lado * 2} ${lado} ${lado} ${lado * 2} 0 ${lado}`;
  const nome = escaparAss(tl.canal.toLocaleUpperCase('pt-BR'));
  return listarTrechosComCanal(tl, trecho).flatMap(([de, ate]) => {
    const tempo = `${tempoAss(de / tl.formato.fps)},${tempoAss(ate / tl.formato.fps)}`;
    return [
      `Dialogue: 1,${tempo},Canal,,0,0,0,,{\\an4\\pos(${x},${y})\\bord${lado / 2}${HALO}\\shad0\\1c${corAss(estilo.cor_do_marcador)}&\\p1}${losango}{\\p0}`,
      `Dialogue: 1,${tempo},Nome,,0,0,0,,{\\an4\\pos(${x + lado * 4},${y})${HALO}\\fs${tamanho}\\fsp${(tamanho * ESPACO_ENTRE_LETRAS).toFixed(1)}\\1c${corAss(estilo.cor)}&}${nome}`,
    ];
  });
}

function desenharProgresso(tl: TimelineProjeto, tela: Tela, trecho: TrechoDoVideo): string[] {
  const estilo = tl.sobreposicao?.linha_de_progresso;
  if (!estilo) return [];
  const k = tela.largura / tl.formato.largura;
  const altura = Math.max(2, Math.round(ALTURA_DA_LINHA * k));
  const barra = `m 0 0 l ${tela.largura} 0 ${tela.largura} ${altura} 0 ${altura}`;
  const escala = (quadro: number) => ((100 * quadro) / tl.duracao).toFixed(3);
  const tempo = `${tempoAss(0)},${tempoAss(trecho.duracao / tl.formato.fps)}`;
  const comum = `\\an7\\pos(0,0)\\bord0\\shad0\\1c${corAss(estilo.cor)}&`;
  const andar = `\\fscx${escala(trecho.inicio)}\\t(0,${Math.round((trecho.duracao / tl.formato.fps) * 1000)},\\fscx${escala(trecho.inicio + trecho.duracao)})`;
  return [
    `Dialogue: 0,${tempo},Canal,,0,0,0,,{${comum}\\1a&HD8&\\p1}${barra}{\\p0}`,
    `Dialogue: 1,${tempo},Canal,,0,0,0,,{${comum}${andar}\\p1}${barra}{\\p0}`,
  ];
}

// Devolve false quando o vídeo não tem nada a sobrepor.
export function gerarCamadasAss(tl: TimelineProjeto, saidaAss: string, tela: Tela, trecho: TrechoDoVideo): boolean {
  const dialogos = [...desenharProgresso(tl, tela, trecho), ...desenharCanal(tl, tela, trecho)];
  if (!dialogos.length) return false;
  const fonte = tl.legenda.fonte;
  const cabecalho = `[Script Info]
ScriptType: v4.00+
PlayResX: ${tela.largura}
PlayResY: ${tela.altura}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Canal,${fonte},30,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,7,0,0,0,1
Style: Nome,${fonte},30,&H00FFFFFF,&H00FFFFFF,&H000A0B0C,&H000A0B0C,-1,0,0,0,100,100,0,0,1,${Math.round(tela.largura / 200)},0,7,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
  writeFileSync(saidaAss, cabecalho + dialogos.join('\n') + '\n', 'utf-8');
  return true;
}
