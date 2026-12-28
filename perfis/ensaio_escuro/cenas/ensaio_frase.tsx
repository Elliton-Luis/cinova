import type { ReactNode } from 'react';
import { useVideoConfig } from 'remotion';
import { CreditoSobreObra, Regua, Significado } from './camadas.tsx';
import { ColunaSobreObra, Sombra, useColunaSobreObra } from './sombra.tsx';
import { ObraCheia } from './obra_cheia.tsx';
import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { Cena, Chapeu, useTela } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { useImagem, type ImagemCarregada } from './imagem.ts';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { temposDaFrase } from './tempos_das_cenas.ts';
import { Frase } from './texto.tsx';

type PropsSobre = { params: PropsCena['params']; imagem: ImagemCarregada; movimento: PropsCena['movimento']; em: number; children: ReactNode };

const SobreObra: React.FC<PropsSobre> = ({ params, imagem, movimento, em, children }) => {
  const { area, largura } = useTela();
  return (
    <>
      <ObraCheia params={params} imagem={imagem} em={0} movimento={movimento} />
      <Sombra em={em} />
      <ColunaSobreObra em={em}>{children}</ColunaSobreObra>
      <CreditoSobreObra texto={txt(params, 'credito')} direita={largura - area.left - area.width} alto={area.top} />
    </>
  );
};

const EnsaioFrase: React.FC<PropsCena> = ({ params, duracao, palavras = [], movimento }) => {
  const { fps } = useVideoConfig();
  const tema = useTemaPerfil();
  const { u, deitado, area, minimo } = useTela();
  const imagem = useImagem(txt(params, 'imagem'));
  const [texto, chapeu, resposta] = ['texto', 'chapeu', 'resposta'].map((k) => txt(params, k));
  const [termo, significado] = [txt(params, 'termo'), txt(params, 'significado')];
  const { emChapeu, emTermo, frase, emResposta, risco } = temposDaFrase(params, palavras, { duracao, fps });
  const coluna = useColunaSobreObra();
  const largura = imagem ? coluna.largura : area.width * (deitado ? 0.82 : 1);
  const caixa = { largura: largura * 0.94, minimo, entrelinha: 1.22, larguraDaLetra: LARGURA_DA_LETRA.titulo };
  const tamanho = tamanhoQueCabe(texto, { ...caixa, altura: area.height * (resposta || termo ? 0.42 : 0.66), maxima: (deitado ? 104 : imagem ? 62 : 96) * u });
  const textos = (
    <>
      <Chapeu texto={chapeu} em={emChapeu} largura={largura} />
      <Frase palavras={frase} destaque={txt(params, 'destaque')} risco={risco} tamanho={tamanho} style={{ width: largura }} />
      {imagem || resposta ? null : <Regua em={frase.at(-1)?.inicio ?? 0} />}
      {resposta ? (
        <div style={{ width: largura, marginTop: 30 * u, fontFamily: tema.fonte_titulo, fontWeight: 700, lineHeight: 1.15, fontSize: tamanhoQueCabe(resposta, { ...caixa, altura: area.height * 0.22, maxima: 160 * u }), color: tema.destaque_secundario ?? tema.destaque }}>
          <TextoQueSobe texto={resposta} em={emResposta} />
        </div>
      ) : null}
      <Significado termo={termo} significado={significado} em={emTermo} largura={largura} />
    </>
  );
  const sobre = imagem ? (
    <SobreObra params={params} imagem={imagem} movimento={movimento} em={Math.min(chapeu ? emChapeu : Infinity, frase[0]?.inicio ?? 0)}>{textos}</SobreObra>
  ) : null;
  return <Cena atras={sobre}>{imagem ? null : textos}</Cena>;
};

export default comEntrada(EnsaioFrase);
