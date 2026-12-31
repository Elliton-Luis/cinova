// params: titulo="Frase", campo="Rótulo", digitado="Texto", botao="Confirmar"
import { txt, type PropsCena } from '../../_base/params.ts';
import { chega, pulso, suave } from './comum/ritmo.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { letrasDigitadas, temposDaAcao } from './comum/tempos.ts';
import { Titulo } from './comum/texto.tsx';
import { Cursor } from './interface/cursor.tsx';
import { Formulario, medidasDoFormulario } from './interface/formulario.tsx';
import { Teclado } from './interface/teclado.tsx';

function Conteudo({ params }: Pick<PropsCena, 'params'>) {
  const { t, fim, lugar, altura, deitado } = useCena();
  const letras = letrasDigitadas(params);
  const tempos = temposDaAcao(fim, letras.length);
  const p = lugar.painel;
  const m = medidasDoFormulario(p.w, p.h);
  const noCampo = { x: p.x + p.w * 0.62, y: p.y + m.campo.y + m.campo.h * 0.5 };
  const noBotao = { x: p.x + p.w * 0.66, y: p.y + m.botao.y + m.botao.h * 0.5 };
  const fora = { x: p.x + p.w * 0.9, y: p.y + p.h + 60 };
  const teclas = tempos.digita;
  const sobe = chega(t, 0.05) - chega(t, tempos.pronto, 0.5);
  // Sem o teclado, o painel desce para o meio da tela.
  const centro = deitado ? 0 : (altura / 2 - p.y - p.h / 2) * suave(t, tempos.pronto, 0.55);
  return (
    <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.03 * suave(t, 0, fim)})`, transformOrigin: `50% ${p.y + p.h / 2}px` }}>
      <Titulo {...lugar.titulo} texto={txt(params, 'titulo')} subir={18 * (1 - chega(t, 0))} />
      <div style={{ position: 'absolute', transform: `translateY(${centro}px)` }}>
      <Formulario
        cabecalho={txt(params, 'titulo_do_formulario', 'Novo')}
        campo={txt(params, 'campo')}
        escrito={letras.filter((_, i) => t >= teclas[i]).join('')}
        botao={txt(params, 'botao', 'Confirmar')}
        foco={t >= tempos.campo && t < tempos.aperta}
        aperto={pulso(t, tempos.aperta - 0.06, 0.26)}
        pronto={Math.max(0, Math.min(1, (t - tempos.pronto) / 0.4))}
      />
      </div>
      {lugar.teclado ? (
        <div style={{ position: 'absolute', inset: 0, opacity: sobe, transform: `scale(${0.82 + 0.18 * sobe})`, transformOrigin: `50% ${lugar.teclado.y + lugar.teclado.h}px` }}>
          <Teclado onde={lugar.teclado} letras={letras} instantes={teclas} />
        </div>
      ) : null}
      <Cursor
        rota={[{ ...fora, t: 0 }, { ...noCampo, t: tempos.campo - 0.02 }, { x: fora.x, y: noCampo.y + 30, t: tempos.campo + 0.55 }, { x: fora.x, y: noCampo.y + 30, t: tempos.aperta - 0.6 }, { ...noBotao, t: tempos.aperta - 0.02 }]}
        cliques={[tempos.campo, tempos.aperta]} t={t} cor="#FFFFFF" contorno="#0F1115" some={tempos.pronto - 0.1}
      />
    </div>
  );
}

export default function LancaAcao({ params }: PropsCena) {
  return (
    <Palco>
      <Conteudo params={params} />
    </Palco>
  );
}
