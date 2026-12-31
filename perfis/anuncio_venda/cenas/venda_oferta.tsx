// params:
//   marca="Cinova": nome grande (obrigatório)
//   chamada="Peça o seu vídeo": botão que recebe um toque (obrigatório)
//   apoio="": frase curta sob a marca
//   contato="": como falar com a marca
//   aviso="": texto pequeno e legível
//   produto="": desenho grande do que se vende, no lugar do selo
//   fundo=vermelho: creme, tinta, principal, secundaria ou apoio
import { txt, type PropsCena } from '../../_base/params.ts';
import { Cartaz } from './comum/cartaz.tsx';
import { lerProduto } from './comum/parametros.ts';
import { useQuadro, type Caixa } from './comum/quadro.ts';
import { temposDaOferta } from './comum/tempos.ts';
import { Titular } from './comum/titular.tsx';
import { Aviso, FraseDeApoio, LinhaPequena, Selo } from './desenhos/assinatura.tsx';
import { Botao, PONTA_DO_DEDO } from './desenhos/botao.tsx';
import { Produto } from './desenhos/produto.tsx';

type Lugares = { selo: Caixa; marca: Caixa; apoio: Caixa; botao: Caixa; contato: Caixa; aviso: Caixa };

// Com produto: em pé, o desenho vai no alto, no lugar do selo; deitado, duas metades.
function lugaresComProduto(area: Caixa, deitado: boolean): Lugares {
  const { x, y, w, h } = area;
  const colunaX = deitado ? x + Math.round(w * 0.44) : x;
  const colunaW = deitado ? w - Math.round(w * 0.44) : w;
  const coluna = (topo: number, altura: number, largura: number): Caixa => ({ x: colunaX + (colunaW - largura) / 2, y: y + topo, w: largura, h: altura });
  if (deitado) {
    return {
      selo: { x, y: y + 60, w: Math.round(w * 0.42), h: h - 120 },
      marca: coluna(30, 270, colunaW),
      apoio: coluna(330, 90, colunaW),
      botao: coluna(460, 180, colunaW - 60),
      contato: coluna(700, 46, colunaW),
      aviso: coluna(h - 40, 40, colunaW),
    };
  }
  return {
    selo: coluna(0, 440, w),
    marca: coluna(470, 250, w),
    apoio: coluna(735, 150, w),
    botao: coluna(920, 210, w - 60),
    contato: coluna(1155, 50, w),
    aviso: coluna(h - 56, 56, w),
  };
}

// Sem produto, uma coluna só, no eixo da tela, nos dois formatos.
function lugaresComSelo(area: Caixa, deitado: boolean): Lugares {
  const { y, h, x, w } = area;
  const coluna = (topo: number, altura: number, largura: number): Caixa => ({ x: x + (w - largura) / 2, y: y + topo, w: largura, h: altura });
  if (deitado) {
    return {
      selo: coluna(0, 170, w),
      marca: coluna(195, 270, 1400),
      apoio: coluna(490, 76, 1400),
      botao: coluna(610, 170, 900),
      contato: coluna(810, 46, w),
      aviso: coluna(h - 40, 40, w),
    };
  }
  return {
    selo: coluna(10, 260, w),
    marca: coluna(300, 400, w),
    apoio: coluna(720, 180, w),
    botao: coluna(960, 230, w - 60),
    contato: coluna(1225, 50, w),
    aviso: coluna(h - 56, 56, w),
  };
}

export default function VendaOferta({ params, duracao, vez }: PropsCena) {
  const { fps, area, deitado } = useQuadro();
  const produto = lerProduto(params);
  const em = (produto ? lugaresComProduto : lugaresComSelo)(area, deitado);
  const [toque] = temposDaOferta(params, duracao, fps).toque;
  const marca = txt(params, 'marca');
  return (
    <Cartaz params={params} padrao="vermelho" centro={0.3}>
      {(cores) => (
        <>
          {produto ? <Produto nome={produto} caixa={em.selo} fundo={cores.fundo} vez={vez} /> : <Selo marca={marca} caixa={em.selo} cores={cores} />}
          <Titular texto={marca} caixa={em.marca} cores={cores} em={0} maximo={deitado ? 260 : produto ? 230 : 340} />
          <FraseDeApoio texto={txt(params, 'apoio')} caixa={em.apoio} cores={cores} em={10} />
          <Botao texto={txt(params, 'chamada')} caixa={em.botao} cores={cores} em={16} toque={toque} />
          <LinhaPequena texto={txt(params, 'contato')} caixa={em.contato} cores={cores} em={20} corpo={42} />
          <Aviso texto={txt(params, 'aviso')} caixa={em.aviso} cores={cores} ateOndeX={em.botao.x + em.botao.w * PONTA_DO_DEDO} />
        </>
      )}
    </Cartaz>
  );
}
