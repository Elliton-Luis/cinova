export function listarChavesNvidia(valor = process.env.NVIDIA_API_KEY): string[] {
  return [...new Set((valor ?? '').split(',').map((parte) => parte.trim()).filter(Boolean))];
}

const CODIGOS_DE_CHAVE_RECUSADA = [401, 402, 403, 429];

// `chamar` sinaliza a recusa com um erro que leva o código HTTP em `status`.
export async function chamarComChavesNvidia<T>(rota: string, chamar: (chave: string) => Promise<T>): Promise<T> {
  const chaves = listarChavesNvidia();
  if (!chaves.length) throw new Error('NVIDIA_API_KEY não configurada.');
  let ultimoCodigo = 0;
  for (const chave of chaves) {
    try {
      return await chamar(chave);
    } catch (e) {
      ultimoCodigo = (e as { status?: number }).status ?? 0;
      if (chaves.length === 1 || !CODIGOS_DE_CHAVE_RECUSADA.includes(ultimoCodigo)) throw e;
    }
  }
  throw new Error(
    `NVIDIA Build: as ${chaves.length} chaves foram recusadas. Última resposta: HTTP ${ultimoCodigo} ao acessar ${rota}.`,
  );
}
