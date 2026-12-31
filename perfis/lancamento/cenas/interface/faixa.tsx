// Duas fileiras de avisos do produto que atravessam a tela em sentidos opostos.
import { useCena } from '../comum/palco.tsx';
import type { Item } from '../comum/parametros.ts';
import { chega } from '../comum/ritmo.ts';
import { Cartao } from './cartao.tsx';

const CARTAO = { w: 690, h: 140, vao: 30 };
const VELOCIDADE = 330; // px por segundo
const INCLINACAO = -5;

export function Faixa({ itens, y }: { itens: Item[]; y: number }) {
  const { t, c, largura, deitado } = useCena();
  // Deitado há menos altura entre as duas frases.
  const tamanho = deitado ? 0.8 : 1;
  const passo = CARTAO.w + CARTAO.vao;
  const volta = passo * itens.length;
  const fileira = (linha: number) => {
    const sentido = linha ? 1 : -1;
    // Começa depressa e anda cada vez mais, como uma agenda que não para.
    const andado = sentido * (VELOCIDADE * t + 380 * chega(t, 0, 0.8));
    return itens.map((_, i) => {
      // A segunda fileira corre a lista ao contrário: o mesmo aviso não aparece um sobre o outro.
      const item = itens[linha ? itens.length - 1 - i : i];
      const x = ((((i * passo + andado + linha * 260) % volta) + volta) % volta) - passo;
      return (
        <div key={`${linha}-${i}`} style={{ position: 'absolute', left: x, top: linha * (CARTAO.h + CARTAO.vao) }}>
          <Cartao item={item} largura={CARTAO.w} altura={CARTAO.h} cor={(i + linha) % 2 ? c.cor2 : c.cor1} />
        </div>
      );
    });
  };
  return (
    <div style={{ position: 'absolute', left: -largura * 0.2, top: y - CARTAO.h - CARTAO.vao / 2, width: largura * 1.4, height: 2 * CARTAO.h + CARTAO.vao, transform: `rotate(${INCLINACAO}deg) scale(${tamanho})` }}>
      {fileira(0)}
      {fileira(1)}
    </div>
  );
}
