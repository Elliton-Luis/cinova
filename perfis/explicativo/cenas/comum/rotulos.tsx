// Um nome curto sob cada estação do mapa; só aparece com o caminho inteiro na tela.
import { useTela } from '../../../_base/tela.ts';
import { ROTULO, type Camera, type Mundo } from './mundo.ts';
import { useCena } from './palco.tsx';
import { limitar } from './ritmo.ts';
import { Frase } from './texto.tsx';

export function Rotulos({ rotulos, mundo, camera }: { rotulos: string[]; mundo: Mundo; camera: Camera }) {
  const { tema, deitado } = useCena();
  // Em pé, o caminho desce por trás dos nomes.
  const faixa = deitado ? undefined : tema.fundo;
  const { minimo } = useTela();
  const visivel = limitar((camera.mapa - 0.85) / 0.15);
  if (visivel <= 0) return null;
  return (
    <div style={{ opacity: visivel }}>
      {rotulos.slice(0, mundo.total).map((rotulo, i) => {
        const em = mundo.estacao(i, camera.mapa);
        const x = camera.tela.x + (em.x - camera.foco.x) * camera.z;
        const y = camera.tela.y + (em.y + ROTULO.abaixo - camera.foco.y) * camera.z;
        return <Frase key={i} texto={rotulo} centro={x} y={y} largura={640 * camera.z} altura={ROTULO.altura} maximo={40} minimo={minimo} fonte={tema.fonte_corpo} peso={700} cor={tema.texto} faixa={faixa} />;
      })}
    </div>
  );
}
