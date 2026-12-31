// Teclado do celular: a tecla digitada afunda e mostra o balão.
import type { Retangulo } from '../comum/quadro.ts';
import { useCena } from '../comum/palco.tsx';
import { pulso } from '../comum/ritmo.ts';
import { posto } from './aparelho.tsx';
import { Icone } from './icones.tsx';

const FILEIRAS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const TECLA = { w: 90, h: 100, vao: 10, linha: 122, topo: 30 };

const semAcento = (letra: string): string => letra.normalize('NFD').charAt(0).toUpperCase();

type Props = { onde: Retangulo; letras: string[]; instantes: number[] };

export function Teclado({ onde, letras, instantes }: Props) {
  const { t, c, minimo } = useCena();
  const aperto = (tecla: string) => Math.max(0, ...letras.map((l, i) => (semAcento(l) === tecla ? pulso(t, instantes[i] - 0.05, 0.24) : 0)));
  const tecla = (chave: string, x: number, y: number, w: number, conteudo: React.ReactNode, q = 0) => (
    <div key={chave} style={{ position: 'absolute', left: x, top: y - 36 * q, width: w, height: TECLA.h + 36 * q, borderRadius: 18, background: q > 0.05 ? c.cor1 : c.branco, boxShadow: `0 5px 0 ${c.cinza}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: minimo + 12 + 20 * q, fontWeight: q > 0.05 ? 800 : 500, color: q > 0.05 ? c.sobreCor1 : c.tinta, zIndex: q > 0 ? 1 : 0 }}>
      {conteudo}
    </div>
  );
  return (
    <div style={{ ...posto(onde), background: c.linha }}>
      {FILEIRAS.flatMap((fileira, linha) => {
        const x0 = (onde.w - fileira.length * (TECLA.w + TECLA.vao) + TECLA.vao) / 2;
        return Array.from(fileira).map((l, i) => tecla(l, x0 + i * (TECLA.w + TECLA.vao), TECLA.topo + linha * TECLA.linha, TECLA.w, l, aperto(l)));
      })}
      {tecla('apagar', onde.w - 130, TECLA.topo + 2 * TECLA.linha, 110, <Icone nome="apagar" tamanho={50} cor={c.tinta} />)}
      {tecla('espaco', 250, TECLA.topo + 3 * TECLA.linha, onde.w - 500, 'espaço', aperto(' '))}
    </div>
  );
}
