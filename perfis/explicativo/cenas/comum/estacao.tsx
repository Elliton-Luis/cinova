// Uma estação do caminho: a base e o desenho, apagados ou acendendo.
import { useId } from 'react';
import { limitar } from './ritmo.ts';
import type { TemaVisualPerfil } from '../../../../engine/contratos.ts';
import { obterDesenho } from '../desenhos/indice.tsx';
import { traco } from '../desenhos/traco.tsx';
import { coresAcesas, coresApagadas, type Cores } from './cores.ts';
import type { Ponto } from './mundo.ts';
import type { NomeDoDesenho, TemaDoDesenho } from './parametros.ts';

const RAIO_DA_LUZ = 480;

type Props = { tema: TemaVisualPerfil; desenho: NomeDoDesenho; em: Ponto; luz: number; t: number; salto?: number; assunto?: TemaDoDesenho };

// Sem número escrito: seria texto apagado ou fora da tela. O marcador já numera a etapa.
function Base({ c }: { c: Cores }) {
  return (
    <g>
      <rect x={-322} y={-2} width={644} height={52} rx={26} fill={c.neutroEscuro} {...traco(c)} />
      <rect x={-322} y={-2} width={644} height={30} rx={15} fill={c.branco} {...traco(c)} />
      <circle cx={0} cy={54} r={28} fill={c.cor1} {...traco(c)} />
      <circle cx={0} cy={54} r={9} fill={c.branco} />
    </g>
  );
}

function Conjunto({ c, desenho, t, assunto }: { c: Cores; desenho: NomeDoDesenho; t: number; assunto?: TemaDoDesenho }) {
  const Desenho = obterDesenho(desenho);
  return (
    <g>
      <Base c={c} />
      <Desenho c={c} t={t} tema={assunto} />
    </g>
  );
}

export function Estacao({ tema, desenho, luz, t, salto = 0, em, assunto }: Props) {
  const recorte = `luz-${useId().replace(/\W/g, '')}`;
  const acendendo = luz > 0 && luz < 1;
  const escala = 1 + 0.045 * Math.sin(Math.PI * luz) + 0.06 * salto;
  const comum = { desenho, assunto };
  return (
    <g transform={`translate(${em.x} ${em.y}) scale(${escala})`}>
      {luz < 1 ? <Conjunto c={coresApagadas(tema)} t={0} {...comum} /> : null}
      {acendendo ? (
        <clipPath id={recorte}>
          <circle cx={0} cy={-230} r={RAIO_DA_LUZ * luz} />
        </clipPath>
      ) : null}
      {luz > 0 ? (
        <g clipPath={acendendo ? `url(#${recorte})` : undefined}>
          <Conjunto c={coresAcesas(tema)} t={t} {...comum} />
        </g>
      ) : null}
      {acendendo ? <circle cx={0} cy={-230} r={RAIO_DA_LUZ * luz} fill="none" stroke={coresAcesas(tema).cor2} strokeWidth={16} strokeOpacity={limitar(1 - luz * 1.7)} /> : null}
    </g>
  );
}
