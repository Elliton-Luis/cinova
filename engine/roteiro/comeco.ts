// Avisos sobre o começo do vídeo: a primeira fala e a primeira cena prendem quem assiste.
import type { PerfilVideo, RoteiroParsed } from '../contratos.ts';

const IDIOMA_DOS_AVISOS = 'pt-br';
const PRIMEIRA_CENA_MAXIMA_S = 10;
const ABERTURAS_FRACAS = ['olá', 'oi', 'bem-vindo', 'bem-vinda', 'bem-vindos', 'bem-vindas', 'neste vídeo', 'hoje eu vou', 'meu nome é'];

function acharAberturaFraca(fala: string): string | undefined {
  const limpa = fala.toLocaleLowerCase(IDIOMA_DOS_AVISOS).replace(/^[^\p{L}\p{N}]+/u, '');
  return ABERTURAS_FRACAS.find((a) => limpa.startsWith(a) && !/^[\p{L}\p{N}]/u.test(limpa.slice(a.length)));
}

export function listarAvisosDoComeco(
  roteiro: RoteiroParsed,
  perfil: PerfilVideo,
  idioma: string,
  duracaoDaPrimeiraCena_s: number,
): string[] {
  if (!perfil.avisa_comeco || idioma !== IDIOMA_DOS_AVISOS) return [];
  const avisos: string[] = [];
  const primeiraFala = roteiro.cenas.flatMap((c) => c.falas)[0]?.texto ?? '';
  const abertura = acharAberturaFraca(primeiraFala);
  if (abertura) avisos.push(`Começo fraco: a primeira fala abre com "${abertura}". Comece pelo assunto.`);
  if (duracaoDaPrimeiraCena_s > PRIMEIRA_CENA_MAXIMA_S) {
    avisos.push(`Começo fraco: a primeira cena dura ${duracaoDaPrimeiraCena_s.toFixed(1)} s (máximo ${PRIMEIRA_CENA_MAXIMA_S} s).`);
  }
  return avisos;
}
