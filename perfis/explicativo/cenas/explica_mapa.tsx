// params: desenhos="a;b;c", titulo="Título", estado=apagado|aceso, rotulos="a;b;c"
import { txt, type PropsCena } from '../../_base/params.ts';
import { Cabecalho } from './comum/cabecalho.tsx';
import { Caminho, Pacote } from './comum/caminho.tsx';
import { Estacao } from './comum/estacao.tsx';
import { aproximar, criarMundo } from './comum/mundo.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { estaAceso, lerDesenhos, lerRotulos, lerTemaDoDesenho } from './comum/parametros.ts';
import { limitar, misto, pulso, suave } from './comum/ritmo.ts';
import { Rotulos } from './comum/rotulos.tsx';
import { temposDoMapa } from './comum/tempos.ts';

const DERIVA = 0.035;
const TROCA_DO_MARCADOR_S = 0.4;

// Apagado: o caminho se desenha e a câmera vai à largada.
function olharApagado(t: number, fim: number, total: number) {
  const { riscar, descer } = temposDoMapa(fim);
  const p = 1 - suave(t, descer, fim);
  const riscado = misto(-1, total, suave(t, 0, riscar));
  return { p, riscado, zoom: 1 + DERIVA * limitar(t / Math.max(0.1, descer)) * p, s: -1, entrada: true, alvo: 0 };
}

// Aceso: a câmera recua da última estação e o pacote vai até a chegada.
function olharAceso(t: number, fim: number, total: number) {
  const { recuar, chegada } = temposDoMapa(fim);
  const p = suave(t, 0, recuar);
  const s = misto(total - 1, total, suave(t, chegada[0], chegada[1]));
  const zoom = misto(1 + DERIVA, 1, p) * (1 + DERIVA * limitar((t - recuar) / Math.max(0.1, fim - recuar)));
  return { p, riscado: total, zoom, s, entrada: false, alvo: total - 1 };
}

export default function ExplicaMapa({ params, duracao }: PropsCena) {
  const { t, fps, deitado, tema, c } = useCena();
  const desenhos = lerDesenhos(params);
  const total = desenhos.length;
  const assunto = lerTemaDoDesenho(params);
  const fim = (duracao - 1) / fps;
  const aceso = estaAceso(params);
  const { p, riscado, zoom, s, entrada, alvo } = (aceso ? olharAceso : olharApagado)(t, fim, total);
  const mundo = criarMundo(total, deitado, lerRotulos(params).length > 0);
  const camera = aproximar(mundo.camera(alvo, p, entrada), zoom);
  const { riscar, recuar, texto } = temposDoMapa(fim);
  // Uma onda passa pelas estações: quando o caminho chega a cada uma, ela salta.
  const salto = (k: number) => {
    const de = aceso ? recuar + k * 0.22 : (riscar * (k + 0.6)) / (total + 1);
    return pulso(t, de, de + 0.45);
  };

  // O marcador já está pronto no corte: entra no fim do apagado e sai no começo do aceso.
  const marcador = aceso
    ? { numero: total, total, avanco: 1, opacidade: 1 - suave(t, 0, TROCA_DO_MARCADOR_S) }
    : { numero: 1, total, avanco: 0, opacidade: suave(t, fim - TROCA_DO_MARCADOR_S, fim) };

  return (
    <Palco
      camera={camera}
      mundo={
        <>
          <Caminho c={c} mundo={mundo} mapa={p} aceso={s} riscado={riscado} />
          <Pacote c={c} mundo={mundo} mapa={p} s={s} tema={assunto} />
          {desenhos.map((desenho, k) => (
            <Estacao key={k} tema={tema} assunto={assunto} desenho={desenho} em={mundo.estacao(k, p)} luz={aceso ? 1 : 0} t={aceso ? 99 : 0} salto={salto(k)} />
          ))}
        </>
      }
    >
      <Cabecalho titulo={txt(params, 'titulo')} entra={aceso ? texto : 0} passo={marcador.opacidade > 0 ? marcador : undefined} />
      <Rotulos rotulos={lerRotulos(params)} mundo={mundo} camera={camera} />
    </Palco>
  );
}
