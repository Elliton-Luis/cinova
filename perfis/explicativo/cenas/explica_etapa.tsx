// params: desenhos="a;b;c", numero=1, titulo="Título", texto="Apoio"
import { txt, type PropsCena } from '../../_base/params.ts';
import { Cabecalho } from './comum/cabecalho.tsx';
import { Caminho, Pacote } from './comum/caminho.tsx';
import { Estacao } from './comum/estacao.tsx';
import { aproximar, criarMundo, viajar } from './comum/mundo.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { lerDesenhos, lerNumeroDaEtapa, lerTemaDoDesenho } from './comum/parametros.ts';
import { limitar, suave } from './comum/ritmo.ts';
import { temposDaEtapa } from './comum/tempos.ts';

// Aproximação lenta durante a parada. A cena seguinte parte deste zoom.
const DERIVA = 0.035;

export default function ExplicaEtapa({ params, duracao }: PropsCena) {
  const { t, fps, deitado, tema, c } = useCena();
  const desenhos = lerDesenhos(params);
  const numero = lerNumeroDaEtapa(params, desenhos.length);
  const i = numero - 1;
  const assunto = lerTemaDoDesenho(params);
  const fim = (duracao - 1) / fps;
  const { viagem, acende, comeca, ritmo, texto: entra } = temposDaEtapa(fim);
  const mundo = criarMundo(desenhos.length, deitado);

  const q = suave(t, 0, viagem);
  const antes = i === 0 ? mundo.camera(0, 0, true) : aproximar(mundo.camera(i - 1, 0), 1 + DERIVA);
  const deriva = 1 + DERIVA * limitar((t - viagem) / Math.max(0.1, fim - viagem));
  const camera = aproximar(viajar(antes, mundo.camera(i, 0), q), deriva);
  const s = i - 1 + q;

  return (
    <Palco
      camera={camera}
      mundo={
        <>
          <Caminho c={c} mundo={mundo} mapa={0} aceso={s} />
          <Pacote c={c} mundo={mundo} mapa={0} s={s} tema={assunto} />
          {desenhos.map((desenho, k) => (
            <Estacao
              key={k}
              tema={tema}
              assunto={assunto}
              desenho={desenho}
              em={mundo.estacao(k, 0)}
              luz={k < i ? 1 : k > i ? 0 : suave(t, acende, acende + 0.6)}
              t={k < i ? 99 : Math.max(0, t - comeca) * ritmo}
            />
          ))}
        </>
      }
    >
      <Cabecalho titulo={txt(params, 'titulo')} texto={txt(params, 'texto')} passo={{ numero, total: desenhos.length, avanco: q }} entra={entra} />
    </Palco>
  );
}
