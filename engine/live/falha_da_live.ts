export type CodigoDaLive =
  | 'live_invalida'
  | 'original_sumiu'
  | 'fora_de_input'
  | 'arquivo_em_uso'
  | 'arquivo_invalido'
  | 'marca_invalida';

export class FalhaDaLive extends Error {
  readonly codigo: CodigoDaLive;

  constructor(codigo: CodigoDaLive, motivo: string) {
    super(motivo);
    this.codigo = codigo;
  }
}
