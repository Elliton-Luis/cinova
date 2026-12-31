// params: numero=1..4, titulo="Título", texto="Apoio", obra=, rotulos="a;b;c"
import { txt, type PropsCena } from '../../_base/params.ts';
import { ancorasDa } from './comum/ancoras.ts';
import { MundoVisto } from './comum/mundo_visto.tsx';
import { Prancha, useCena } from './comum/palco.tsx';
import { lerNumero, lerObra, lerRotulos } from './comum/parametros.ts';
import { limitar, trecho } from './comum/ritmo.ts';
import { Rotulos } from './comum/rotulos.tsx';
import { temposDaEtapa } from './comum/tempos.ts';
import { Cabecalho, Carimbo, Marcador } from './comum/textos.tsx';

export default function ObraEtapa({ params, duracao }: PropsCena) {
  const { t, fim, vento, f, c } = useCena(duracao);
  const obra = lerObra(params);
  const numero = lerNumero(params);
  const { comeca, termina, texto } = temposDaEtapa(fim);
  // A construção anda em passo constante: cada máquina acelera e freia por conta própria.
  const p = numero - 1 + limitar((t - comeca) / (termina - comeca));
  return (
    <Prancha>
      <MundoVisto c={c} f={f} obra={obra} p={p} vento={vento} t={t} />
      <Marcador numero={numero} avanco={trecho(t, comeca, termina)} duracao={duracao} />
      <Cabecalho titulo={txt(params, 'titulo')} texto={txt(params, 'texto')} entra={texto} duracao={duracao} />
      <Rotulos textos={lerRotulos(params)} ancoras={ancorasDa(obra, numero)} obra={obra} etapa={numero} p={p} de={comeca + 0.8 * (termina - comeca)} duracao={duracao} />
      <Carimbo duracao={duracao} />
    </Prancha>
  );
}
