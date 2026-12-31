// Uma mensagem de cliente: bilhete com contorno e a marca de quem mandou.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { COR } from '../comum/paleta.ts';
import { APOIO, estiloDaLetra, medirTexto } from '../comum/titular.tsx';
import { CONTORNO } from './traco.tsx';

export function Mensagem({ texto, ordem, largura, altura }: { texto: string; ordem: number; largura: number; altura: number }) {
  const { COR: C } = usePaleta();
  const deQuem = [C.vermelho, C.amarelo, C.verde, C.tinta, C.vermelho];
  const foto = altura * 0.66;
  const corpo = Math.min(altura * 0.43, ((largura - foto - 90) / medirTexto(texto, APOIO)) * 100);
  return (
    <div style={{ width: largura, height: altura, background: COR.branco, border: `6px solid ${COR.tinta}`, borderRadius: 26, boxSizing: 'border-box', boxShadow: `0 10px 0 ${COR.tinta}`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, padding: '0 22px' }}>
      <svg viewBox="-50 -50 100 100" width={foto} height={foto} style={{ flex: 'none' }}>
        <circle r={45} fill={deQuem[ordem % deQuem.length]} {...CONTORNO} strokeWidth={6} />
        <circle cy={-9} r={15} fill={COR.creme} />
        <path d="M-25 30 q25 -38 50 0 z" fill={COR.creme} />
      </svg>
      <div style={{ color: COR.tinta, ...estiloDaLetra(APOIO), fontSize: corpo }}>{texto}</div>
    </div>
  );
}
