// Bloco de linhas grandes, usado por risco e carimbo: cada linha cabe na largura e o bloco, na altura.
import { comSombra, escrever, espelhar, maiusculas, MARGEM, medir, type Medida, type Quadro } from './pincel.ts';

export type Linha = { texto: string; tamanho: number; cor: string };
export type LinhaPosta = { x: number; base: number; medida: Medida };

const VAO = 26;
const LARGURA_DO_BLOCO = 520;
const TOPO = 58;
const FUNDO = 668;

// " / " manda. Sem ele, duas ou mais palavras viram duas linhas de tamanho parecido.
export function quebrar(texto: string, sozinha = false): string[] {
  const marcadas = texto.split(' / ').map((l) => l.trim()).filter(Boolean);
  const palavras = texto.split(/\s+/);
  if (marcadas.length > 1 || sozinha || palavras.length < 2) return marcadas;
  const cortes = palavras.slice(1).map((_, i) => [palavras.slice(0, i + 1).join(' '), palavras.slice(i + 1).join(' ')]);
  return cortes.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0];
}

export function escreverLinhas(quadro: Quadro, linhas: Linha[]): LinhaPosta[] {
  const familia = quadro.dados.fontes.forte;
  const medirComTeto = (tetos: number[]) =>
    linhas.map((l, i) => medir(maiusculas(l.texto), familia, LARGURA_DO_BLOCO, Infinity, tetos[i]));
  const somar = (medidas: Medida[]) => medidas.reduce((s, m) => s + m.subida + m.descida, VAO * (medidas.length - 1));
  const inteiras = medirComTeto(linhas.map((l) => l.tamanho));
  const sobra = (FUNDO - TOPO) / somar(inteiras);
  const medidas = sobra < 1 ? medirComTeto(inteiras.map((m) => m.tamanho * sobra)) : inteiras;
  let y = TOPO + Math.max(0, (FUNDO - TOPO - somar(medidas)) / 2);
  return medidas.map((medida, i) => {
    const base = y + medida.subida;
    y = base + medida.descida + VAO;
    const x = espelhar(quadro, MARGEM, medida.largura);
    comSombra(quadro.pincel, () => escrever(quadro.pincel, maiusculas(linhas[i].texto), medida, x, base, linhas[i].cor));
    return { x, base, medida };
  });
}
