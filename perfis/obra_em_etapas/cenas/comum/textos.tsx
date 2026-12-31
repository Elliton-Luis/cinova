// Título e apoio no alto, o marcador de etapa e o carimbo da prancha.
import { Frase } from '../../../_base/frase.tsx';
import { useCena } from './palco.tsx';
import { TOTAL_DE_ETAPAS } from './parametros.ts';
import { trecho } from './ritmo.ts';

const LUGARES = {
  deitado: { marcador: 46, titulo: { y: 94, h: 132, maximo: 122 }, texto: { y: 232, h: 62, maximo: 48 }, largura: 1500 },
  emPe: { marcador: 322, titulo: { y: 376, h: 220, maximo: 124 }, texto: { y: 610, h: 100, maximo: 50 }, largura: 940 },
};

export const lugaresDoTexto = (deitado: boolean) => (deitado ? LUGARES.deitado : LUGARES.emPe);

type Props = { titulo: string; texto?: string; entra?: number; duracao: number };

export function Cabecalho({ titulo, texto = '', entra = -1, duracao }: Props) {
  const { t, f, tema, c, u, minimo } = useCena(duracao);
  const l = lugaresDoTexto(f.deitado);
  const q = entra < 0 ? 1 : trecho(t, entra, entra + 0.3);
  const comum = { largura: l.largura * u, centro: f.largura / 2, minimo, subir: (1 - q) * 22 * u };
  if (q <= 0) return null;
  return (
    <div style={{ opacity: q }}>
      {titulo ? <Frase {...comum} texto={titulo} y={l.titulo.y * u} altura={l.titulo.h * u} maximo={l.titulo.maximo * u} fonte={tema.fonte_titulo} peso={tema.peso_titulo ?? 800} cor={c.papel} /> : null}
      {texto ? <Frase {...comum} texto={texto} y={l.texto.y * u} altura={l.texto.h * u} maximo={l.texto.maximo * u} fonte={tema.fonte_corpo} peso={tema.peso_corpo ?? 500} cor={c.papel} /> : null}
    </div>
  );
}

// "2 de 4", sempre no mesmo lugar.
export function Marcador({ numero, avanco, duracao }: { numero: number; avanco: number; duracao: number }) {
  const { f, tema, c, u } = useCena(duracao);
  const y = lugaresDoTexto(f.deitado).marcador * u;
  return (
    <div style={{ position: 'absolute', top: y - 2 * u, left: 0, width: f.largura, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 20 * u }}>
      <span style={{ fontFamily: tema.fonte_chapeu, fontWeight: 700, fontSize: 38 * u, color: c.marca, whiteSpace: 'pre' }}>
        {`${numero} de ${TOTAL_DE_ETAPAS}`}
      </span>
      <span style={{ display: 'flex', gap: 6 * u }}>
        {Array.from({ length: TOTAL_DE_ETAPAS }, (_, i) => {
          const cheio = i < numero - 1 ? 1 : i === numero - 1 ? avanco : 0;
          return (
            <span key={i} style={{ position: 'relative', width: 62 * u, height: 18 * u, border: `${2 * u}px solid ${c.papel}`, boxSizing: 'border-box' }}>
              <span style={{ position: 'absolute', inset: 0, width: `${cheio * 100}%`, background: c.cor1 }} />
            </span>
          );
        })}
      </span>
    </div>
  );
}

// Carimbo de prancha, no canto de baixo do desenho.
export function Carimbo({ duracao }: { duracao: number }) {
  const { f, tema, c, u } = useCena(duracao);
  const celula = { padding: `${5 * u}px ${16 * u}px`, borderRight: `${2 * u}px solid ${c.tinta}`, whiteSpace: 'pre' as const };
  // Deitado, no canto de baixo; em pé, no alto, onde não há desenho.
  const lugar = f.deitado ? { right: 46 * u, bottom: 42 * u } : { left: '50%', transform: 'translateX(-50%)', top: 236 * u };
  return (
    <div style={{ position: 'absolute', ...lugar, display: 'flex', background: c.papel, color: c.tinta, border: `${3 * u}px solid ${c.tinta}`, fontFamily: tema.fonte_chapeu, fontWeight: 700, fontSize: (f.deitado ? 30 : 36) * u }}>
      <span style={celula}>CORTE A-A</span>
      <span style={{ ...celula, borderRight: 'none', background: c.cor1, color: c.sobreMarca }}>SEM ESCALA</span>
    </div>
  );
}
