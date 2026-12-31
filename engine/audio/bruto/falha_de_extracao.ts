export type CodigoDaExtracao = 'sem_som' | 'arquivo_invalido' | 'trecho_invalido' | 'tempo_quebrado';

export class FalhaDeExtracao extends Error {
  readonly codigo: CodigoDaExtracao;

  constructor(codigo: CodigoDaExtracao, motivo: string) {
    super(motivo);
    this.codigo = codigo;
  }
}
