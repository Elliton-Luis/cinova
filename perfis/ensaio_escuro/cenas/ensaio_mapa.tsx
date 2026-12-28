import { useCurrentFrame, useVideoConfig } from 'remotion';
import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { Cena, Surge, useEntrada, useEntradas, useTela } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { posicionarMapa, type LugarDoRamo } from './mapa_posicoes.ts';
import { TextoQueSobe, useQuadrosDaSubida } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { estaNoAlerta, lerQuandoDaLista, lerRamos, type Ramo } from './parametros.ts';

type PropsGalho = { ramo: Ramo; lugar: LugarDoRamo; em: number; alerta: boolean; folgado: boolean };

const Galho: React.FC<PropsGalho> = ({ ramo, lugar, em, alerta, folgado }) => {
  const quadro = useCurrentFrame();
  const entrada = useEntrada();
  const tema = useTemaPerfil();
  const { u, minimo } = useTela();
  const [maximoDoTitulo, maximoDoItem] = folgado ? [56 * u, 42 * u] : [44 * u, 36 * u];
  const cor = alerta ? (tema.destaque_secundario ?? tema.destaque) : tema.destaque;
  const titulo = tamanhoQueCabe(ramo.titulo, { largura: lugar.largura, altura: 100 * u, maxima: maximoDoTitulo, minimo, entrelinha: 1.15, larguraDaLetra: 0.6 });
  const item = Math.min(maximoDoItem, ...ramo.itens.map((i) => tamanhoQueCabe(i, { largura: lugar.largura - (lugar.cartao ? 110 : 30) * u, altura: 90 * u, maxima: maximoDoItem, minimo, entrelinha: 1.2, larguraDaLetra: LARGURA_DA_LETRA.corpo })));
  return (
    <>
      <svg width="100%" height="100%" style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <path d={lugar.ligacao} fill="none" stroke={cor} strokeWidth={3 * u} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - entrada(em - 4)} opacity={quadro >= em - 4 ? 0.85 : 0} />
      </svg>
      <div style={{ position: 'absolute', left: lugar.x, top: lugar.y, width: lugar.largura, textAlign: lugar.alinhar, fontFamily: tema.fonte_corpo, ...(lugar.cartao ? { boxSizing: 'border-box', transform: 'translateY(-50%)', padding: 40 * u, border: `${2 * u}px solid ${cor}`, background: 'rgba(22,20,18,.85)', opacity: entrada(em - 3, 14) } : { transform: 'translateY(-32px)' }) }}>
        <Surge em={em} style={{ fontSize: titulo, lineHeight: 1.15, fontWeight: 700, color: cor, minHeight: 56 * u }}><TextoQueSobe texto={ramo.titulo} em={em} /></Surge>
        {ramo.itens.map((texto, i) => (
          <Surge key={i} em={em + ATRASO_DO_ITEM * (i + 1)} style={{ fontSize: item, lineHeight: 1.2, marginTop: 14 * u, padding: lugar.alinhar === 'right' ? `0 ${22 * u}px 0 0` : `0 0 0 ${22 * u}px`, [lugar.alinhar === 'right' ? 'borderRight' : 'borderLeft']: `${3 * u}px solid ${cor}` }}>
            <TextoQueSobe texto={texto} em={em + ATRASO_DO_ITEM * (i + 1)} />
          </Surge>
        ))}
      </div>
    </>
  );
};

const PRAZO_ANTES_DO_FIM_S = 0.7;
const ATRASO_DO_ITEM = 5;

const EnsaioMapa: React.FC<PropsCena> = ({ params, duracao, palavras = [] }) => {
  const { fps } = useVideoConfig();
  const subida = useQuadrosDaSubida();
  const tema = useTemaPerfil();
  const { u, deitado, area, minimo } = useTela();
  const centro = txt(params, 'centro');
  const ramos = lerRamos(txt(params, 'ramos'));
  const quando = lerQuandoDaLista(txt(params, 'quando_ramos'));
  const [emCentro, ...emRamos] = useEntradas(
    [{ texto: centro, quando: txt(params, 'quando_centro'), noComeco: true }, ...ramos.map((r, i) => ({ texto: r.titulo || r.itens.join(' '), quando: quando[i] }))],
    palavras,
    duracao,
  );
  // O último item do ramo termina de subir antes do prazo da cena.
  const prazo = duracao - Math.ceil(PRAZO_ANTES_DO_FIM_S * fps) - 1;
  const mapa = posicionarMapa(ramos.length, area, u, deitado);
  const caixa = mapa.centro;
  const tamanho = tamanhoQueCabe(centro, { largura: caixa.largura - 100 * u, altura: caixa.altura - 36 * u, maxima: 60 * u, minimo, entrelinha: 1.08, larguraDaLetra: LARGURA_DA_LETRA.titulo * 1.1 });
  return (
    <Cena>
      <div style={{ position: 'relative', width: area.width, height: area.height, flexShrink: 0 }}>
        {ramos.map((r, i) => (
          <Galho key={i} ramo={r} lugar={mapa.ramos[i]} em={Math.min(emRamos[i], prazo - ATRASO_DO_ITEM * r.itens.length - subida)} alerta={estaNoAlerta(r.titulo, txt(params, 'alerta'))} folgado={!deitado && ramos.length <= 2} />
        ))}
        <Surge em={emCentro} style={{ position: 'absolute', left: caixa.x, top: caixa.y, width: caixa.largura, height: caixa.altura, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tema.texto, color: tema.fundo, borderRadius: 12 * u, fontFamily: tema.fonte_titulo, fontWeight: 700, fontSize: tamanho, lineHeight: 1.08, textAlign: 'center', boxShadow: `0 ${24 * u}px ${70 * u}px rgba(0,0,0,.6)` }}>
          <div style={{ maxWidth: caixa.largura - 80 * u }}><TextoQueSobe texto={centro} em={emCentro} /></div>
        </Surge>
      </div>
    </Cena>
  );
};

export default comEntrada(EnsaioMapa);
