// params: marca="Nome", acao="O próximo passo", contato="Como falar", aviso="Texto pequeno"
import { useTela } from '../../_base/tela.ts';
import { txt, type PropsCena } from '../../_base/params.ts';
import { corNoCenario } from './comum/cores.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { chegar } from './comum/ritmo.ts';
import { Chegada } from './comum/chegada.tsx';
import { lerTemaDoDesenho } from './comum/parametros.ts';
import { Frase } from './comum/texto.tsx';
import { Botao } from './comum/botao.tsx';
import { temposDaAcao } from './comum/tempos.ts';

const LUGARES = {
  deitado: { marca: { y: 130, h: 250 }, botao: 440, contato: { y: 640, h: 80 }, caminho: 850, aviso: { y: 955, h: 60, maximo: 35 }, largura: 1600, maximo: 180 },
  emPe: { marca: { y: 320, h: 400 }, botao: 790, contato: { y: 1010, h: 90 }, caminho: 1330, aviso: { y: 1450, h: 90, maximo: 40 }, largura: 940, maximo: 170 },
};

export default function ExplicaAcao({ params, duracao }: PropsCena) {
  const { t, fps, deitado, largura, tema } = useCena();
  const { minimo, pequeno } = useTela();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const comum = { largura: lugar.largura, centro: largura / 2 };
  const toque = temposDaAcao(duracao / fps);
  const suave = corNoCenario(tema.texto_suave, tema);
  const camera = { foco: { x: Math.min(t, toque + 0.8) * 40, y: 0 }, tela: { x: 0, y: 0 }, z: 1, mapa: 1 };
  return (
    <Palco camera={camera}>
      <Chegada y={lugar.caminho} toque={toque} tema={lerTemaDoDesenho(params)} />
      <Frase {...comum} texto={txt(params, 'marca')} y={lugar.marca.y} altura={lugar.marca.h} maximo={lugar.maximo} minimo={minimo} fonte={tema.fonte_titulo} peso={tema.peso_titulo ?? 900} cor={tema.texto} escala={1 + 0.1 * (1 - chegar(t, 0, 0.6))} />
      <Botao texto={txt(params, 'acao')} y={lugar.botao} toque={toque} />
      {txt(params, 'contato') ? (
        <Frase {...comum} texto={txt(params, 'contato')} y={lugar.contato.y} altura={lugar.contato.h} maximo={48} minimo={minimo} fonte={tema.fonte_corpo} peso={700} cor={tema.texto} />
      ) : null}
      {txt(params, 'aviso') ? (
        <Frase {...comum} texto={txt(params, 'aviso')} y={lugar.aviso.y} altura={lugar.aviso.h} maximo={lugar.aviso.maximo} minimo={pequeno} fonte={tema.fonte_corpo} peso={tema.peso_corpo ?? 500} cor={suave} />
      ) : null}
    </Palco>
  );
}
