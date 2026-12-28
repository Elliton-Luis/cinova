// Movimento da obra em cada cena: duas cenas seguidas nunca têm o mesmo.
export const MOVIMENTOS = ['aproximar', 'esquerda', 'afastar', 'direita'] as const;
export type Movimento = (typeof MOVIMENTOS)[number] | 'nenhum';

const pedido = (params: Record<string, unknown> | undefined): Movimento | undefined =>
  [...MOVIMENTOS, 'nenhum' as const].find((m) => m === params?.movimento);

export function resolverMovimentos(paramsDasCenas: Record<string, unknown>[]): Movimento[] {
  const resolvidos: Movimento[] = [];
  paramsDasCenas.forEach((params, i) => {
    const vizinhos = [resolvidos[i - 1], pedido(paramsDasCenas[i + 1])];
    const automatico = MOVIMENTOS.map((_, k) => MOVIMENTOS[(i + k) % MOVIMENTOS.length]).find((m) => !vizinhos.includes(m));
    resolvidos.push(pedido(params) ?? automatico!);
  });
  return resolvidos;
}
