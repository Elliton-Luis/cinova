// Onde cada selo fica e como entra e sai, por cima da cena.
import { useContext, type CSSProperties, type ReactNode } from 'react';
import { AbsoluteFill, random, useCurrentFrame } from 'remotion';
import type { LugarDoSelo, SeloTimeline } from '../../engine/contratos.ts';
import { temObra } from './leitura_de_params.ts';
import { ContextoCena } from './params.ts';
import { BORDA_DO_PRINT, CARTA, SeloDeCarta, SeloDePrint } from './selo.tsx';
import { ContextoComSelo, ContextoEspacoDoSelo, useTela } from './tela.ts';

// De maior para o tamanho certo, como quem bate um carimbo.
const ESCALAS_DA_ENTRADA = [1.32, 1.2, 1.09, 1, 0.975, 0.99, 1];
const QUADROS_DA_ENTRADA_VISIVEL = 3;
const QUADROS_DA_SAIDA = 6;
const INCLINACAO_DA_CARTA = 4;
// Sobre a obra, o print não passa dela: nem para o texto ao lado, nem para o texto de baixo em 9:16.
const PRINT_SOBRE_A_OBRA = { largura: 640, altura_deitado: 420, altura_em_pe: 220, largura_de_cada_um_de_dois: 300 };
// Junto de um texto sem obra, o selo diminui para a letra continuar legível.
const CARTA_MENOR = 200; // largura
const PRINT_JUNTO = { ao_lado: { largura: 400, altura: 420 }, acima_deitado: { largura: 420, altura: 220 }, acima_em_pe: { largura: 420, altura: 320 } };
const ESCALA_DO_TEXTO = { com_logo: 0.87, com_print_ou_dois: 0.76 };
const MARGEM_JUNTO = 40;
const VAO_JUNTO = 20;
const TOPO_JUNTO = { deitado: 30, em_pe: 110 };
const VAO = 40;
const ABAIXO_DO_CREDITO = 80;
const ACIMA_DA_LEGENDA = 10;

type Tela = ReturnType<typeof useTela>;

// `junto`: o selo divide a tela com o texto. Em 16:9 um selo fica ao lado; os outros ficam acima.
type Arranjo = { junto: boolean; dividido: boolean };
const ficaAcima = ({ junto, dividido }: Arranjo, deitado: boolean): boolean => junto && (dividido || !deitado);

function posicionar(lugar: LugarDoSelo, { u, deitado, area, largura, altura }: Tela, arranjo: Arranjo): CSSProperties {
  const direita = arranjo.junto ? MARGEM_JUNTO * u : largura - area.left - area.width;
  if (ficaAcima(arranjo, deitado)) return { right: direita, top: (deitado ? TOPO_JUNTO.deitado : TOPO_JUNTO.em_pe) * u };
  const alto = area.top + ABAIXO_DO_CREDITO * u;
  const meio = area.top + area.height / 2;
  const lugares: Record<LugarDoSelo, CSSProperties> = {
    alto_esquerda: { left: area.left, top: alto },
    alto_direita: { right: direita, top: alto },
    baixo_direita: { right: direita, bottom: altura - area.top - area.height + ACIMA_DA_LEGENDA * u },
    direita: { right: direita, top: meio, translate: '0 -50%' },
    centro: { left: area.left + area.width / 2, top: meio, translate: '-50% -50%' },
  };
  return lugares[lugar];
}

const Batida: React.FC<{ selo: SeloTimeline; graus: number; children: ReactNode }> = ({ selo, graus, children }) => {
  const quadro = useCurrentFrame();
  const passo = quadro - selo.entra;
  const restam = selo.fica_na_tela ? QUADROS_DA_SAIDA : selo.sai - quadro;
  const visivel = passo >= 0 && restam > 0;
  const opacidade = visivel ? Math.min(1, (passo + 1) / QUADROS_DA_ENTRADA_VISIVEL, restam / QUADROS_DA_SAIDA) : 0;
  const escala = ESCALAS_DA_ENTRADA[Math.min(Math.max(passo, 0), ESCALAS_DA_ENTRADA.length - 1)];
  return <div style={{ flexShrink: 0, opacity: opacidade, transform: `rotate(${graus}deg) scale(${escala})` }}>{children}</div>;
};

function inclinar(selo: SeloTimeline, semente: string): number {
  if (selo.tipo === 'carta') return INCLINACAO_DA_CARTA;
  const lado = random(`${semente}:lado`) < 0.5 ? -1 : 1;
  return lado * (1.5 + random(`${semente}:graus`) * 2.5);
}

function caixaDoPrint({ u, deitado }: Tela, arranjo: Arranjo): { largura: number; altura: number } {
  if (arranjo.junto) {
    const caixa = !ficaAcima(arranjo, deitado) ? PRINT_JUNTO.ao_lado : deitado ? PRINT_JUNTO.acima_deitado : PRINT_JUNTO.acima_em_pe;
    return { largura: caixa.largura * u, altura: caixa.altura * u };
  }
  const { largura, largura_de_cada_um_de_dois, altura_deitado, altura_em_pe } = PRINT_SOBRE_A_OBRA;
  return { largura: (arranjo.dividido ? largura_de_cada_um_de_dois : largura) * u, altura: (deitado ? altura_deitado : altura_em_pe) * u };
}

const UmSelo: React.FC<{ selo: SeloTimeline; semente: string; arranjo: Arranjo }> = ({ selo, semente, arranjo }) => {
  const tela = useTela();
  // Em 9:16 o texto longo sobe até perto do selo: a carta também é menor.
  const u = arranjo.junto || !tela.deitado ? (tela.u * CARTA_MENOR) / CARTA.largura : tela.u;
  const caixa = caixaDoPrint(tela, arranjo);
  return (
    <Batida selo={selo} graus={inclinar(selo, semente)}>
      {selo.tipo === 'carta' ? (
        <SeloDeCarta imagem={selo.imagem} id={semente} u={u} />
      ) : (
        <SeloDePrint imagem={selo.imagem} u={tela.u} larguraMaxima={caixa.largura} alturaMaxima={caixa.altura} />
      )}
    </Batida>
  );
};

const ladoDoLugar = (lugar: LugarDoSelo): 'esquerda' | 'direita' | 'centro' =>
  lugar === 'centro' ? 'centro' : lugar === 'alto_esquerda' ? 'esquerda' : 'direita';

// Dois selos juntos na tela ficam numa fileira no lugar do primeiro, salvo se já estão em lados opostos.
function agrupar(selos: SeloTimeline[]): { grupos: number[][]; dividido: boolean } {
  const [a, b] = selos;
  const juntos = Boolean(b) && a.entra < b.sai && b.entra < a.sai;
  if (!juntos) return { grupos: selos.map((_, i) => [i]), dividido: false };
  const lados = [ladoDoLugar(a.lugar), ladoDoLugar(b.lugar)];
  const opostos = lados.includes('esquerda') && lados.includes('direita');
  return { grupos: opostos ? [[0], [1]] : [[0, 1]], dividido: true };
}

// Sem obra para cobrir, o conteúdo encolhe para longe do selo, sem passar do mínimo de leitura.
function cederEspaco(selos: SeloTimeline[], { deitado }: Tela, arranjo: Arranjo): CSSProperties {
  const soLogo = !arranjo.dividido && selos.every((s) => s.tipo === 'carta');
  const escala = soLogo ? ESCALA_DO_TEXTO.com_logo : ESCALA_DO_TEXTO.com_print_ou_dois;
  return { transform: `scale(${escala})`, transformOrigin: ficaAcima(arranjo, deitado) ? 'center bottom' : 'left center' };
}

type PropsSelos = { selos?: SeloTimeline[]; params: Record<string, unknown>; children: ReactNode };

// A cena por baixo e os selos por cima dela.
export const ComSelos: React.FC<PropsSelos> = ({ selos, params, children }) => {
  const tela = useTela();
  const cena = useContext(ContextoCena);
  if (!selos?.length) return <>{children}</>;
  const { grupos, dividido } = agrupar(selos);
  const arranjo = { junto: !temObra(params) && selos.some((s) => s.lugar_padrao), dividido };
  const espaco = arranjo.junto ? cederEspaco(selos.filter((s) => s.lugar_padrao), tela, arranjo) : {};
  return (
    <>
      <ContextoComSelo.Provider value={selos.some((s) => s.lugar_padrao)}>
        <ContextoEspacoDoSelo.Provider value={espaco}>{children}</ContextoEspacoDoSelo.Provider>
      </ContextoComSelo.Provider>
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {grupos.map((grupo) => {
          const { lugar, lugar_padrao } = selos[grupo[0]];
          const doGrupo = { dividido, junto: arranjo.junto && Boolean(lugar_padrao) };
          const paraEsquerda = ficaAcima(doGrupo, tela.deitado) || ladoDoLugar(lugar) === 'direita';
          const vao = (doGrupo.junto ? VAO_JUNTO : VAO) * tela.u;
          return (
            <div key={grupo[0]} style={{ position: 'absolute', display: 'flex', alignItems: 'center', gap: vao, width: 'max-content', flexDirection: paraEsquerda ? 'row-reverse' : 'row', ...posicionar(lugar, tela, doGrupo) }}>
              {grupo.map((i) => <UmSelo key={i} selo={selos[i]} semente={`${cena}-${i}`} arranjo={doGrupo} />)}
            </div>
          );
        })}
      </AbsoluteFill>
    </>
  );
};
