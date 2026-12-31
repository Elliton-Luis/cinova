// params: produto="Nome", titulo="Frase", itens="09:00 Ana|Corte;..."
import { txt, type PropsCena } from '../../_base/params.ts';
import { chega, pulso, suave } from './comum/ritmo.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { lerItens, lerTopo } from './comum/parametros.ts';
import { temposDaTela } from './comum/tempos.ts';
import { Titulo } from './comum/texto.tsx';
import { Aparelho } from './interface/aparelho.tsx';
import { Cursor } from './interface/cursor.tsx';
import { medidasDaLista } from './interface/medidas_da_lista.ts';
import { TelaDoApp } from './interface/tela_do_app.tsx';

function Conteudo({ params }: Pick<PropsCena, 'params'>) {
  const { t, fim, tela, deitado, lugar, largura } = useCena();
  const itens = lerItens(params);
  const tempos = temposDaTela(fim, itens.length);
  const faixa = lerTopo(params);
  const botao = medidasDaLista(itens.length, tela, deitado).botao;
  const alvo = { x: tela.x + botao.x + botao.w * 0.72, y: tela.y + botao.y + botao.h * 0.4 };
  const aperto = pulso(t, tempos.toque - 0.06, 0.24);
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.025 * suave(t, 0.4, fim)})`, transformOrigin: `50% ${tela.y + tela.h * 0.4}px` }}>
        <Aparelho montagem={0.85 + 0.15 * chega(t, 0)}>
          <TelaDoApp
            produto={txt(params, 'produto')}
            itens={itens}
            topo={1}
            faixa={faixa}
            rotuloDoBotao={txt(params, 'botao_da_tela', 'Adicionar')}
            botao={chega(t, tempos.botao)}
            aperto={aperto}
            entradaDo={(i) => ({ q: chega(t, tempos.cartoes[i]), dx: i % 2 ? 560 : -560, giro: i % 2 ? 7 : -7 })}
          />
        </Aparelho>
      </div>
      <Titulo {...lugar.titulo} texto={txt(params, 'titulo')} subir={18 * (1 - chega(t, 0))} />
      <Cursor
        rota={[{ x: largura + 80, y: tela.y + tela.h - 40, t: 0 }, { x: largura + 80, y: tela.y + tela.h - 40, t: tempos.toque - 0.62 }, { ...alvo, t: tempos.toque - 0.02 }]}
        cliques={[tempos.toque]} t={t} cor="#FFFFFF" contorno="#0F1115"
      />
    </>
  );
}

export default function LancaTela({ params }: PropsCena) {
  return (
    <Palco>
      <Conteudo params={params} />
    </Palco>
  );
}
