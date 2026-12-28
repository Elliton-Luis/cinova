// Divide um retângulo em cacos (células de Voronoi): cada ponto fica com o que está mais perto dele.
export type Ponto = { x: number; y: number };
export type Caco = { centro: Ponto; contorno: Ponto[] };

// Mantém o lado do polígono mais perto de `a` do que de `b`.
function cortar(contorno: Ponto[], a: Ponto, b: Ponto): Ponto[] {
  const distancia = (p: Ponto) => (p.x - (a.x + b.x) / 2) * (b.x - a.x) + (p.y - (a.y + b.y) / 2) * (b.y - a.y);
  return contorno.flatMap((p, i) => {
    const q = contorno[(i + 1) % contorno.length];
    const [dp, dq] = [distancia(p), distancia(q)];
    const mantido = dp <= 0 ? [p] : [];
    if (dp * dq >= 0) return mantido;
    const t = dp / (dp - dq);
    return [...mantido, { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }];
  });
}

export function partir(pontos: Ponto[], x0: number, y0: number, x1: number, y1: number): Caco[] {
  const caixa = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  return pontos.map((centro) => ({
    centro,
    contorno: pontos.reduce((c, outro) => (outro === centro || !c.length ? c : cortar(c, centro, outro)), caixa),
  }));
}
