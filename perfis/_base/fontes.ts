import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { esperarNovaTentativa, TENTATIVAS_DE_MIDIA, usePararSemMidia } from './midia.ts';

const FONTES_OFL: { familia: string; arquivo: string; peso?: string; stretch?: string; estilo?: 'italic' }[] = [
  { familia: 'ArchivoDoc', arquivo: 'Archivo-Variable.ttf', peso: '100 900', stretch: '62% 125%' },
  { familia: 'ArchivoColagem', arquivo: 'Archivo-Variable.ttf', peso: '100 900', stretch: '62% 125%' },
  { familia: 'DMSerifDoc', arquivo: 'DMSerifDisplay-Regular.ttf', peso: '400' },
  { familia: 'DMSerifColagem', arquivo: 'DMSerifDisplay-Regular.ttf', peso: '400' },
  { familia: 'BarlowDoc', arquivo: 'BarlowCondensed-ExtraBold.ttf', peso: '800' },
  { familia: 'OswaldDoc', arquivo: 'Oswald-Variable.ttf', peso: '200 700' },
  { familia: 'CinzelDoc', arquivo: 'Cinzel-Variable.ttf', peso: '400 900' },
  { familia: 'EBGaramondDoc', arquivo: 'EBGaramond-Variable.ttf', peso: '400 800' },
  { familia: 'SpecialEliteDoc', arquivo: 'SpecialElite-Regular.ttf', peso: '400' },
  { familia: 'SpecialEliteColagem', arquivo: 'SpecialElite-Regular.ttf', peso: '400' },
  { familia: 'CourierPrimeDoc', arquivo: 'CourierPrime-Bold.ttf', peso: '700' },
  { familia: 'IBMPlexMonoDoc', arquivo: 'IBMPlexMono-Bold.ttf', peso: '700' },
  { familia: 'PlexMonoColagem', arquivo: 'IBMPlexMono-Bold.ttf', peso: '700' },
  { familia: 'CormorantEnsaio', arquivo: 'CormorantGaramond-Variable.ttf', peso: '300 700' },
  { familia: 'InterEnsaio', arquivo: 'Inter-Variable.ttf', peso: '100 900' },
  { familia: 'BebasEnsaio', arquivo: 'BebasNeue-Regular.ttf', peso: '400' },
  { familia: 'PlexMonoEnsaio', arquivo: 'IBMPlexMono-Regular.ttf', peso: '400' },
  { familia: 'GelasioEnsaio', arquivo: 'Gelasio-Variable.ttf', peso: '400 700' },
  { familia: 'GelasioEnsaio', arquivo: 'Gelasio-Italic-Variable.ttf', peso: '400 700', estilo: 'italic' },
];

let promessaFontes: Promise<void> | null = null;

type Fonte = (typeof FONTES_OFL)[number];

// Um FontFace que falhou não carrega de novo: cada tentativa cria outro.
async function carregarFonte(f: Fonte, tentativa = 1): Promise<void> {
  const face = new FontFace(f.familia, `url(${staticFile(`fontes/${f.arquivo}`)})`, {
    style: f.estilo ?? 'normal',
    weight: f.peso ?? '400',
    ...(f.stretch ? { stretch: f.stretch } : {}),
  });
  try {
    document.fonts.add(await face.load());
  } catch {
    if (tentativa >= TENTATIVAS_DE_MIDIA) throw new Error(f.arquivo);
    await esperarNovaTentativa(tentativa);
    await carregarFonte(f, tentativa + 1);
  }
}

export function carregarFontesPerfis(): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  promessaFontes ??= Promise.all(FONTES_OFL.map((f) => carregarFonte(f))).then(() => undefined);
  return promessaFontes;
}

export function useFontesPerfis(): void {
  const [handle] = useState(() => delayRender('fontes-ofl-perfis'));
  const parar = usePararSemMidia();
  useEffect(() => {
    carregarFontesPerfis()
      .then(() => continueRender(handle))
      .catch((erro: Error) => parar('a fonte', erro.message));
  }, [handle, parar]);
}
