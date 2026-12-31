// Letras de cartaz: linhas que enchem a caixa, chapa no destaque e risco grosso.
import { useMemo } from 'react';
import { ALTURA_DA_LINHA, diagramarLetras, lerPalavras, type Linha } from './layout_letras.ts';
import { COR, type Fundo } from './paleta.ts';
import { batida, mola, useQuadro, type Caixa } from './quadro.ts';

export type Estilo = { largura: number; peso: number }; // largura da fonte em %, como no CSS
export const CARTAZ: Estilo = { largura: 74, peso: 900 };
export const APOIO: Estilo = { largura: 100, peso: 700 };

export const estiloDaLetra = (e: Estilo) => ({
  fontFamily: 'ArchivoDoc',
  fontWeight: e.peso,
  fontStretch: `${e.largura}%`,
  letterSpacing: '-0.012em',
  whiteSpace: 'pre' as const,
});

// Medida no próprio navegador, com a mesma fonte do desenho.
export function medirTexto(texto: string, estilo: Estilo): number {
  const regua = document.createElement('span');
  Object.assign(regua.style, { ...estiloDaLetra(estilo), position: 'absolute', visibility: 'hidden', fontSize: '100px' });
  regua.textContent = texto;
  document.body.appendChild(regua);
  const largura = regua.offsetWidth;
  regua.remove();
  return Math.max(1, largura);
}

function Risco({ tamanho, cor, progresso }: { tamanho: number; cor: string; progresso: number }) {
  return (
    <div
      style={{
        position: 'absolute', left: -tamanho * 0.06, top: tamanho * 0.5, height: tamanho * 0.14,
        width: `${progresso * 106}%`, background: cor, transform: 'rotate(-3deg)',
        boxShadow: `0 0 0 ${Math.max(3, tamanho * 0.025)}px ${COR.tinta}`,
      }}
    />
  );
}

function LinhaDeCartaz({ linha, cores, alinhar, escala, risco }: { linha: Linha; cores: Fundo; alinhar: 'left' | 'center'; escala: number; risco: number }) {
  const { tamanho, destaque, palavras } = linha;
  const centro = alinhar === 'center';
  return (
    <div style={{ height: tamanho * ALTURA_DA_LINHA, display: 'flex', alignItems: 'center', justifyContent: centro ? 'center' : 'flex-start' }}>
      <div style={{ position: 'relative', transform: `scale(${escala})`, transformOrigin: centro ? 'center' : 'left center' }}>
        {destaque && cores.placa ? (
          <div style={{ position: 'absolute', left: -tamanho * 0.08, right: -tamanho * 0.08, top: -tamanho * 0.05, bottom: -tamanho * 0.05, background: cores.placa }} />
        ) : null}
        <div style={{ position: 'relative', ...estiloDaLetra(CARTAZ), fontSize: tamanho, lineHeight: 1, color: destaque ? cores.destaque : cores.texto }}>
          {palavras.map((p) => p.texto).join(' ')}
        </div>
        {palavras.some((p) => p.riscado) && risco > 0 ? <Risco tamanho={tamanho} cor={cores.risco} progresso={risco} /> : null}
      </div>
    </div>
  );
}

type Props = {
  texto: string;
  destaque?: string;
  riscado?: string;
  caixa: Caixa;
  cores: Fundo;
  alinhar?: 'left' | 'center';
  em?: number; // quadro da entrada
  riscarEm?: number;
  maximo?: number; // maior letra
  larguraMinima?: number;
};

export function Titular({ texto, destaque, riscado, caixa, cores, alinhar = 'center', em = 0, riscarEm, maximo = 420, larguraMinima = 0 }: Props) {
  const { quadro, fps } = useQuadro();
  const linhas = useMemo(() => {
    // A folga cobre a chapa do destaque e a passada da mola.
    const dentro = diagramarLetras(lerPalavras(texto, destaque, riscado), (t) => medirTexto(t, CARTAZ), caixa.w * 0.93, caixa.h, larguraMinima);
    const reduz = Math.min(1, maximo / Math.max(1, ...dentro.map((l) => l.tamanho)));
    return dentro.map((l) => ({ ...l, tamanho: l.tamanho * reduz }));
  }, [texto, destaque, riscado, caixa.w, caixa.h, maximo, larguraMinima]);
  const risco = riscarEm === undefined ? 0 : mola(quadro, fps, riscarEm, 0.5);
  return (
    <div style={{ position: 'absolute', left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
      {linhas.map((linha, i) => {
        const entra = em + i * 4;
        // No quadro 0 a primeira linha já está na tela.
        const escala = quadro < entra ? 0 : batida(quadro, fps, entra, linha.destaque ? 1.07 : 1.04);
        return <LinhaDeCartaz key={i} linha={linha} cores={cores} alinhar={alinhar} escala={escala} risco={risco} />;
      })}
    </div>
  );
}
