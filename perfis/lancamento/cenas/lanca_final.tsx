// params: marca="Nome", chamada="Texto do botão", apoio="Frase", aviso="Texto pequeno"
import { txt, type PropsCena } from '../../_base/params.ts';
import { chega, pulso } from './comum/ritmo.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { temposDoFinal } from './comum/tempos.ts';
import { Linha, Paragrafo, Titulo } from './comum/texto.tsx';
import { Cursor } from './interface/cursor.tsx';
import { Selo } from './interface/selo_do_produto.tsx';

const LUGARES = {
  emPe: { selo: { y: 290, lado: 230 }, marca: { y: 580, h: 400, maximo: 200 }, apoio: 1010, botao: { y: 1150, w: 660, h: 156 }, aviso: 1500, largura: 940 },
  deitado: { selo: { y: 110, lado: 170 }, marca: { y: 320, h: 250, maximo: 210 }, apoio: 600, botao: { y: 730, w: 660, h: 140 }, aviso: 955, largura: 1600 },
};

function Conteudo({ params }: Pick<PropsCena, 'params'>) {
  const { t, fim, c, tema, deitado, largura, minimo } = useCena();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const tempos = temposDoFinal(fim);
  const meio = largura / 2;
  const b = lugar.botao;
  const botao = chega(t, tempos.chamada);
  const aperto = pulso(t, tempos.toque - 0.06, 0.26);
  const centrado = { position: 'absolute' as const, left: meio - lugar.largura / 2, width: lugar.largura, textAlign: 'center' as const };
  return (
    <>
      <Selo y={lugar.selo.y} lado={lugar.selo.lado} q={0.4 + 0.6 * chega(t, tempos.marca)} />
      <Titulo texto={txt(params, 'marca')} x={meio - lugar.largura / 2} y={lugar.marca.y} w={lugar.largura} h={lugar.marca.h} maximo={lugar.marca.maximo} subir={40 * (1 - chega(t, tempos.marca))} />
      {txt(params, 'apoio') ? (
        <Paragrafo texto={txt(params, 'apoio')} largura={lugar.largura} tamanho={52} minimo={minimo} cor={c.suaveNoPalco} estilo={{ ...centrado, top: lugar.apoio, opacity: chega(t, tempos.apoio) }} />
      ) : null}
      <div style={{ position: 'absolute', left: meio - b.w / 2, top: b.y, width: b.w, height: b.h, borderRadius: b.h / 2, background: c.cor1, boxShadow: `0 ${16 * (1 - aperto)}px 0 ${c.sombra}`, transform: `translateY(${16 * aperto + 80 * (1 - botao)}px)`, opacity: Math.min(1, botao * 3), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Paragrafo texto={txt(params, 'chamada')} largura={b.w - 90} altura={b.h - 30} tamanho={62} minimo={minimo} peso={900} cor={c.sobreCor1} fonte={tema.fonte_titulo} estilo={{ textAlign: 'center' }} />
      </div>
      {txt(params, 'aviso') ? (
        <Linha texto={txt(params, 'aviso')} largura={lugar.largura} tamanho={deitado ? 34 : 40} minimo={minimo} peso={600} cor={c.suaveNoPalco} estilo={{ ...centrado, top: lugar.aviso }} />
      ) : null}
      <Cursor
        rota={[{ x: largura + 80, y: b.y + b.h + 200, t: 0 }, { x: meio + b.w * 0.27, y: b.y + b.h * 0.52, t: tempos.toque - 0.02 }, { x: meio + b.w * 0.27, y: b.y + b.h * 0.52, t: tempos.toque + 0.1 }, { x: meio + b.w * 0.56, y: b.y + b.h * 0.6, t: tempos.repouso }]}
        cliques={[tempos.toque]} t={t} cor="#FFFFFF" contorno="#0F1115"
      />
    </>
  );
}

export default function LancaFinal({ params }: PropsCena) {
  return (
    <Palco>
      <Conteudo params={params} />
    </Palco>
  );
}
