// Gravura e diagrama quase brancos estouram a tela cheia. A medida é feita na própria imagem.
const LADO_DA_AMOSTRA = 24;

const LUZ_DE_GRAVURA = 0.45;
const COR_DE_GRAVURA = 0.06;

// Clara e sem cor: gravura ou diagrama. Uma pintura clara tem cor e fica como é.
export function ehQuaseBranca(imagem: HTMLImageElement): boolean {
  const tela = document.createElement('canvas');
  tela.width = tela.height = LADO_DA_AMOSTRA;
  const contexto = tela.getContext('2d');
  if (!contexto) return false;
  contexto.drawImage(imagem, 0, 0, LADO_DA_AMOSTRA, LADO_DA_AMOSTRA);
  const { data } = contexto.getImageData(0, 0, LADO_DA_AMOSTRA, LADO_DA_AMOSTRA);
  let luz = 0;
  let cor = 0;
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    luz += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    cor += Math.max(r, g, b) - Math.min(r, g, b);
  }
  const total = (data.length / 4) * 255;
  return luz / total > LUZ_DE_GRAVURA && cor / total < COR_DE_GRAVURA;
}
