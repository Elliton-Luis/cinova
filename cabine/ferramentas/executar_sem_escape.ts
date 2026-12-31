import { setImmediate as esperarUmaVolta } from 'node:timers/promises';
import type { Contexto, Entrada, Ferramenta, Retorno } from './tipos.ts';

// A volta a mais deixa o Node relatar uma rejeição sem `await` enquanto o ouvinte ainda existe.
async function chamar(ferramenta: Ferramenta, entrada: Entrada, contexto: Contexto): Promise<Retorno> {
  try {
    return await ferramenta.executar(entrada, contexto);
  } finally {
    await esperarUmaVolta();
  }
}

// Um erro fora da Promise de `executar` derruba o processo e mostra a mensagem. Aqui ele vira rejeição.
export async function executarSemEscape(ferramenta: Ferramenta, entrada: Entrada, contexto: Contexto): Promise<Retorno> {
  let rejeitar: (falha: unknown) => void = () => {};
  const escape = new Promise<never>((_, reject) => {
    rejeitar = reject;
  });
  let escapou = false;
  const ouvir = (falha: unknown) => {
    escapou = true;
    rejeitar(falha);
  };
  process.on('uncaughtException', ouvir);
  try {
    return await Promise.race([chamar(ferramenta, entrada, contexto), escape]);
  } finally {
    // Depois de um escape o ouvinte fica: ele engole os erros seguintes, que também podem ter segredo.
    if (!escapou) process.removeListener('uncaughtException', ouvir);
  }
}
