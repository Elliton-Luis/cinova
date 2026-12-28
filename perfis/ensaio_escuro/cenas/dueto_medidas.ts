// Onde ficam as imagens e os textos do dueto, e a caixa da imagem que cresce.
export type Caixa = { left: number; top: number; width: number; height: number };
type Tela = { u: number; deitado: boolean; area: Caixa };

export function medirDueto({ u, deitado, area }: Tela) {
  const vao = (deitado ? 80 : 40) * u;
  const alturaDoTexto = (deitado ? 150 : 140) * u;
  const respiro = (deitado ? 24 : 16) * u;
  const largura = deitado ? (area.width - vao) / 2 : area.width;
  const bloco = deitado ? area.height : (area.height - vao) / 2;
  const lados = [0, 1].map((i) => {
    const left = area.left + (deitado ? i * (largura + vao) : 0);
    const top = area.top + (deitado ? 0 : i * (bloco + vao));
    const imagem: Caixa = { left, top, width: largura, height: bloco - alturaDoTexto - respiro };
    const texto: Caixa = { left, top: top + imagem.height + respiro, width: largura, height: alturaDoTexto };
    return { imagem, texto };
  });
  return { esquerdo: lados[0], direito: lados[1] };
}

export const entreCaixas = (de: Caixa, para: Caixa, parte: number): Caixa => ({
  left: de.left + (para.left - de.left) * parte,
  top: de.top + (para.top - de.top) * parte,
  width: de.width + (para.width - de.width) * parte,
  height: de.height + (para.height - de.height) * parte,
});
