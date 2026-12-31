// Uma ferramenta lança esta falha quando conhece o motivo e a correção.
// Outra exceção vira `falha_interna`, sem a mensagem original, que pode conter um segredo.
export class FalhaDaFerramenta extends Error {
  readonly codigo: string;
  readonly como_corrigir: string;

  constructor(codigo: string, motivo: string, comoCorrigir: string) {
    super(motivo);
    this.codigo = codigo;
    this.como_corrigir = comoCorrigir;
  }
}
