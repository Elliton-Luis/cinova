// T49: os efeitos do vivo_quadro e o que cada um pede, escritos como o contrato diz. Sem navegador.
export const RECORTE = 'recorte="figura.png"';
export const FUNDO = 'fundo_limpo="fundo.png"';

/** Nome do efeito e os parâmetros que ele pede, além da imagem. */
export const NOVOS: Record<string, string[]> = {
  poeira: [RECORTE, FUNDO],
  fogo: [FUNDO],
  lanterna: [],
  engrenagem: ['area="0.5,0.5,0.3"'],
  esboco: [],
  multidao: [RECORTE, FUNDO],
};
export const TODOS: Record<string, string[]> = {
  ...NOVOS,
  quebra: ['area="0.3,0.3;0.7,0.3;0.5,0.7"', FUNDO],
  chao_cai: ['area="0.6"', RECORTE],
};
export const nomeDoParametro = (p: string): string => p.split('=')[0];
export const comEfeito = (nome: string, extra = ''): string => `imagem="obra.png" efeito=${nome} ${TODOS[nome].join(' ')} ${extra}`;
