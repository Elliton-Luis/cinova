// params: titulo="Frase", itens="...", novo="16:00 Diego|Corte", aviso_na_tela="Frase", produto="Nome"
import { txt, type PropsCena } from '../../_base/params.ts';
import { chega, suave } from './comum/ritmo.ts';
import { Palco, useCena } from './comum/palco.tsx';
import { lerItem, lerItens, lerTopo } from './comum/parametros.ts';
import { temposDoResultado } from './comum/tempos.ts';
import { Titulo } from './comum/texto.tsx';
import { Aparelho } from './interface/aparelho.tsx';
import { Aviso } from './interface/aviso.tsx';
import { medidasDaLista } from './interface/medidas_da_lista.ts';
import { TelaDoApp } from './interface/tela_do_app.tsx';

function Conteudo({ params }: Pick<PropsCena, 'params'>) {
  const { t, fim, lugar, tela, deitado } = useCena();
  const antigos = lerItens(params);
  const novo = txt(params, 'novo').trim();
  const itens = novo ? [...antigos, lerItem(novo)] : antigos;
  const tempos = temposDoResultado(fim);
  const entra = chega(t, tempos.novo, 0.65);
  const chegou = chega(t, tempos.aviso, 0.6);
  const faixa = lerTopo(params);
  const lista = medidasDaLista(itens.length, tela, deitado, faixa.tipo === 'nenhum');
  const doNovo = tela.y + lista.y + antigos.length * lista.passo + lista.altura / 2;
  const badalo = t > tempos.aviso ? 18 * Math.sin((t - tempos.aviso) * 24) * Math.exp(-(t - tempos.aviso) * 3.5) : 0;
  const produto = txt(params, 'produto', 'Hoje');
  const largura = deitado ? 880 : 940;
  // Sem a faixa de dias ou de abas, o aviso fica mais baixo para não tampar o primeiro cartão.
  const alto = deitado ? { y: 4, h: 156 } : lista.comFaixa ? { y: 72, h: 236 } : { y: 56, h: 142 };
  return (
    <>
      <div style={{ position: 'absolute', inset: 0, transform: `scale(${1 + 0.03 * suave(t, tempos.perto, fim - tempos.perto)})`, transformOrigin: `50% ${doNovo}px` }}>
        <Aparelho>
          <TelaDoApp
            produto={produto} itens={itens} topo={1} botao={1}
            faixa={faixa} rotuloDoBotao={txt(params, 'botao_da_tela', 'Adicionar')}
            indiceNovo={novo ? antigos.length : undefined}
            coberto={txt(params, 'aviso_na_tela') ? Math.min(1, chegou * 2.5) : 0}
            entradaDo={(i) => (novo && i === antigos.length ? { q: entra, dy: 60, dx: 760, giro: -8 } : { q: 1 })}
          />
        </Aparelho>
      {txt(params, 'aviso_na_tela') ? (
        <Aviso texto={txt(params, 'aviso_na_tela')} origem={txt(params, 'produto', 'Agora')} x={deitado ? tela.x + tela.w - largura + 80 : (1080 - largura) / 2} y={tela.y + alto.y} w={largura} h={alto.h} q={chegou} badalo={badalo} />
      ) : null}
      </div>
      <Titulo {...lugar.titulo} texto={txt(params, 'titulo')} subir={18 * (1 - chega(t, 0))} />
    </>
  );
}

export default function LancaResultado({ params }: PropsCena) {
  return (
    <Palco>
      <Conteudo params={params} />
    </Palco>
  );
}
