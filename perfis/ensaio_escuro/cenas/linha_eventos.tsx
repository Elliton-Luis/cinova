import { useTemaPerfil } from '../../_base/params.ts';
import { Surge, useEntrada, useTela } from './comum.tsx';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import type { Evento } from './parametros.ts';

type PropsEvento = { evento: Evento; indice: number; total: number; altura: number; em: number; alerta: boolean };

function useEvento({ evento, em, alerta }: PropsEvento, largura: number, altura: number) {
  const { deitado } = useTela();
  const tema = useTemaPerfil();
  const { u, minimo, pequeno } = useTela();
  const e = useEntrada()(em - 2, 10);
  const cor = alerta ? (tema.destaque_secundario ?? tema.destaque) : tema.destaque;
  const tamanho = tamanhoQueCabe(evento.texto, { largura, altura, maxima: (deitado ? 38 : 46) * u, minimo, entrelinha: 1.28, larguraDaLetra: LARGURA_DA_LETRA.corpo });
  const data = (
    <div style={{ fontFamily: tema.fonte_chapeu, fontSize: Math.max(pequeno, Math.min((deitado ? 52 : 60) * u, largura / Math.max(1, evento.data.length * 0.62))), lineHeight: 1.2, color: cor }}><TextoQueSobe texto={evento.data} em={em} /></div>
  );
  const texto = <div style={{ fontFamily: tema.fonte_corpo, fontSize: tamanho, lineHeight: 1.28 }}><TextoQueSobe texto={evento.texto} em={em} /></div>;
  const ponto = { position: 'absolute' as const, width: 24 * u, height: 24 * u, borderRadius: '50%', background: cor, transform: `scale(${e})` };
  return { u, cor, e, data, texto, ponto };
}

// Os eventos se alternam acima e abaixo da linha, para cada texto ter mais largura.
export const EventoDeitado: React.FC<PropsEvento> = (props) => {
  const { area, u } = useTela();
  const passo = area.width / props.total;
  const largura = Math.min(520 * u, passo * (props.total > 2 ? 1.6 : 0.9));
  const meio = props.altura / 2;
  const { cor, e, data, texto, ponto } = useEvento(props, largura, meio - 150 * u);
  const x = passo * (props.indice + 0.5);
  const acima = props.indice % 2 === 0;
  const esquerda = Math.min(area.width - largura, Math.max(0, x - largura / 2));
  return (
    <>
      <div style={{ ...ponto, left: x - 12 * u, top: meio - 10.5 * u }} />
      <div style={{ position: 'absolute', left: x - 1.5 * u, width: 3 * u, height: 50 * u * e, top: acima ? meio - 62 * u : meio + 16 * u, background: cor }} />
      <Surge em={props.em} style={{ position: 'absolute', left: esquerda, width: largura, ...(acima ? { bottom: meio + 76 * u } : { top: meio + 80 * u }), display: 'flex', flexDirection: acima ? 'column-reverse' : 'column', gap: 12 * u }}>
        {data}
        {texto}
      </Surge>
    </>
  );
};

export const EventoEmPe: React.FC<PropsEvento> = (props) => {
  const { area, u } = useTela();
  const passo = Math.min(230 * u, props.altura / props.total);
  const largura = area.width - 100 * u;
  const { data, texto, ponto } = useEvento(props, largura, passo - 80 * u);
  const y = (props.altura - passo * props.total) / 2 + passo * props.indice;
  return (
    <>
      <div style={{ ...ponto, left: 13.5 * u, top: y + 14 * u }} />
      <Surge em={props.em} style={{ position: 'absolute', left: 90 * u, top: y, width: largura }}>
        {data}
        {texto}
      </Surge>
    </>
  );
};
