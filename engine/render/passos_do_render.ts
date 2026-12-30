// Limite de espera de cada passo do render. O prazo também mantém o processo vivo enquanto o passo não responde.
const PRAZOS_MS = {
  'empacotar os arquivos do vídeo': 300_000,
  // Longo: uma rede lenta ainda termina. O Remotion pode esperar sem fim a trava de outro download.
  'baixar o navegador': 1_800_000,
  'abrir o navegador': 60_000,
  // Maiores que os 120 s do Remotion: o erro dele, mais claro, chega primeiro.
  'escolher a composição': 150_000,
  'renderizar o quadro': 150_000,
  'renderizar o trecho': 600_000,
};

export type PassoDoRender = keyof typeof PRAZOS_MS;

export class PassoParado extends Error {
  readonly passo: PassoDoRender;
  constructor(passo: PassoDoRender, prazoMs: number) {
    super(`O render parou no passo "${passo}": sem resposta em ${Math.round(prazoMs / 1000)} s.`);
    this.passo = passo;
  }
}

/** Falha com PassoParado se a operação não terminar no prazo. `HS_PRAZO_DO_PASSO_MS` troca todos os prazos. */
export async function esperarPasso<T>(passo: PassoDoRender, operacao: Promise<T>): Promise<T> {
  const prazoMs = Number(process.env.HS_PRAZO_DO_PASSO_MS) || PRAZOS_MS[passo];
  let prazo: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      operacao,
      new Promise<never>((_, falhar) => {
        prazo = setTimeout(() => falhar(new PassoParado(passo, prazoMs)), prazoMs);
      }),
    ]);
  } finally {
    clearTimeout(prazo);
  }
}
