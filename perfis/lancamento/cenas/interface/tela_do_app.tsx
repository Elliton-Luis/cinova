// A tela do produto reconstruída em código: cabeçalho, dias, lista do cliente e botão de incluir.
import type { CSSProperties } from 'react';
import { useCena } from '../comum/palco.tsx';
import type { Faixa, Item } from '../comum/parametros.ts';
import { Linha, Paragrafo } from '../comum/texto.tsx';
import { Cartao } from './cartao.tsx';
import { BarraDeStatus, Icone } from './icones.tsx';
import { medidasDaLista } from './medidas_da_lista.ts';
import { Abas, DiasDaSemana, MenuDaJanela } from './navegacao.tsx';

export type Entrada = { q: number; dx?: number; dy?: number; giro?: number };

// Cada peça entra deslocada e um pouco inclinada, e termina reta.
export const camada = ({ q, dx = 0, dy = 0, giro = 0 }: Entrada): CSSProperties => ({
  opacity: Math.min(1, q * 4),
  transform: `translate(${dx * (1 - q)}px, ${dy * (1 - q)}px) rotate(${giro * (1 - q)}deg)`,
});

const LARGURA_DA_LETRA = 0.52; // em relação ao corpo

type Props = {
  produto: string;
  itens: Item[];
  topo: number;
  botao: number;
  faixa: Faixa;
  rotuloDoBotao: string;
  aperto?: number;
  entradaDo: (i: number) => Entrada;
  linhaDo?: (i: number) => number; // posição na lista, para o item novo abrir espaço
  indiceNovo?: number;
  coberto?: number; // o aviso por cima: o que fica debaixo dele sai da tela
};

export function TelaDoApp({ produto, itens, topo, botao, faixa, rotuloDoBotao, aperto = 0, entradaDo, linhaDo, indiceNovo, coberto = 0 }: Props) {
  const { c, tema, tela, deitado, minimo } = useCena();
  const lista = medidasDaLista(itens.length, tela, deitado, faixa.tipo === 'nenhum');
  // Na janela, as abas ficam no lugar do título da lista.
  const abasNaJanela = deitado && faixa.tipo === 'abas';
  const b = lista.botao;
  // O rótulo do cliente encolhe até o piso antes de cortar.
  const corpoDoBotao = Math.max(minimo, Math.min(42, (b.w - 70) / (Array.from(rotuloDoBotao).length * LARGURA_DA_LETRA)));
  // Nome em duas linhas toma o lugar do rótulo do dia.
  const produtoLongo = produto.length > 24;
  // O aviso cobre o cabeçalho no celular e o botão na janela.
  const cabecalho = deitado ? 1 : 1 - coberto;
  return (
    <>
      {deitado ? <MenuDaJanela produto={produto} entrada={topo} /> : <BarraDeStatus largura={tela.w} altura={62} cor={c.tinta} />}
      <div style={{ opacity: cabecalho }}>
      {abasNaJanela ? <Abas abas={faixa.abas} x={lista.x} y={76} largura={b.x - lista.x - 24} altura={90} entrada={Math.min(topo, 1 - coberto)} /> : null}
      <div style={{ display: abasNaJanela ? 'none' : 'flex', position: 'absolute', left: lista.x, top: deitado ? 82 : 84, flexDirection: 'column', ...camada({ q: topo, dy: -70 }) }}>
        <Paragrafo texto={deitado ? 'Hoje' : produto} largura={deitado ? 600 : tela.w - 190} altura={84} tamanho={52} minimo={minimo} peso={900} cor={c.tinta} fonte={tema.fonte_titulo} />
        {deitado || produtoLongo ? null : <Linha texto="Hoje" largura={300} tamanho={36} minimo={minimo} cor={c.cinza} />}
      </div>
      {deitado ? null : (
        <div style={{ position: 'absolute', right: 36, top: 92, width: 80, height: 80, borderRadius: 40, background: c.tinta, color: c.letra1, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 800, ...camada({ q: topo, dy: -70 }) }}>
          {Array.from(produto.trim())[0]?.toUpperCase()}
        </div>
      )}
      {lista.comFaixa && faixa.tipo === 'semana' ? <DiasDaSemana largura={tela.w} entrada={topo} /> : null}
      {lista.comFaixa && faixa.tipo === 'abas' ? <Abas abas={faixa.abas} x={32} y={200} largura={tela.w - 64} altura={108} entrada={topo} /> : null}
      </div>
      {itens.map((item, i) => (
        <div key={i} style={{ position: 'absolute', left: lista.x, top: lista.y + (linhaDo ? linhaDo(i) : i) * lista.passo, ...camada(entradaDo(i)) }}>
          <Cartao item={item} largura={lista.largura} altura={lista.altura} cor={i % 2 ? c.cor2 : c.cor1} novo={i === indiceNovo} />
        </div>
      ))}
      <div style={{ opacity: deitado ? 1 - coberto : 1 }}>
      <div style={{ position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h, ...camada({ q: botao, dy: 160 }) }}>
        <div style={{ width: b.w, height: b.h - 10, borderRadius: 30, background: c.tinta, boxShadow: `0 ${10 * (1 - aperto)}px 0 ${c.cor1}`, transform: `translateY(${10 * aperto}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, color: c.branco, fontSize: corpoDoBotao, fontWeight: 800, whiteSpace: 'nowrap' }}>
          <Icone nome="mais" tamanho={44} cor={c.letra1} traco={3} />
          {rotuloDoBotao}
        </div>
      </div>
      </div>
    </>
  );
}
