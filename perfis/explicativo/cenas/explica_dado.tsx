// params: valor="48 h", rotulo="O que o número mede", fonte="De onde ele vem"
import { useTela } from '../../_base/tela.ts';
import { txt, type PropsCena } from '../../_base/params.ts';
import { corNoCenario } from './comum/cores.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { chegar, limitar } from './comum/ritmo.ts';
import { Frase } from './comum/texto.tsx';

const LUGARES = {
  deitado: { valor: { y: 180, h: 440 }, barra: 650, rotulo: { y: 710, h: 160 }, fonte: { y: 930, h: 70 }, largura: 1600, valorMaximo: 360, maximo: 68 },
  emPe: { valor: { y: 480, h: 460 }, barra: 975, rotulo: { y: 1040, h: 230 }, fonte: { y: 1420, h: 100 }, largura: 940, valorMaximo: 340, maximo: 70 },
};

export default function ExplicaDado({ params, duracao }: PropsCena) {
  const { t, fps, deitado, largura, tema, c } = useCena();
  const { minimo, pequeno } = useTela();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const comum = { largura: lugar.largura, centro: largura / 2 };
  const perto = 1 + 0.045 * limitar((t * fps) / Math.max(1, duracao - 1));
  const camera = { foco: { x: t * 40, y: 0 }, tela: { x: 0, y: 0 }, z: 1, mapa: 1 };
  const cresce = chegar(t, 0.25, 1.1);
  const suave = corNoCenario(tema.texto_suave, tema);
  return (
    <Palco camera={camera}>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${perto})` }}>
        <Frase {...comum} texto={txt(params, 'valor')} y={lugar.valor.y} altura={lugar.valor.h} maximo={lugar.valorMaximo} minimo={minimo} linhas={1} fonte={tema.fonte_numero} peso={tema.peso_titulo ?? 900} cor={corNoCenario(tema.destaque, tema)} escala={1 + 0.12 * (1 - chegar(t, 0, 0.6))} />
        <div style={{ position: 'absolute', left: largura / 2 - 260 * cresce, top: lugar.barra, width: 520 * cresce, height: 22, borderRadius: 11, background: c.cor2, border: `4px solid ${c.linha}`, boxSizing: 'border-box' }} />
        <Frase {...comum} texto={txt(params, 'rotulo')} y={lugar.rotulo.y} altura={lugar.rotulo.h} maximo={lugar.maximo} minimo={minimo} fonte={tema.fonte_titulo} peso={800} cor={tema.texto} subir={(1 - chegar(t, 0.3, 0.9)) * 34} />
        {txt(params, 'fonte') ? (
          <Frase {...comum} texto={txt(params, 'fonte')} y={lugar.fonte.y} altura={lugar.fonte.h} maximo={36} minimo={pequeno} fonte={tema.fonte_corpo} peso={tema.peso_corpo ?? 500} cor={suave} />
        ) : null}
      </div>
    </Palco>
  );
}
