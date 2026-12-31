// Um item da lista do cliente: horário (ou inicial), marca de cor, nome e detalhe.
import type { Item } from '../comum/parametros.ts';
import { useCena } from '../comum/palco.tsx';
import { Linha } from '../comum/texto.tsx';
import { Icone } from './icones.tsx';

type Props = { item: Item; largura: number; altura: number; cor: string; novo?: boolean };

export function Cartao({ item, largura, altura, cor, novo = false }: Props) {
  const { c, minimo } = useCena();
  const compacto = altura < 90;
  const hora = item.hora ? 138 : altura * 0.62;
  const miolo = largura - hora - 130;
  return (
    <div style={{ width: largura, height: altura, borderRadius: 30, background: novo ? c.cor1 : c.branco, boxShadow: `0 8px 0 ${novo ? c.tinta : c.linha}`, display: 'flex', alignItems: 'center', padding: '0 28px', boxSizing: 'border-box', gap: 22 }}>
      <div style={{ width: hora, flexShrink: 0 }}>
        {item.hora ? (
          <Linha texto={item.hora} largura={hora} tamanho={44} minimo={minimo} peso={800} cor={novo ? c.sobreCor1 : c.tinta} />
        ) : (
          <div style={{ width: hora, height: hora, borderRadius: hora / 2, background: c.tela, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, fontWeight: 800, color: c.tinta }}>
            {Array.from(item.texto)[0]?.toUpperCase()}
          </div>
        )}
      </div>
      <div style={{ width: 9, height: altura * 0.58, borderRadius: 5, background: novo ? c.tinta : cor, flexShrink: 0 }} />
      <div style={{ width: miolo, display: 'flex', flexDirection: compacto ? 'row' : 'column', gap: compacto ? 18 : 0, alignItems: compacto ? 'baseline' : 'stretch' }}>
        <Linha texto={item.texto} largura={compacto && item.detalhe ? miolo * 0.55 : miolo} tamanho={48} minimo={minimo} peso={800} cor={novo ? c.sobreCor1 : c.tinta} />
        {item.detalhe ? <Linha texto={item.detalhe} largura={compacto ? miolo * 0.45 - 18 : miolo} tamanho={38} minimo={minimo} cor={novo ? c.sobreCor1 : c.cinza} /> : null}
      </div>
      <Icone nome={novo ? 'certo' : 'seta'} tamanho={40} cor={novo ? c.sobreCor1 : c.cinza} traco={2.6} />
    </div>
  );
}
