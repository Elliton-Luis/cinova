import { createContext, type CSSProperties } from 'react';
import { useVideoConfig } from 'remotion';
import { useLegendas } from './params.ts';

// O que a cena muda no conteúdo para dar lugar a um selo.
export const ContextoEspacoDoSelo = createContext<CSSProperties>({});

// Há um selo no lugar padrão: a cena tira o carimbo do caminho dele.
export const ContextoComSelo = createContext(false);

// Área útil. Com legenda, a parte de baixo fica livre; sem ela, o conteúdo fica no centro da tela.
export function useTela() {
  const { width, height } = useVideoConfig();
  const legendas = useLegendas();
  const deitado = width > height;
  const u = Math.min(width, height) / 1080;
  const [lado, topo, base] = deitado
    ? [110, 100, legendas ? 200 : 60]
    : [70, legendas ? 200 : 150, legendas ? 560 : 150];
  const area = { left: lado * u, top: topo * u, width: width - 2 * lado * u, height: height - (topo + base) * u };
  // Menor letra: `minimo` para o texto, `pequeno` para rótulo e crédito.
  const [minimo, pequeno] = deitado ? [30 * u, 24 * u] : [36 * u, 28 * u];
  return { u, deitado, legendas, largura: width, altura: height, area, minimo, pequeno };
}
