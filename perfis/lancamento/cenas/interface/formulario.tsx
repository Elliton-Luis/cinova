// O painel em close: campo com cursor de texto e o botão que vira "certo".
import { useCena } from '../comum/palco.tsx';
import { chega } from '../comum/ritmo.ts';
import { Linha } from '../comum/texto.tsx';
import { posto } from './aparelho.tsx';
import { Icone } from './icones.tsx';

// Posições dentro do painel: o cursor mira nelas.
export const medidasDoFormulario = (w: number, h: number) => ({
  lado: 52,
  campo: { y: h * 0.38, h: h * 0.23 },
  botao: { y: h * 0.69, h: h * 0.23 },
  largura: w - 104,
});

type Props = { cabecalho: string; campo: string; escrito: string; botao: string; foco: boolean; aperto: number; pronto: number };

export function Formulario({ cabecalho, campo, escrito, botao, foco, aperto, pronto }: Props) {
  const { t, c, tema, lugar, minimo } = useCena();
  const p = lugar.painel;
  const m = medidasDoFormulario(p.w, p.h);
  const pisca = foco && Math.floor(t * 2.4) % 2 === 0;
  return (
    <div style={{ ...posto(p), background: c.branco, boxShadow: `18px 22px 0 ${c.cor1}` }}>
      <div style={{ position: 'absolute', left: m.lado, top: h(p.h, 0.08) }}>
        <Linha texto={cabecalho} largura={m.largura - 110} tamanho={66} minimo={minimo} peso={900} cor={c.tinta} fonte={tema.fonte_titulo} />
      </div>
      <div style={{ position: 'absolute', right: m.lado, top: h(p.h, 0.085), width: 76, height: 76, borderRadius: 38, background: c.tela, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icone nome="fechar" tamanho={38} cor={c.tinta} />
      </div>
      <div style={{ position: 'absolute', left: m.lado, top: m.campo.y - 58 }}>
        <Linha texto={campo} largura={m.largura} tamanho={38} minimo={minimo} peso={700} cor={c.cinza} />
      </div>
      <div style={{ position: 'absolute', left: m.lado, top: m.campo.y, width: m.largura, height: m.campo.h, borderRadius: 30, boxSizing: 'border-box', border: `6px solid ${foco ? c.tinta : c.linha}`, boxShadow: foco ? `0 10px 0 ${c.cor1}` : 'none', display: 'flex', alignItems: 'center', padding: '0 36px', fontSize: Math.min(66, ((m.largura - 110) / Math.max(1, escrito.length)) * 1.7), fontWeight: 700, color: c.tinta, whiteSpace: 'pre', overflow: 'hidden' }}>
        {escrito}
        <div style={{ width: 6, height: m.campo.h * 0.48, marginLeft: 6, background: pisca ? c.cor2 : 'transparent', flexShrink: 0 }} />
      </div>
      <div style={{ position: 'absolute', left: m.lado, top: m.botao.y, width: m.largura, height: m.botao.h, borderRadius: 30, background: c.cor1, boxShadow: `0 ${12 * (1 - aperto)}px 0 ${c.tinta}`, transform: `translateY(${12 * aperto}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
        {pronto > 0 ? (
          <div style={{ transform: `scale(${chega(pronto, 0, 1)})`, width: 84, height: 84, borderRadius: 42, background: c.tinta, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icone nome="certo" tamanho={52} cor={c.letra1} traco={3.4} />
          </div>
        ) : null}
        <Linha texto={botao} largura={m.largura - (pronto > 0 ? 200 : 80)} tamanho={54} minimo={minimo} peso={900} cor={c.sobreCor1} fonte={tema.fonte_titulo} estilo={{ textAlign: 'center', width: 'auto', maxWidth: m.largura - (pronto > 0 ? 200 : 80) }} />
      </div>
    </div>
  );
}

const h = (altura: number, fracao: number): number => altura * fracao;
