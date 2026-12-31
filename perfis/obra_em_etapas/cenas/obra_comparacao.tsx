// params: titulo="Título", antes="Antes", depois="Depois", obra=casa|predio|rua
import { txt, type PropsCena } from '../../_base/params.ts';
import { MundoVisto } from './comum/mundo_visto.tsx';
import { cameraDa } from './comum/mundo.ts';
import { Prancha, useCena } from './comum/palco.tsx';
import { lerObra } from './comum/parametros.ts';
import { entre, trecho } from './comum/ritmo.ts';
import { temposDaComparacao } from './comum/tempos.ts';
import { Cabecalho, Carimbo } from './comum/textos.tsx';

export default function ObraComparacao({ params, duracao }: PropsCena) {
  const { t, fim, vento, f, c, tema, u, pequeno } = useCena(duracao);
  const obra = lerObra(params);
  const { vai, volta, sai } = temposDaComparacao(fim);
  // A linha sai da borda, mostra o antes quase inteiro, volta ao eixo e vai embora.
  const escondida = -30 * u;
  const ida = entre(escondida, f.largura * 0.86, trecho(t, vai[0], vai[1]));
  const linha = entre(entre(ida, f.largura / 2, trecho(t, volta[0], volta[1])), escondida, trecho(t, sai[0], sai[1]));
  const comum = { c, f, obra, vento, t };
  const topo = (f.deitado ? 318 : 850) * u;
  const { chao } = cameraDa(f, obra, 4);
  const etiqueta = (texto: string, x: number, lado: number, mostra: number) =>
    texto ? (
      <div style={{ position: 'absolute', top: topo, left: x, transform: `translateX(${lado}%)`, opacity: mostra, background: c.papel, color: c.tinta, border: `${3 * u}px solid ${c.tinta}`, padding: `${10 * u}px ${26 * u}px`, fontFamily: tema.fonte_chapeu, fontWeight: 700, fontSize: pequeno * 1.5, whiteSpace: 'pre' }}>
        {texto}
      </div>
    ) : null;
  return (
    <Prancha>
      <MundoVisto {...comum} p={4} />
      <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 ${Math.max(0, f.largura - linha)}px 0 0)` }}>
        <MundoVisto {...comum} p={0} pDaCamera={4} />
      </div>
      {etiqueta(txt(params, 'antes'), f.largura * (f.deitado ? 0.13 : 0.2), -50, trecho(linha, f.largura * 0.22, f.largura * 0.36))}
      {etiqueta(txt(params, 'depois'), f.largura * (f.deitado ? 0.87 : 0.8), -50, trecho(linha, 0, 90) * (1 - trecho(linha, f.largura * 0.66, f.largura * 0.76)))}
      {linha > 0 ? (
        <svg width={f.largura} height={f.altura} style={{ position: 'absolute' }}>
          <path d={`M${linha} ${(f.deitado ? 300 : 820) * u} V${f.altura}`} stroke={c.tinta} strokeWidth={14 * u} />
          <path d={`M${linha} ${(f.deitado ? 300 : 820) * u} V${f.altura}`} stroke={c.cor1} strokeWidth={8 * u} />
          <g transform={`translate(${linha} ${chao}) scale(${u})`}>
            <circle r={34} fill={c.cor1} stroke={c.tinta} strokeWidth={4} />
            <path d="M-8 -12 L-20 0 L-8 12 M8 -12 L20 0 L8 12" fill="none" stroke={c.tinta} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      ) : null}
      <Cabecalho titulo={txt(params, 'titulo')} duracao={duracao} />
      <Carimbo duracao={duracao} />
    </Prancha>
  );
}
