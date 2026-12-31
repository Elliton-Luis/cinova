// A vista fixa: céu quadriculado, vizinhança, terreno em corte e a obra no instante `p`.
import { useTemaPerfil } from '../../../_base/params.ts';
import { Casario } from '../desenhos/casario.tsx';
import { DesenhoDaObra } from '../desenhos/obra.tsx';
import { Arvore, Grade, Nuvens, Vizinhanca } from '../desenhos/paisagem.tsx';
import { Solo } from '../desenhos/solo.tsx';
import { contorno } from '../desenhos/traco.ts';
import type { Cores } from './cores.ts';
import { cameraDa, meiaDa, type Formato } from './mundo.ts';
import type { Obra } from './parametros.ts';

export type Vista = { c: Cores; f: Formato; obra: Obra; p: number; vento: number; t: number; luz?: number; pDaCamera?: number };

// Cota de nível e eixo da obra, como numa prancha.
// O nível fica na frente do desenho; o eixo, atrás dele.
const Eixo = ({ c }: { c: Cores }) => <path d="M0 4 V290" stroke={c.papel} strokeWidth={2} strokeDasharray="22 8 4 8" opacity={0.45} />;

function Nivel({ c, fonte, deitado }: { c: Cores; fonte: string; deitado: boolean }) {
  const x = -600;
  return (
    <g>
      {deitado ? (
        <>
          <path d={`M${x} -2 l-12 -20 h24 Z`} fill={c.papel} {...contorno(c, 2)} />
          <path d={`M${x - 12} -22 h112`} stroke={c.papel} strokeWidth={2} />
          <rect x={x + 10} y={-72} width={116} height={44} fill={c.tinta} />
          <text x={x + 18} y={-40} fill={c.papel} fontFamily={fonte} fontWeight={700} fontSize={30}>±0,00</text>
        </>
      ) : null}
    </g>
  );
}

// No fim do dia, as árvores escurecem com a sombra natural, e não com a cor do cliente.
function Arvores({ c, meia, vento, escala, luz }: { c: Cores; meia: number; vento: number; escala: number; luz: number }) {
  const pintar = (cores: Cores) => [-1, 1].map((l) => <Arvore key={l} c={cores} x={l * Math.min(690, meia - 22)} vento={vento * l} escala={escala} />);
  const noite = { ...c, folha: c.sombra, folhaClara: c.sombra, terraEscura: c.sombra, tinta: c.sombra };
  return (
    <>
      {pintar(c)}
      {luz > 0 ? <g opacity={0.45 * luz}>{pintar(noite)}</g> : null}
    </>
  );
}

export function MundoVisto({ c, f, obra, p, vento, t, luz = 0, pDaCamera = p }: Vista) {
  const fonte = useTemaPerfil().fonte_chapeu;
  const { largura, altura } = f;
  const meia = meiaDa(f, obra);
  const { chao, escala } = cameraDa(f, obra, pDaCamera);
  return (
    <svg width={largura} height={altura} style={{ position: 'absolute' }}>
      <rect width={largura} height={altura} fill={c.ceu} />
      <Grade c={c} largura={largura} altura={chao} />
      <g transform={`translate(${largura / 2} ${chao}) scale(${escala})`}>
        <Nuvens c={c} meia={meia} vento={vento} />
        {obra === 'rua' ? null : <Vizinhanca c={c} meia={meia} />}
        <rect width={largura * 2} height={altura} x={-largura} y={-altura} fill={c.ceu} opacity={0.45 * luz} />
        {obra === 'rua' ? <Casario c={c} meia={meia} escala={f.deitado ? 1.1 : 1.9} luz={luz} /> : null}
        <Arvores c={c} meia={meia} vento={vento} escala={f.deitado ? 1.15 : 0.95} luz={luz} />
        <Solo c={c} meia={meia} />
        <Eixo c={c} />
        <DesenhoDaObra c={c} obra={obra} p={p} meia={meia} t={t} luz={luz} />
        {/* A rua fala com o morador: a cota de nível é só das pranchas de prédio. */}
        {obra === 'rua' ? null : <Nivel c={c} fonte={fonte} deitado={f.deitado} />}
      </g>
    </svg>
  );
}
