// Avisos de que o vídeo novo repete os anteriores. Nunca recusam o roteiro.
import type { RoteiroParsed } from '../contratos.ts';
import { lerEfeitoDaCena } from '../roteiro/avisos_de_efeito.ts';
import { contarUsosDoAcervo, listarArquivosDoAcervo, type RoteiroDeProjeto } from './uso_do_acervo.ts';

const PROJETOS_DA_ABERTURA = 2;
const PROJETOS_DO_EFEITO = 2;
const ENTRADA_PADRAO = 'corte';

function lerAbertura({ cenas: [cena] }: RoteiroParsed): { tipo: string; entrada: string } | null {
  return cena ? { tipo: cena.tipo, entrada: String(cena.params.entrada || ENTRADA_PADRAO) } : null;
}

function avisoDeAbertura(roteiro: RoteiroParsed, anteriores: RoteiroDeProjeto[]): string[] {
  const atual = lerAbertura(roteiro);
  const doPerfil = anteriores.filter((a) => a.perfil === roteiro.perfil).slice(0, PROJETOS_DA_ABERTURA);
  const repete = atual && doPerfil.length === PROJETOS_DA_ABERTURA && doPerfil.every((a) => {
    const outra = lerAbertura(a.roteiro);
    return outra?.tipo === atual.tipo && outra.entrada === atual.entrada;
  });
  if (!repete) return [];
  return [`A primeira cena repete o tipo "${atual.tipo}" e a entrada "${atual.entrada}" dos ${PROJETOS_DA_ABERTURA} últimos projetos do perfil.`];
}

function avisoDeEfeito(roteiro: RoteiroParsed, anteriores: RoteiroDeProjeto[]): string[] {
  const recentes = anteriores.filter((a) => a.perfil === roteiro.perfil).slice(0, PROJETOS_DO_EFEITO);
  return [...new Set(roteiro.cenas.map(lerEfeitoDaCena))].flatMap((efeito) => {
    const projeto = efeito && recentes.find((a) => a.roteiro.cenas.some((c) => lerEfeitoDaCena(c) === efeito))?.projeto;
    return projeto ? [`O efeito "${efeito}" já apareceu em "${projeto}".`] : [];
  });
}

/** `anteriores`: os outros projetos, do mais novo ao mais antigo. */
export function avisarSobreRepeticao(roteiro: RoteiroParsed, anteriores: RoteiroDeProjeto[]): string[] {
  const usos = contarUsosDoAcervo(anteriores);
  const { imagens, musica } = listarArquivosDoAcervo(roteiro);
  const avisar = (nome: string, arquivo: string) => {
    const projeto = usos.get(arquivo)?.[0];
    return projeto ? [`${nome} "${arquivo}" já apareceu em "${projeto}".`] : [];
  };
  return [
    ...imagens.flatMap((imagem) => avisar('A imagem', imagem)),
    ...(musica ? avisar('A música', musica) : []),
    ...avisoDeAbertura(roteiro, anteriores),
    ...avisoDeEfeito(roteiro, anteriores),
  ];
}
