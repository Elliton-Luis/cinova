// A faixa de dias ou de abas do aparelho e o menu lateral da janela.
import { useCena } from '../comum/palco.tsx';
import { Paragrafo } from '../comum/texto.tsx';
import { Icone } from './icones.tsx';
import { LISTA_DEITADA } from './medidas_da_lista.ts';

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex'];
const HOJE = 1;
const PRIMEIRO_DIA = 13;

export function DiasDaSemana({ largura, entrada }: { largura: number; entrada: number }) {
  const { c, minimo } = useCena();
  return (
    <div style={{ position: 'absolute', left: 32, top: 200, width: largura - 64, height: 108, display: 'flex', justifyContent: 'space-between', opacity: Math.min(1, entrada * 3), transform: `translateX(${90 * (1 - entrada)}px)` }}>
      {DIAS.map((dia, i) => (
        <div key={dia} style={{ width: 108, height: 108, borderRadius: 28, background: i === HOJE ? c.tinta : c.branco, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: minimo, color: i === HOJE ? c.letra1 : c.cinza, fontWeight: 600, lineHeight: 1.2 }}>{dia}</div>
          <div style={{ fontSize: minimo + 4, color: i === HOJE ? c.branco : c.tinta, fontWeight: 800, lineHeight: 1.1 }}>{PRIMEIRO_DIA + i}</div>
        </div>
      ))}
    </div>
  );
}

type PropsDasAbas = { abas: string[]; x: number; y: number; largura: number; altura: number; entrada: number };

const VAO_DAS_ABAS = 12;
const FOLGA_DA_ABA = 3; // em letras: a aba curta não fica estreita demais
const LETRAS_DE_UMA_LINHA = 0.55; // largura média de uma letra, em relação ao corpo

// As abas do produto do cliente, com a primeira ativa.
export function Abas({ abas, x, y, largura, altura, entrada }: PropsDasAbas) {
  const { c, minimo } = useCena();
  const livre = largura - VAO_DAS_ABAS * (abas.length - 1);
  const pesos = abas.map((a) => Array.from(a).length + FOLGA_DA_ABA);
  const total = pesos.reduce((soma, p) => soma + p, 0);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: largura, height: altura, display: 'flex', gap: VAO_DAS_ABAS, opacity: Math.min(1, entrada * 3), transform: `translateX(${90 * (1 - entrada)}px)` }}>
      {abas.map((aba, i) => {
        // Cada aba tem a largura do seu nome; o nome que não cabe vai para duas linhas.
        const w = (livre * pesos[i]) / total;
        const cabe = Array.from(aba).length * minimo * LETRAS_DE_UMA_LINHA <= w - 16;
        return (
        <div key={i} style={{ width: w, height: altura, borderRadius: 24, background: i === 0 ? c.tinta : c.branco, borderBottom: `8px solid ${i === 0 ? c.cor1 : c.linha}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Paragrafo texto={cabe ? aba : aba.replace(' ', ' / ')} largura={w - 16} altura={altura - 14} tamanho={38} minimo={minimo} peso={800} cor={i === 0 ? c.branco : c.cinza} estilo={{ textAlign: 'center' }} />
        </div>
        );
      })}
    </div>
  );
}

const MENU = [
  { nome: 'inicio', rotulo: 'Hoje' },
  { nome: 'lista', rotulo: 'Lista' },
  { nome: 'ajustes', rotulo: 'Ajustes' },
] as const;

export function MenuDaJanela({ produto, entrada }: { produto: string; entrada: number }) {
  const { c, tema, tela, minimo } = useCena();
  return (
    <>
      <div style={{ position: 'absolute', left: 0, top: 0, width: tela.w, height: LISTA_DEITADA.barra, background: c.branco, borderBottom: `2px solid ${c.linha}`, display: 'flex', alignItems: 'center', gap: 14, paddingLeft: 26, boxSizing: 'border-box' }}>
        {[c.cor2, c.cor1, c.linha].map((cor, i) => <div key={i} style={{ width: 20, height: 20, borderRadius: 10, background: cor }} />)}
      </div>
      <div style={{ position: 'absolute', left: 0, top: LISTA_DEITADA.barra, width: LISTA_DEITADA.menu, height: tela.h - LISTA_DEITADA.barra, background: c.tinta, padding: '36px 28px', boxSizing: 'border-box', transform: `translateX(${-LISTA_DEITADA.menu * (1 - entrada)}px)` }}>
        <Paragrafo texto={produto} largura={LISTA_DEITADA.menu - 56} altura={96} tamanho={40} minimo={minimo} peso={900} cor={c.claro} fonte={tema.fonte_titulo} />
        <div style={{ height: 44 }} />
        {MENU.map((m, i) => (
          <div key={m.nome} style={{ display: 'flex', alignItems: 'center', gap: 18, height: 78, padding: '0 18px', borderRadius: 20, background: i === 0 ? c.cor1 : 'transparent', color: i === 0 ? c.sobreCor1 : c.claro, fontSize: minimo + 2, fontWeight: 700 }}>
            <Icone nome={m.nome} tamanho={38} cor={i === 0 ? c.sobreCor1 : c.claro} />
            {m.rotulo}
          </div>
        ))}
      </div>
    </>
  );
}
