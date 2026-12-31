// params: itens="valor|rótulo;valor|rótulo" (1 a 3), fonte="Origem", obra=
import { Frase } from '../../_base/frase.tsx';
import { txt, type PropsCena } from '../../_base/params.ts';
import { MundoVisto } from './comum/mundo_visto.tsx';
import { Prancha, useCena } from './comum/palco.tsx';
import { lerItens, lerObra } from './comum/parametros.ts';
import { trecho } from './comum/ritmo.ts';
import { Carimbo } from './comum/textos.tsx';

function lugarDoCartao(deitado: boolean, i: number, total: number) {
  if (deitado) {
    const largura = 500;
    return { x: 960 - (total * largura + (total - 1) * 40) / 2 + i * (largura + 40), y: 40, largura, altura: 230 };
  }
  return { x: 90, y: 320 + i * 205, largura: 900, altura: 190 };
}

export default function ObraDados({ params, duracao }: PropsCena) {
  const { t, vento, f, c, tema, u, minimo } = useCena(duracao);
  const itens = lerItens(params);
  const fonte = txt(params, 'fonte');
  return (
    <Prancha>
      <MundoVisto c={c} f={f} obra={lerObra(params)} p={4} vento={vento} t={t} />
      {itens.map(({ valor, rotulo }, i) => {
        const q = i === 0 ? 1 : trecho(t, 0.2 + i * 0.4, 0.55 + i * 0.4);
        const l = lugarDoCartao(f.deitado, i, itens.length);
        const [x, y, largura, altura] = [l.x * u, l.y * u, l.largura * u, l.altura * u];
        // O número em cima e o rótulo embaixo: os dois têm a largura toda do cartão.
        const dentro = { largura: largura - 40 * u, centro: x + largura / 2 };
        const valorEm = { ...dentro, y: y + 14 * u, altura: rotulo ? altura * 0.48 : altura - 14 * u };
        const rotuloEm = { ...dentro, y: y + altura * 0.55, altura: altura * 0.45 };
        return (
          <div key={i} style={{ opacity: q, transform: `translateY(${(1 - q) * 24 * u}px)` }}>
            <div style={{ position: 'absolute', left: x, top: y, width: largura, height: altura, background: c.papel, border: `${3 * u}px solid ${c.tinta}`, borderTop: `${14 * u}px solid ${c.cor1}`, boxSizing: 'border-box' }} />
            <Frase {...valorEm} texto={valor} fonte={tema.fonte_numero} peso={800} cor={c.tinta} maximo={(f.deitado ? 112 : 92) * u} minimo={minimo} />
            {rotulo ? <Frase {...rotuloEm} texto={rotulo} fonte={tema.fonte_chapeu} peso={700} cor={c.tinta} maximo={minimo * 1.15} minimo={minimo} /> : null}
          </div>
        );
      })}
      {fonte ? <Frase texto={fonte} y={(f.deitado ? 280 : 940) * u} altura={50 * u} largura={(f.deitado ? 1500 : 940) * u} centro={f.largura / 2} fonte={tema.fonte_corpo} peso={500} cor={c.papel} maximo={minimo * 1.1} minimo={minimo} /> : null}
      <Carimbo duracao={duracao} />
    </Prancha>
  );
}
