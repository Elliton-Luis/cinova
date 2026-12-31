// params: texto="Frase 1 / Frase 2", destaque="trecho", itens="09:00 Aviso|..." (opcional)
import { txt, type PropsCena } from '../../_base/params.ts';
import { chega, parte } from './comum/ritmo.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { lerBlocos, lerItens, type Item } from './comum/parametros.ts';
import { BATIDA, temposDoGancho } from './comum/tempos.ts';
import { ajustarTitulo, estiloDoTitulo } from './comum/texto.tsx';
import { Faixa } from './interface/faixa.tsx';

const AVISOS: Item[] = [
  { hora: '08:00', texto: 'Lembrete', detalhe: 'Hoje' },
  { hora: '08:30', texto: 'Nova mensagem', detalhe: 'Sem resposta' },
  { hora: '09:15', texto: 'Pedido novo', detalhe: 'Aguardando' },
  { hora: '10:00', texto: 'Remarcar?', detalhe: 'Sem resposta' },
  { hora: '11:30', texto: 'Ligação', detalhe: 'Retornar' },
  { hora: '12:00', texto: 'Confirma?', detalhe: 'Aguardando' },
];

const LUGARES = {
  emPe: { cima: { y: 244, h: 500 }, faixa: 905, baixo: { y: 1064, h: 500 }, largura: 940, maximo: 230, linhas: 2 },
  deitado: { cima: { y: 90, h: 270 }, faixa: 540, baixo: { y: 720, h: 270 }, largura: 1700, maximo: 220, linhas: 1 },
};

type PropsDoBloco = { texto: string; y: number; h: number; destaque: string; entrada: (i: number) => number };

// O trecho pode atravessar a quebra: a conta é feita no texto corrido.
function pintar(linhas: string[], destaque: string, cor: string) {
  const trecho = destaque.split(/\s+/).join(' ');
  const comeco = linhas.join(' ').indexOf(trecho);
  let antes = 0;
  return linhas.map((linha) => {
    const [de, ate] = [comeco - antes, comeco - antes + trecho.length].map((n) => Math.max(0, Math.min(linha.length, n)));
    antes += linha.length + 1;
    if (comeco < 0 || de >= ate) return linha;
    return [linha.slice(0, de), <span key="trecho" style={{ color: cor }}>{linha.slice(de, ate)}</span>, linha.slice(ate)];
  });
}

// Letras enormes, linha por linha, cada uma numa batida.
function Bloco({ texto, y, h, destaque, entrada }: PropsDoBloco) {
  const { tema, minimo, largura, deitado, c } = useCena();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const ajuste = ajustarTitulo(texto, tema.fonte_titulo, { largura: lugar.largura, altura: h, maximo: lugar.maximo, minimo, linhas: lugar.linhas });
  return (
    <div style={{ position: 'absolute', left: 0, top: y, width: largura, height: h, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
      {pintar(ajuste.linhas, destaque, c.letra1).map((linha, i) => (
        <div key={i} style={{ ...estiloDoTitulo(tema.fonte_titulo), fontSize: ajuste.tamanho, lineHeight: 1.02, color: c.claro, whiteSpace: 'pre', opacity: entrada(i) > 0 ? 1 : 0, transform: `scale(${1 + 0.16 * (1 - entrada(i))})` }}>
          {linha}
        </div>
      ))}
    </div>
  );
}

function Conteudo({ params }: Pick<PropsCena, 'params'>) {
  const { t, fim, c, deitado } = useCena();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const [cima, baixo] = lerBlocos(params);
  const destaque = txt(params, 'destaque').trim();
  const itens = lerItens(params);
  const { virada, saida } = temposDoGancho(fim);
  // No fim a câmera avança: o corte seco para o aparelho cai no meio do movimento.
  const avanco = parte(t, saida, fim - saida);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.07 * avanco})` }}>
      <Faixa itens={itens.length ? itens : AVISOS} y={lugar.faixa} />
      {cima ? <Bloco texto={cima} y={lugar.cima.y} h={lugar.cima.h} destaque={destaque} entrada={(i) => (i === 0 ? 0.35 + 0.65 * chega(t, 0, 0.4) : chega(t, i * BATIDA, 0.4))} /> : null}
      {baixo ? <Bloco texto={baixo} y={lugar.baixo.y} h={lugar.baixo.h} destaque={destaque} entrada={(i) => chega(t, virada + i * BATIDA, 0.4)} /> : null}
    </div>
  );
}

export default function LancaGancho({ params }: PropsCena) {
  return (
    <Palco>
      <Conteudo params={params} />
    </Palco>
  );
}
