// params: texto="A dúvida / do público", destaque="do público", desenho=celular
import { useTela } from '../../_base/tela.ts';
import { txt, type PropsCena } from '../../_base/params.ts';
import { corNoCenario } from './comum/cores.ts';
import { Estacao } from './comum/estacao.tsx';
import { Palco, useCena } from './comum/palco.tsx';
import { lerDesenho, lerTemaDoDesenho } from './comum/parametros.ts';
import { chegar, limitar } from './comum/ritmo.ts';
import { Frase } from './comum/texto.tsx';

const LUGARES = {
  deitado: { texto: { y: 60, h: 400 }, largura: 1600, maximo: 118, destaque: 184, chao: 978, z: 1.02 },
  emPe: { texto: { y: 250, h: 500 }, largura: 940, maximo: 128, destaque: 200, chao: 1470, z: 1.3 },
};
const COMECO_DA_ACAO_S = 0.5;

// Cada trecho separado por " / " é uma frase; a do destaque sai maior e em cor.
function Pergunta({ texto, destaque }: { texto: string; destaque: string }) {
  const { tema, deitado, largura, t } = useCena();
  const { minimo } = useTela();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const blocos = texto.split(/\s+\/\s+/);
  const forte = (b: string) => blocos.length > 1 && destaque.length > 0 && b.includes(destaque);
  const pesos = blocos.map((b) => (forte(b) ? 1.5 : 1));
  const soma = pesos.reduce((a, b) => a + b, 0);
  const altos = pesos.map((p) => (lugar.texto.h * p) / soma);
  return (
    <>
      {blocos.map((bloco, i) => (
        <Frase
          key={i}
          texto={bloco}
          y={lugar.texto.y + altos.slice(0, i).reduce((a, b) => a + b, 0)}
          altura={altos[i]}
          largura={lugar.largura}
          centro={largura / 2}
          maximo={forte(bloco) ? lugar.destaque : lugar.maximo}
          minimo={minimo}
          fonte={tema.fonte_titulo}
          peso={tema.peso_titulo ?? 900}
          cor={forte(bloco) ? corNoCenario(tema.destaque, tema) : tema.texto}
          destaque={forte(bloco) ? '' : destaque}
          corDestaque={corNoCenario(tema.destaque, tema)}
          escala={1 + 0.07 * (1 - chegar(t, i * 0.45, i * 0.45 + 0.4)) * (i ? 1 : 0.5)}
        />
      ))}
    </>
  );
}

export default function ExplicaPergunta({ params, duracao }: PropsCena) {
  const { t, fps, deitado, largura, tema } = useCena();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const perto = 1 + 0.05 * limitar((t * fps) / Math.max(1, duracao - 1));
  const camera = { foco: { x: t * 30, y: 0 }, tela: { x: largura / 2, y: lugar.chao }, z: lugar.z * perto, mapa: 1 };
  return (
    <Palco
      camera={camera}
      mundo={<Estacao tema={tema} desenho={lerDesenho(txt(params, 'desenho', 'caixa'))} em={camera.foco} assunto={lerTemaDoDesenho(params)} luz={1} t={Math.max(0, t - COMECO_DA_ACAO_S)} />}
    >
      <Pergunta texto={txt(params, 'texto')} destaque={txt(params, 'destaque')} />
    </Palco>
  );
}
