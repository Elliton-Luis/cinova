// params: titulo="Título", obra=casa|predio|rua, rotulos="a;b;c"
import { txt, type PropsCena } from '../../_base/params.ts';
import { ancorasDa } from './comum/ancoras.ts';
import { MundoVisto } from './comum/mundo_visto.tsx';
import { Prancha, useCena } from './comum/palco.tsx';
import { lerObra, lerRotulos } from './comum/parametros.ts';
import { Rotulos } from './comum/rotulos.tsx';
import { Cabecalho, Carimbo } from './comum/textos.tsx';

export default function ObraAntes({ params, duracao }: PropsCena) {
  const { t, vento, f, c } = useCena(duracao);
  const obra = lerObra(params);
  return (
    <Prancha>
      <MundoVisto c={c} f={f} obra={obra} p={0} vento={vento} t={t} />
      <Cabecalho titulo={txt(params, 'titulo')} duracao={duracao} />
      <Rotulos textos={lerRotulos(params)} ancoras={ancorasDa(obra, 0)} obra={obra} etapa={0} p={0} de={0.7} duracao={duracao} />
      <Carimbo duracao={duracao} />
    </Prancha>
  );
}
