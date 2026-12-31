// Comando `plano`: a tabela das cenas e os avisos, antes de qualquer render.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { montarBaseDoProjeto, montarBaseDoRoteiro, type BaseDoPlano } from '../engine/ciclo/plano_do_projeto.ts';
import { conferirFala, lerTranscricaoDoProjeto } from '../engine/ciclo/transcricao_do_projeto.ts';
import { lerRoteirosDosProjetos } from '../engine/ciclo/roteiros_dos_projetos.ts';
import { separarProjetos } from '../engine/ciclo/orquestrador.ts';
import { avisarSobreRepeticao } from '../engine/midia/avisos_de_repeticao.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { listarAvisosDeRitmoDoTexto } from '../engine/roteiro/avisos_de_ritmo.ts';
import { listarAvisosDoComeco } from '../engine/roteiro/comeco.ts';
import { listarAvisosDoFilme } from '../engine/roteiro/filme_antigo.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { listarAvisosDeRitmo, montarLinhasDoPlano, type LinhaDoPlano } from '../engine/roteiro/plano.ts';
import { listarLinhasDoSomDoFilme } from '../engine/roteiro/som_do_filme.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { inferirModoVoz } from './modo_de_voz.ts';

const COLUNAS = ['tempo', 'cena', 'fala', 'imagem', 'texto grande', 'recurso', 'vazio no começo'];

const formatarTempo = (s: number): string => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

function montarTabela(linhas: LinhaDoPlano[]): string {
  const celulas = linhas.map((l) => [
    `${formatarTempo(l.inicio_s)} (${l.duracao_s.toFixed(1)} s)`,
    `${l.cena} [${l.tipo}]`,
    l.fala,
    l.imagem,
    l.texto_grande,
    l.recurso,
    `${l.vazio_no_comeco_s.toFixed(1)} s`,
  ]);
  const tabela = [COLUNAS, ...celulas];
  const larguras = COLUNAS.map((_, c) => Math.max(...tabela.map((linha) => linha[c].length)));
  return tabela.map((linha) => linha.map((v, c) => v.padEnd(larguras[c])).join(' | ').trimEnd()).join('\n');
}

async function montarBase(alvo: string, perfilPedido: string | undefined): Promise<BaseDoPlano> {
  if (!existsSync(alvo)) return montarBaseDoProjeto(alvo);
  const roteiro = interpretarRoteiro(readFileSync(alvo, 'utf-8'), perfilPedido ? { perfilPadrao: perfilPedido } : {});
  const perfil = carregarPerfil(perfilPedido ?? roteiro.perfil);
  return montarBaseDoRoteiro(roteiro, perfil, inferirModoVoz(roteiro), path.dirname(path.resolve(alvo)));
}

export async function rodarComandoPlano(alvo: string | undefined, flags: Record<string, string | boolean>): Promise<void> {
  if (!alvo) throw new Error('Uso: npm run -s cli -- plano <roteiro.txt | id_projeto>');
  const perfilPedido = typeof flags.perfil === 'string' ? flags.perfil : undefined;
  const { roteiro, perfil, idioma, modoVoz, pasta, timeline, tempoEstimado } = await montarBase(alvo, perfilPedido);
  const linhas = montarLinhasDoPlano(roteiro, timeline);
  const { erros, avisos } = validarRoteiroContraPerfil(roteiro, perfil, modoVoz, undefined, pasta);
  const fala = conferirFala(roteiro, lerTranscricaoDoProjeto(pasta), idioma);
  const repeticoes = avisarSobreRepeticao(roteiro, lerRoteirosDosProjetos(separarProjetos().projetos, pasta));

  if (tempoEstimado) console.log('tempo estimado (sem áudio alinhado)');
  console.log(montarTabela(linhas));
  console.log(`Duração total: ${formatarTempo(timeline.duracao / timeline.formato.fps)}${tempoEstimado ? ' (tempo estimado)' : ''}`);
  for (const linha of listarLinhasDoSomDoFilme(timeline)) console.log(linha);
  const todos = [
    ...avisos,
    ...fala.avisos,
    ...repeticoes,
    ...listarAvisosDoComeco(roteiro, perfil, idioma, linhas[0]?.duracao_s ?? 0),
    ...listarAvisosDeRitmo(linhas, perfil.ritmo),
    ...listarAvisosDeRitmoDoTexto(timeline),
    ...listarAvisosDoFilme(timeline),
  ];
  for (const aviso of todos) console.log(`  aviso: ${aviso}`);
  const todosOsErros = [...erros, ...fala.erros];
  for (const erro of todosOsErros) console.log(`  erro: ${erro}`);
  if (todosOsErros.length) process.exitCode = 1;
}
