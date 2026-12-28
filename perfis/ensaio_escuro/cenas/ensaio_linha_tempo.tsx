import { normalizarPalavra } from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { Cena, Surge, useEntrada, useEntradas, useTela } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { estaNoAlerta, lerEventos, lerQuandoDaLista } from './parametros.ts';
import { EventoDeitado, EventoEmPe } from './linha_eventos.tsx';

const EnsaioLinhaTempo: React.FC<PropsCena> = ({ params, duracao, palavras = [] }) => {
  const entrada = useEntrada();
  const tema = useTemaPerfil();
  const { u, deitado, legendas, area, minimo } = useTela();
  const titulo = txt(params, 'titulo');
  const subtitulo = txt(params, 'subtitulo');
  const eventos = lerEventos(txt(params, 'eventos'));
  const quando = lerQuandoDaLista(txt(params, 'quando_eventos'));
  const foiDita = (data: string) => palavras.some((p) => normalizarPalavra(p.texto) === normalizarPalavra(data));
  const [emTitulo, emSubtitulo, ...emEventos] = useEntradas(
    [
      { texto: titulo, quando: txt(params, 'quando_titulo'), noComeco: true },
      { texto: subtitulo, quando: txt(params, 'quando_subtitulo') },
      // A data é a âncora do evento; sem ela na fala, vale o texto.
      ...eventos.map((e, i) => ({ texto: foiDita(e.data) || !e.texto ? e.data : e.texto, quando: quando[i] })),
    ],
    palavras,
    duracao,
  );
  const Evento = deitado ? EventoDeitado : EventoEmPe;
  const tamanhoTitulo = tamanhoQueCabe(titulo, { largura: area.width, altura: (deitado ? 90 : 210) * u, maxima: (deitado ? 72 : 76) * u, minimo, entrelinha: 1.14, larguraDaLetra: LARGURA_DA_LETRA.titulo });
  const tamanhoSubtitulo = tamanhoQueCabe(subtitulo, { largura: area.width, altura: 100 * u, maxima: (deitado ? 34 : 40) * u, minimo, entrelinha: 1.3, larguraDaLetra: LARGURA_DA_LETRA.corpo });
  const corpo = Math.min(area.height - (deitado ? 200 : 320) * u, (deitado ? 640 : 1100) * u);
  const linha = entrada(emTitulo + 4, 20);
  return (
    <Cena style={{ justifyContent: legendas ? 'flex-start' : 'center' }}>
      <Surge em={emTitulo} style={{ fontFamily: tema.fonte_titulo, fontWeight: 400, fontSize: tamanhoTitulo, lineHeight: 1.14, textWrap: 'balance' }}><TextoQueSobe texto={titulo} em={emTitulo} /></Surge>
      <Surge em={emSubtitulo} style={{ fontFamily: tema.fonte_corpo, fontSize: tamanhoSubtitulo, lineHeight: 1.3, color: tema.texto_suave, marginTop: 14 * u }}><TextoQueSobe texto={subtitulo} em={emSubtitulo} /></Surge>
      <div style={{ position: 'relative', width: area.width, height: corpo, marginTop: legendas ? 'auto' : 30 * u, flexShrink: 0, textAlign: deitado ? 'center' : 'left' }}>
        <div style={{ position: 'absolute', background: tema.texto_suave, opacity: 0.6, ...(deitado ? { left: 0, top: corpo / 2, height: 3 * u, width: area.width * linha } : { left: 24 * u, top: 0, width: 3 * u, height: corpo * linha }) }} />
        {eventos.map((e, i) => (
          <Evento key={i} evento={e} indice={i} total={eventos.length} altura={corpo} em={emEventos[i]} alerta={estaNoAlerta(e.data, txt(params, 'alerta'))} />
        ))}
      </div>
    </Cena>
  );
};

export default comEntrada(EnsaioLinhaTempo);
