// Legenda em frases, numa caixa: o arquivo .ass que vai no vídeo e o .srt que sai ao lado.
import { writeFileSync } from 'node:fs';
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { ConfigLegendaPerfil, TimelineProjeto } from '../contratos.ts';
import { corAss, escaparAss, tempoAss } from './legendas_ass.ts';
import { montarTrechosDeLegenda, type TrechoDeLegenda } from './trechos_de_legenda.ts';

const LETRAS_POR_LINHA = { deitado: 52, em_pe: 34 };
// Distância da base do vídeo, em pixels de um vídeo de 1080 de lado menor.
const MARGEM_DE_BAIXO = { deitado: 46, em_pe: 330 };
const AUMENTO_EM_PE = 1.25;
const OPACIDADE_DA_CAIXA = 0x30;

// Cenas com `citacao=true`: o que já está no texto grande não se repete na legenda gravada.
function listarTextosCitados(tl: TimelineProjeto): Map<string, string> {
  const citadas = tl.cenas.filter((c) => String(c.params.citacao) === 'true' || METADADOS_CENAS[c.tipo]?.texto_grande_dispensa_legenda);
  return new Map(
    citadas.map((c) => [c.id, (METADADOS_CENAS[c.tipo]?.parametros_do_texto_grande ?? []).map((k) => String(c.params[k] ?? '')).join(' ')]),
  );
}

export function listarTrechosDoVideo(tl: TimelineProjeto, textosCitados?: Map<string, string>): TrechoDeLegenda[] {
  const emPe = tl.formato.altura > tl.formato.largura;
  return montarTrechosDeLegenda(tl.falas, tl.formato.fps, emPe ? LETRAS_POR_LINHA.em_pe : LETRAS_POR_LINHA.deitado, textosCitados);
}

function montarCabecalho(cfg: ConfigLegendaPerfil, largura: number, altura: number, k: number): string {
  const emPe = altura > largura;
  const tamanho = Math.round((cfg.tamanho || 42) * (emPe ? AUMENTO_EM_PE : 1) * k);
  const margem = Math.round((emPe ? MARGEM_DE_BAIXO.em_pe : MARGEM_DE_BAIXO.deitado) * k);
  const caixa = corAss('#0C0B0A', OPACIDADE_DA_CAIXA);
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${largura}
PlayResY: ${altura}
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Base,${cfg.fonte},${tamanho},${corAss(cfg.cor)},${corAss(cfg.cor)},${caixa},${caixa},0,0,0,0,100,100,0,0,4,0,${Math.round(14 * k)},2,40,40,${margem},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;
}

export function gerarAssEmFrases(tl: TimelineProjeto, saidaAss: string, largura: number, altura: number): void {
  const dialogos = listarTrechosDoVideo(tl, listarTextosCitados(tl)).map(
    (t) => `Dialogue: 0,${tempoAss(t.inicio_s)},${tempoAss(t.fim_s)},Base,,0,0,0,,${t.linhas.map(escaparAss).join('\\N')}`,
  );
  writeFileSync(saidaAss, montarCabecalho(tl.legenda, largura, altura, largura / tl.formato.largura) + dialogos.join('\n') + '\n', 'utf-8');
}

const tempoSrt = (segundos: number): string => {
  const ms = Math.max(0, Math.round(segundos * 1000));
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${dois(Math.floor(ms / 3600000))}:${dois(Math.floor(ms / 60000) % 60)}:${dois(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
};

export function gerarSrt(tl: TimelineProjeto, saidaSrt: string, trechos = listarTrechosDoVideo(tl)): void {
  // Nenhum bloco passa do fim do vídeo.
  const fimDoVideo = tl.duracao ? tl.duracao / tl.formato.fps : Infinity;
  const blocos = trechos.map(
    (t, i) => `${i + 1}\n${tempoSrt(t.inicio_s)} --> ${tempoSrt(Math.min(t.fim_s, fimDoVideo))}\n${t.linhas.join('\n')}\n`,
  );
  writeFileSync(saidaSrt, blocos.join('\n'), 'utf-8');
}
