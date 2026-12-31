// Marcador, título e apoio, sempre nos mesmos lugares.
import { useTela } from '../../../_base/tela.ts';
import { corNoCenario } from './cores.ts';
import { useCena } from './palco.tsx';
import { chegar, limitar } from './ritmo.ts';
import { Frase } from './texto.tsx';

const LUGARES = {
  deitado: { marcador: 40, titulo: { y: 114, h: 128 }, apoio: { y: 244, h: 66 }, largura: 1600, maximo: 96, apoioMaximo: 44 },
  emPe: { marcador: 250, titulo: { y: 330, h: 190 }, apoio: { y: 535, h: 100 }, largura: 940, maximo: 92, apoioMaximo: 46 },
};

const SURGE_EM_S = 0.25;

export type Passo = { numero: number; total: number; avanco: number; opacidade?: number };

// "2 de 4" e um ponto por etapa; o da vez estica.
function Marcador({ numero, total, avanco, opacidade = 1, y }: Passo & { y: number }) {
  const { tema, c, largura } = useCena();
  const posicao = numero - 2 + avanco;
  return (
    <div style={{ opacity: opacidade, position: 'absolute', top: y, left: largura / 2 - 190, width: 380, height: 62, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, background: c.branco, border: `3px solid ${c.linha}`, borderRadius: 31, boxSizing: 'border-box' }}>
      <span style={{ fontFamily: tema.fonte_corpo, fontWeight: 700, fontSize: 32, color: tema.texto, whiteSpace: 'pre' }}>{`${numero} de ${total}`}</span>
      <span style={{ display: 'flex', gap: 9 }}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} style={{ width: 16 + 28 * limitar(1 - Math.abs(posicao - i)), height: 16, borderRadius: 8, background: i <= posicao + 0.5 ? c.cor1 : c.neutroEscuro }} />
        ))}
      </span>
    </div>
  );
}

type Props = { titulo: string; texto?: string; passo?: Passo; entra?: number };

// `entra`: segundo em que título e apoio aparecem. Antes dele a câmera ainda está na cena anterior.
export function Cabecalho({ titulo, texto, passo, entra = 0 }: Props) {
  const { tema, deitado, largura, t } = useCena();
  const { minimo } = useTela();
  const lugar = deitado ? LUGARES.deitado : LUGARES.emPe;
  const comum = { largura: lugar.largura, centro: largura / 2, minimo };
  const visivel = entra > 0 ? limitar((t - entra) / SURGE_EM_S) : 1;
  return (
    <>
      {passo ? <Marcador {...passo} y={lugar.marcador} /> : null}
      <div style={{ opacity: visivel }}>
        <Frase {...comum} texto={titulo} y={lugar.titulo.y} altura={lugar.titulo.h} maximo={lugar.maximo} fonte={tema.fonte_titulo} peso={tema.peso_titulo ?? 900} cor={tema.texto} subir={(1 - chegar(t, entra, entra + 0.55)) * 22} />
        {texto ? (
          <Frase {...comum} texto={texto} y={lugar.apoio.y} altura={lugar.apoio.h} maximo={lugar.apoioMaximo} fonte={tema.fonte_corpo} peso={tema.peso_corpo ?? 500} cor={corNoCenario(tema.texto_suave, tema)} subir={(1 - chegar(t, entra + 0.1, entra + 0.75)) * 26} />
        ) : null}
      </div>
    </>
  );
}
