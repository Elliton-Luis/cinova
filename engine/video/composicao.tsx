import { AbsoluteFill, Audio, Sequence, staticFile } from 'remotion';
import { ContextoComecoDaCena, ContextoCena, ContextoLegendas, ContextoTemaPerfil } from '../../perfis/_base/params.ts';
import { ComSelos } from '../../perfis/_base/selos_na_tela.tsx';
import { obterCena, obterOverlayLegendaReact } from '../../perfis/registro_cenas.ts';
import type { TimelineProjeto } from '../contratos.ts';
import { listarAtrasos, selosNaImagem, tempoDaCena } from '../roteiro/comeco_vazio.ts';
import { listarQuadrosDeTroca } from '../roteiro/filme_antigo.ts';
import { resolverMovimentos } from '../roteiro/movimento.ts';
import { listarPalavrasDaCena } from '../roteiro/tempo_dos_elementos.ts';
import { FilmeAntigo } from './filme_antigo.tsx';
import { Transicao2D } from './transicoes.tsx';

export const Projeto2D: React.FC<{
  timeline: TimelineProjeto;
  semAudio?: boolean;
  exibirLegendaReact?: boolean;
}> = ({ timeline, semAudio = true, exibirLegendaReact = false }) => {
  const OverlayLegenda =
    exibirLegendaReact && timeline.legendas ? obterOverlayLegendaReact(timeline.legenda.modo) : null;
  const movimentos = resolverMovimentos(timeline.cenas.map((c) => c.params));
  const atrasos = listarAtrasos(timeline);
  return (
    <ContextoTemaPerfil.Provider value={timeline.tema}>
      <ContextoLegendas.Provider value={timeline.legendas}>
        <AbsoluteFill style={{ backgroundColor: timeline.tema.fundo, overflow: 'hidden' }}>
          <FilmeAntigo forca={timeline.filme_antigo ?? 0} trocas={listarQuadrosDeTroca(timeline)}>
            {timeline.cenas.map((c, idx) => {
              const Cena = obterCena(c.tipo);
              const atraso = atrasos[idx];
              // A cena anterior fica até o primeiro elemento desta; os quadros desta seguem contados do áudio.
              const ateOFim = c.duracao + (atrasos[idx + 1] ?? 0);
              const comeco = { atraso, semSegurar: Boolean(tempoDaCena(timeline, idx).semSegurar) };
              return (
                <Sequence key={c.id} name={c.id} from={c.inicio + atraso} durationInFrames={ateOFim - atraso}>
                  <Transicao2D tipo={c.transicao} duracaoFrames={c.duracao - atraso} ehPrimeira={idx === 0}>
                    <Sequence from={-atraso} durationInFrames={ateOFim}>
                      <ContextoCena.Provider value={c.id}>
                        <ContextoComecoDaCena.Provider value={comeco}>
                          <ComSelos selos={selosNaImagem(c, atraso)} params={c.params}>
                            <Cena params={c.params} duracao={c.duracao} palavras={listarPalavrasDaCena(timeline.falas, c)} movimento={movimentos[idx]} vez={c.vez} />
                          </ComSelos>
                        </ContextoComecoDaCena.Provider>
                      </ContextoCena.Provider>
                    </Sequence>
                  </Transicao2D>
                </Sequence>
              );
            })}

            {timeline.vinheta > 0 && (
              <AbsoluteFill
                style={{
                  pointerEvents: 'none',
                  background: `radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,${timeline.vinheta}) 100%)`,
                }}
              />
            )}
          </FilmeAntigo>

          {OverlayLegenda && timeline.falas.length > 0 && (
            <OverlayLegenda falas={timeline.falas} config={timeline.legenda} />
          )}

          {!semAudio && timeline.audio_unico && (
            <Audio src={staticFile(timeline.audio_unico)} />
          )}
        </AbsoluteFill>
      </ContextoLegendas.Provider>
    </ContextoTemaPerfil.Provider>
  );
};
