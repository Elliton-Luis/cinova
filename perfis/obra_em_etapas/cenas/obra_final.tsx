// params: marca="Nome", chamada="O convite", apoio="Texto", aviso="Texto pequeno", obra=
import { Frase } from '../../_base/frase.tsx';
import { txt, type PropsCena } from '../../_base/params.ts';
import { MundoVisto } from './comum/mundo_visto.tsx';
import { Prancha, useCena } from './comum/palco.tsx';
import { lerObra } from './comum/parametros.ts';
import { trecho } from './comum/ritmo.ts';
import { temposDaFinal } from './comum/tempos.ts';

// Todo o texto fica no céu, com 24 px ou mais entre os blocos. Sem apoio, os outros crescem.
const LUGARES = {
  deitado: {
    comApoio: { marca: { y: 14, h: 76 }, chamada: { y: 114, h: 88 }, apoio: { y: 226, h: 40 }, aviso: { y: 290, h: 46 } },
    semApoio: { marca: { y: 20, h: 92 }, chamada: { y: 136, h: 88 }, apoio: { y: 0, h: 0 }, aviso: { y: 256, h: 52 } },
    botao: 1300, aviso: { x: 110, w: 1700 }, largura: 1500,
  },
  emPe: {
    comApoio: { marca: { y: 250, h: 200 }, chamada: { y: 476, h: 180 }, apoio: { y: 688, h: 70 }, aviso: { y: 790, h: 120 } },
    semApoio: { marca: { y: 250, h: 200 }, chamada: { y: 484, h: 180 }, apoio: { y: 0, h: 0 }, aviso: { y: 710, h: 120 } },
    botao: 900, aviso: { x: 60, w: 960 }, largura: 940,
  },
};

export default function ObraFinal({ params, duracao }: PropsCena) {
  const { t, fim, f, c, tema, u, minimo } = useCena(duracao);
  const formato = f.deitado ? LUGARES.deitado : LUGARES.emPe;
  const apoio = txt(params, 'apoio');
  const l = apoio ? formato.comApoio : formato.semApoio;
  const { luz, botao } = temposDaFinal(fim);
  const centro = f.largura / 2;
  const comum = { largura: formato.largura * u, centro };
  const q = trecho(t, botao - 0.3, botao + 0.1);
  const aviso = txt(params, 'aviso');
  return (
    <Prancha>
      <MundoVisto c={c} f={f} obra={lerObra(params)} p={4} vento={0} t={t} luz={trecho(t, luz, luz + 0.5)} />
      <Frase {...comum} texto={txt(params, 'marca')} y={l.marca.y * u} altura={l.marca.h * u} maximo={(f.deitado ? 118 : 138) * u} minimo={minimo} fonte={tema.fonte_titulo} peso={800} cor={c.papel} />
      <div style={{ opacity: q, transform: `scale(${0.94 + 0.06 * q})`, transformOrigin: `${centro}px ${(l.chamada.y + l.chamada.h / 2) * u}px` }}>
        <div style={{ position: 'absolute', left: centro - (formato.botao / 2) * u, top: l.chamada.y * u, width: formato.botao * u, height: l.chamada.h * u, background: c.cor1, border: `${4 * u}px solid ${c.tinta}`, boxShadow: `${8 * u}px ${8 * u}px 0 ${c.tinta}`, boxSizing: 'border-box' }} />
        <Frase texto={txt(params, 'chamada')} y={l.chamada.y * u} altura={l.chamada.h * u} largura={(formato.botao - 70) * u} centro={centro} maximo={(f.deitado ? 58 : 66) * u} minimo={minimo} linhas={f.deitado ? 2 : 4} fonte={tema.fonte_titulo} peso={800} cor={c.sobreMarca} />
      </div>
      {apoio ? <Frase {...comum} texto={apoio} y={l.apoio.y * u} altura={l.apoio.h * u} maximo={40 * u} minimo={minimo} fonte={tema.fonte_corpo} peso={500} cor={c.papel} /> : null}
      {aviso ? (
        <>
          <div style={{ position: 'absolute', left: formato.aviso.x * u, top: l.aviso.y * u, width: formato.aviso.w * u, height: l.aviso.h * u, background: c.tinta }} />
          <Frase texto={aviso} y={l.aviso.y * u} altura={l.aviso.h * u} largura={(formato.aviso.w - 24) * u} centro={(formato.aviso.x + formato.aviso.w / 2) * u} maximo={minimo * 1.1} minimo={minimo} linhas={f.deitado ? 2 : 3} fonte={tema.fonte_chapeu} peso={700} cor={c.papel} />
        </>
      ) : null}
    </Prancha>
  );
}
