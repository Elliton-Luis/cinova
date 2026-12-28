export type LugarDoRamo = { x: number; y: number; largura: number; alinhar: 'left' | 'right'; ligacao: string; cartao?: boolean };
type Area = { width: number; height: number };
type Mapa = { centro: { x: number; y: number; largura: number; altura: number }; ramos: LugarDoRamo[] };

// 16:9 com até 2 ramos: um cartão em cada ponta, para o mapa usar a largura da tela.
function posicionarEmCartoes(total: number, area: Area, u: number): Mapa {
  const centro = { largura: 440 * u, altura: 240 * u, x: area.width / 2 - 220 * u, y: area.height / 2 - 120 * u };
  const largura = 540 * u;
  const meio = area.height / 2;
  const ramos = Array.from({ length: total }, (_, i): LugarDoRamo => {
    const x = i === 0 ? 0 : area.width - largura;
    const saida = i === 0 ? centro.x : centro.x + centro.largura;
    return { x, y: meio, largura, alinhar: 'left', cartao: true, ligacao: `M ${saida} ${meio} L ${i === 0 ? largura : x} ${meio}` };
  });
  return { centro, ramos };
}

// 16:9: ramos dos dois lados do centro, na ordem esquerda, direita, esquerda, direita.
function posicionarDeitado(total: number, area: Area, u: number): Mapa {
  const centro = { largura: 400 * u, altura: 220 * u, x: area.width / 2 - 200 * u, y: area.height / 2 - 110 * u };
  const largura = 520 * u;
  const ramos = Array.from({ length: total }, (_, i): LugarDoRamo => {
    const esquerda = i % 2 === 0;
    const noLado = esquerda ? Math.ceil(total / 2) : Math.floor(total / 2);
    const y = noLado === 1 ? area.height * 0.33 : area.height * (i < 2 ? 0.1 : 0.62);
    const borda = esquerda ? largura + 20 * u : area.width - largura - 20 * u;
    const saida = esquerda ? centro.x : centro.x + centro.largura;
    const curva = saida + (esquerda ? -40 : 40) * u;
    return {
      x: esquerda ? 0 : area.width - largura,
      y,
      largura,
      alinhar: esquerda ? 'right' : 'left',
      ligacao: `M ${saida} ${area.height / 2} L ${curva} ${area.height / 2} L ${borda} ${y}`,
    };
  });
  return { centro, ramos };
}

// 9:16: o centro em cima e os ramos em coluna, ligados por um tronco à esquerda.
function posicionarEmPe(total: number, area: Area, u: number): Mapa {
  const centro = { largura: area.width, altura: 190 * u, x: 0, y: 0 };
  const inicio = centro.altura + 80 * u;
  const passo = Math.min(260 * u, (area.height - inicio) / Math.max(1, total));
  const sobra = (area.height - inicio - passo * total) / 2;
  centro.y = sobra;
  const tronco = 50 * u;
  const ramos = Array.from({ length: total }, (_, i): LugarDoRamo => {
    const y = sobra + inicio + passo * i;
    return {
      x: 130 * u,
      y,
      largura: area.width - 130 * u,
      alinhar: 'left',
      ligacao: `M ${tronco} ${sobra + centro.altura} L ${tronco} ${y} L ${110 * u} ${y}`,
    };
  });
  return { centro, ramos };
}

export const posicionarMapa = (total: number, area: Area, u: number, deitado: boolean): Mapa =>
  !deitado ? posicionarEmPe(total, area, u) : total <= 2 ? posicionarEmCartoes(total, area, u) : posicionarDeitado(total, area, u);
