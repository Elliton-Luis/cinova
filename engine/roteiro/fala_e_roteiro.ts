// Compara a transcrição da fala com as falas do roteiro, na ordem das palavras. Nunca corrige nada.
import type { CenaRoteiro } from '../contratos.ts';
import { listasDoIdioma } from './listas_da_fala.ts';
import { FIM_DE_FRASE, lerTermos, type Termo, type TextoEmTermos } from './termos_da_fala.ts';

const PALAVRAS_SEGUIDAS_PARA_AVISO = 3;
const PALAVRAS_DE_CONTEXTO = 3;
// Só desempata: entre dois alinhamentos iguais, a negação e o número ficam casados.
const PESO_COMUM = 1000;
const PESO_CRITICO = 1001;

export type DiferencaDaFala = {
  gravidade: 'erro' | 'aviso';
  cena: string;
  trecho_da_transcricao: string;
  trecho_do_roteiro: string;
};

type Lacuna = { falaDe: number; falaAte: number; roteiroDe: number; roteiroAte: number };

function pontuarSufixos(fala: Termo[], roteiro: Termo[]): Int32Array[] {
  const pontos = Array.from({ length: fala.length + 1 }, () => new Int32Array(roteiro.length + 1));
  for (let i = fala.length - 1; i >= 0; i--) {
    const peso = fala[i].negacao || fala[i].numero ? PESO_CRITICO : PESO_COMUM;
    for (let j = roteiro.length - 1; j >= 0; j--) {
      const casado = fala[i].chave === roteiro[j].chave ? pontos[i + 1][j + 1] + peso : 0;
      pontos[i][j] = Math.max(casado, pontos[i + 1][j], pontos[i][j + 1]);
    }
  }
  return pontos;
}

// Cada lacuna é o que fica entre dois trechos iguais; os fins são exclusivos.
function listarLacunas(fala: Termo[], roteiro: Termo[]): Lacuna[] {
  const pontos = pontuarSufixos(fala, roteiro);
  const lacunas: Lacuna[] = [];
  let [i, j, falaDe, roteiroDe] = [0, 0, 0, 0];
  const fechar = (): void => {
    if (i > falaDe || j > roteiroDe) lacunas.push({ falaDe, falaAte: i, roteiroDe, roteiroAte: j });
  };
  while (i < fala.length && j < roteiro.length) {
    const peso = fala[i].negacao || fala[i].numero ? PESO_CRITICO : PESO_COMUM;
    if (fala[i].chave === roteiro[j].chave && pontos[i][j] === pontos[i + 1][j + 1] + peso) {
      fechar();
      [i, j] = [i + 1, j + 1];
      [falaDe, roteiroDe] = [i, j];
    } else if (pontos[i][j] === pontos[i + 1][j]) i++;
    else j++;
  }
  [i, j] = [fala.length, roteiro.length];
  fechar();
  return lacunas;
}

function classificar(faltam: Termo[], sobram: Termo[]): DiferencaDaFala['gravidade'] | null {
  if ([...faltam, ...sobram].some((t) => t.negacao || t.numero)) return 'erro';
  return Math.max(faltam.length, sobram.length) >= PALAVRAS_SEGUIDAS_PARA_AVISO ? 'aviso' : null;
}

function recortar({ originais, termos }: TextoEmTermos, de: number, ate: number): string {
  return ate > de ? originais.slice(termos[de].de, termos[ate - 1].ate + 1).join(' ') : '';
}

const fechaFrase = ({ originais, termos }: TextoEmTermos, i: number): boolean =>
  FIM_DE_FRASE.test(originais[termos[i]?.ate] ?? '');

// Palavra que falta entre duas cenas é da seguinte, salvo se for ela que fecha a frase anterior.
function escolherCena(fala: TextoEmTermos, roteiro: TextoEmTermos, l: Lacuna): string {
  const sobra = l.roteiroAte > l.roteiroDe ? roteiro.termos[l.roteiroDe] : undefined;
  const anterior = roteiro.termos[l.roteiroDe - 1];
  const seguinte = roteiro.termos[l.roteiroDe];
  const fechaAAnterior = fechaFrase(fala, l.falaAte - 1) && !fechaFrase(fala, l.falaDe - 1);
  return (sobra ?? (fechaAAnterior ? (anterior ?? seguinte) : (seguinte ?? anterior)))?.cena ?? '';
}

// O contexto fica dentro da cena, nos dois textos.
function montarDiferenca(fala: TextoEmTermos, roteiro: TextoEmTermos, l: Lacuna, cena: string) {
  const daCena = (i: number): boolean => roteiro.termos[i]?.cena === cena;
  let [antes, depois] = [0, 0];
  while (antes < PALAVRAS_DE_CONTEXTO && daCena(l.roteiroDe - antes - 1)) antes++;
  while (depois < PALAVRAS_DE_CONTEXTO && daCena(l.roteiroAte + depois)) depois++;
  let [de, ate] = [l.roteiroDe - antes, l.roteiroAte + depois];
  while (de < ate && !daCena(de)) de++;
  while (ate > de && !daCena(ate - 1)) ate--;
  return {
    cena,
    trecho_da_transcricao: recortar(fala, Math.max(0, l.falaDe - antes), Math.min(fala.termos.length, l.falaAte + depois)),
    trecho_do_roteiro: recortar(roteiro, de, ate),
  };
}

export function compararFalaComRoteiro(transcricao: string, cenas: CenaRoteiro[], idioma: string): DiferencaDaFala[] {
  const listas = listasDoIdioma(idioma);
  const fala = lerTermos([{ cena: '', texto: transcricao }], listas, idioma);
  const roteiro = lerTermos(
    cenas.flatMap((c) => c.falas.map((f) => ({ cena: c.id, texto: f.texto }))),
    listas,
    idioma,
  );
  return listarLacunas(fala.termos, roteiro.termos).flatMap((l) => {
    const gravidade = classificar(fala.termos.slice(l.falaDe, l.falaAte), roteiro.termos.slice(l.roteiroDe, l.roteiroAte));
    if (!gravidade) return [];
    const cena = escolherCena(fala, roteiro, l) || (cenas[0]?.id ?? '');
    return [{ gravidade, ...montarDiferenca(fala, roteiro, l, cena) }];
  });
}

export const descreverDiferenca = (d: DiferencaDaFala): string =>
  `Fala × roteiro, cena "${d.cena}": transcrição "${d.trecho_da_transcricao}"; roteiro "${d.trecho_do_roteiro}"; ` +
  `correção: troque o trecho do roteiro por "${d.trecho_da_transcricao}".`;
