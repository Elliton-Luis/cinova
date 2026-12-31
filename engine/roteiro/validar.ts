import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import { listarAvisosDaTela } from './avisos_da_tela.ts';
import { listarAvisosDeCamera } from './avisos_de_camera.ts';
import { listarAvisosDeEfeito } from './avisos_de_efeito.ts';
import { listarAvisosDeMomentos } from './avisos_de_momentos.ts';
import { listarAvisosDosParametrosDoVideo } from './avisos_dos_parametros_do_video.ts';
import { avisoDeEfeitosDemais, listarAvisosDePalavraDoSom } from './avisos_de_som.ts';
import { listarAvisosDeTexto } from './avisos_de_texto.ts';
import { lerForcaDoFilme, listarAvisosDoFilmeNoRoteiro } from './filme_antigo.ts';
import { listarAvisosDePausa, listarErrosDePausa } from './pausa.ts';
import { validarSelos } from './validar_selos.ts';
import { listarGravacoesComOrigem, localizarGravacaoDoRepositorio } from '../midia/gravacoes_do_acervo.ts';
import { avisoDeMusicaAusente } from '../midia/musica_do_roteiro.ts';
import { nomeDoCanalCabe } from '../render/camadas_ass.ts';
import { camposDeImagem } from '../midia/imagens_das_cenas.ts';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS, DIR_ENGINE } from '../caminhos.ts';
import type { ModoVozProjeto, PerfilVideo, RoteiroParsed } from '../contratos.ts';

export type ResultadoValidacaoRoteiro = {
  valido: boolean;
  erros: string[];
  avisos: string[];
};

export function listarSonsDisponiveis(): string[] {
  const nomes = new Set<string>();
  const pastaSons = path.join(DIR_ASSETS, 'sons');
  if (existsSync(pastaSons)) {
    for (const arq of readdirSync(pastaSons)) {
      if (arq.endsWith('.wav')) nomes.add(arq.slice(0, -4));
    }
  }
  const arqSfx = path.join(DIR_ENGINE, 'audio/sfx.py');
  if (existsSync(arqSfx)) {
    const conteudo = readFileSync(arqSfx, 'utf-8');
    const bloco = conteudo.split('EFEITOS = {')[1]?.split('}')[0] ?? '';
    for (const m of bloco.matchAll(/"([a-z0-9_]+)"\s*:/g)) {
      nomes.add(m[1]);
    }
  }
  for (const som of listarGravacoesComOrigem()) if (localizarGravacaoDoRepositorio(som)) nomes.add(som);
  return [...nomes].sort();
}

const normalizarFrase = (s: string) => s.replace(/ \/ /g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

// A frase inteira da demonstração no vídeo de um cliente faz dele uma cópia.
function listarAvisosDeFraseRepetida(cena: RoteiroParsed['cenas'][number], perfil: PerfilVideo): string[] {
  const frases = new Map((perfil.frases_da_demonstracao ?? []).map((f) => [normalizarFrase(f), f]));
  return Object.values(cena.params)
    .flatMap((valor) => String(valor).split(';'))
    .map((trecho) => frases.get(normalizarFrase(trecho)))
    .filter((frase) => frase !== undefined)
    .map((frase) => `Cena "${cena.id}": "${frase}" é frase da demonstração. Escreva a frase do cliente.`);
}

const ehSnakeCase = (s: string) => /^[a-z0-9_]+$/.test(s);
const caminhoRelativoSeguro = (p: string) =>
  !path.isAbsolute(p) && !p.split(/[\\/]/).includes('..');

export function validarRoteiroContraPerfil(
  roteiro: RoteiroParsed,
  perfil: PerfilVideo,
  modoVoz: ModoVozProjeto = 'externo',
  sonsConhecidos: string[] = listarSonsDisponiveis(),
  // Sem a pasta, não há onde procurar os arquivos do roteiro.
  pastaProjeto?: string,
): ResultadoValidacaoRoteiro {
  const erros: string[] = [];
  const avisos: string[] = [];

  if (!roteiro.titulo.trim()) {
    erros.push('O roteiro precisa de um "titulo:" não vazio.');
  }
  if (roteiro.cenas.length === 0) {
    erros.push('O roteiro não possui nenhuma cena ("== id tipo").');
  }

  const minCenas = perfil.qualidade.min_cenas ?? 1;
  const maxCenas = perfil.qualidade.max_cenas ?? 60;
  if (roteiro.cenas.length > 0 && roteiro.cenas.length < minCenas) {
    avisos.push(`O perfil "${perfil.id}" recomenda ao menos ${minCenas} cenas (atual: ${roteiro.cenas.length}).`);
  }
  if (roteiro.cenas.length > maxCenas) {
    erros.push(`O perfil "${perfil.id}" permite no máximo ${maxCenas} cenas (atual: ${roteiro.cenas.length}).`);
  }

  const permitidas = new Set(perfil.cenas_permitidas);
  const sonsSet = new Set(sonsConhecidos);
  const idsVistos = new Set<string>();
  const limitesChars = perfil.qualidade.max_chars_param ?? {};

  for (const cena of roteiro.cenas) {
    if (!ehSnakeCase(cena.id)) {
      erros.push(`Cena "${cena.id}": identificador deve estar em snake_case (a-z, 0-9, _).`);
    }
    if (idsVistos.has(cena.id)) {
      erros.push(`Cena "${cena.id}": identificador duplicado no mesmo roteiro.`);
    }
    idsVistos.add(cena.id);

    if (!permitidas.has(cena.tipo)) {
      erros.push(
        `Cena "${cena.id}": tipo "${cena.tipo}" não faz parte do perfil "${perfil.id}". Permitidas: ${perfil.cenas_permitidas.join(', ')}.`,
      );
    }

    for (const chave of METADADOS_CENAS[cena.tipo]?.parametros_obrigatorios ?? []) {
      if (!String(cena.params[chave] ?? '').trim()) {
        erros.push(`Cena "${cena.id}" (${cena.tipo}): falta o parâmetro obrigatório "${chave}".`);
      }
    }

    for (const falta of METADADOS_CENAS[cena.tipo]?.exigencias?.(cena.params) ?? []) {
      erros.push(`Cena "${cena.id}" (${cena.tipo}): ${falta}`);
    }

    for (const [chave, minimo] of Object.entries(METADADOS_CENAS[cena.tipo]?.minimo_de_itens ?? {})) {
      const itens = String(cena.params[chave] ?? '').split(';').filter((item) => item.trim()).length;
      // Lista ausente: erro acima, se o parâmetro é obrigatório. Se não é, a cena sai com a lista vazia.
      if (itens === 0 && !METADADOS_CENAS[cena.tipo]?.parametros_obrigatorios?.includes(chave)) {
        avisos.push(`Cena "${cena.id}" (${cena.tipo}): sem o parâmetro "${chave}", a lista sai vazia. Escreva ao menos ${minimo} itens separados por ";".`);
      } else if (itens > 0 && itens < minimo) {
        erros.push(`Cena "${cena.id}" (${cena.tipo}): o parâmetro "${chave}" precisa de ao menos ${minimo} itens separados por ";".`);
      }
    }

    for (const [chave, valor] of Object.entries(cena.params)) {
      if ((chave === 'arquivo' || camposDeImagem(cena.tipo).includes(chave)) && typeof valor === 'string' && valor.trim()) {
        if (!caminhoRelativoSeguro(valor.trim())) {
          erros.push(`Cena "${cena.id}": caminho inseguro em ${chave}="${valor}".`);
        }
      }
      const maxLen = METADADOS_CENAS[cena.tipo]?.limites_de_caracteres?.[chave] ?? limitesChars[chave];
      if (maxLen && typeof valor === 'string' && valor.length > maxLen) {
        avisos.push(
          `Cena "${cena.id}": parâmetro "${chave}" tem ${valor.length} caracteres (limite recomendado do perfil: ${maxLen}).`,
        );
      }
    }

    for (const [chave, { aceitos, padrao }] of Object.entries(METADADOS_CENAS[cena.tipo]?.valores_com_padrao ?? {})) {
      const valor = String(cena.params[chave] ?? '').trim();
      if (valor && !aceitos.includes(valor.toLowerCase())) {
        avisos.push(`Cena "${cena.id}" (${cena.tipo}): ${chave}="${valor}" não existe. O vídeo usa "${padrao}". Use: ${aceitos.join(', ')}.`);
      }
    }

    avisos.push(...listarAvisosDeFraseRepetida(cena, perfil), ...listarAvisosDeTexto(cena), ...listarAvisosDePalavraDoSom(cena));

    for (const s of cena.sons) {
      if (!ehSnakeCase(s.som) || !sonsSet.has(s.som)) {
        erros.push(`Cena "${cena.id}": som "${s.som}" não cadastrado na biblioteca de sons.`);
      }
      if (s.volume !== undefined && (s.volume <= 0 || s.volume > 2)) {
        erros.push(`Cena "${cena.id}": volume do som "${s.som}" deve ficar entre 0 e 2.`);
      }
    }

    if (modoVoz === 'tts_kokoro' || modoVoz === 'tts_magpie') {
      for (const f of cena.falas) {
        if (Object.keys(roteiro.vozes).length > 0 && !roteiro.vozes[f.quem]) {
          erros.push(`Cena "${cena.id}": voz "@${f.quem}" não foi declarada no cabeçalho.`);
        }
        if (!f.texto.trim()) {
          erros.push(`Cena "${cena.id}": fala de "${f.quem}" está vazia.`);
        }
      }
    }
  }

  erros.push(...listarErrosDePausa(roteiro.cenas));
  avisos.push(...listarAvisosDosParametrosDoVideo(roteiro.cenas), ...listarAvisosDePausa(roteiro.cenas, perfil.ritmo), ...listarAvisosDaTela(roteiro.cenas, perfil.avisos_da_tela), ...listarAvisosDeEfeito(roteiro), ...listarAvisosDeCamera(roteiro.cenas), ...listarAvisosDeMomentos(roteiro.cenas, perfil.avisos_da_tela));

  const totalFalas = roteiro.cenas.reduce((acc, c) => acc + c.falas.length, 0);
  if (modoVoz !== 'sem_voz' && totalFalas === 0 && perfil.exige_fala_por_padrao) {
    avisos.push(`O perfil "${perfil.id}" espera narração, mas nenhuma linha de fala foi encontrada.`);
  }
  if (modoVoz === 'sem_voz') {
    for (const c of roteiro.cenas) {
      if (!c.duracao_min || c.duracao_min <= 0) {
        erros.push(`Cena "${c.id}": no modo sem voz, toda cena precisa informar duração explícita (ex.: 4.5s).`);
      }
    }
  }

  if (perfil.exige_musica_por_padrao && !roteiro.musica && !roteiro.sem_musica) {
    const linha = perfil.mixagem ? 'arquivo="..."' : 'arquivo="..." volume=...';
    avisos.push(`O perfil "${perfil.id}" pede música de fundo. Escreva musica: ${linha} ou musica: nenhuma.`);
  }

  const musicaAusente = pastaProjeto ? avisoDeMusicaAusente(roteiro, pastaProjeto) : null;
  if (musicaAusente) avisos.push(musicaAusente);

  const efeitosDemais = avisoDeEfeitosDemais(roteiro, perfil);
  if (efeitosDemais) avisos.push(efeitosDemais);

  try {
    lerForcaDoFilme(roteiro, perfil);
  } catch (e) {
    erros.push((e as Error).message);
  }
  avisos.push(...listarAvisosDoFilmeNoRoteiro(roteiro));

  const selos = validarSelos(roteiro, perfil, pastaProjeto);
  erros.push(...selos.erros);
  avisos.push(...selos.avisos);

  const { largura, altura } = roteiro.formato;
  if (perfil.sobreposicao?.nome_do_canal && roteiro.canal && !nomeDoCanalCabe(roteiro.canal, largura, altura)) {
    avisos.push(`O nome do canal "${roteiro.canal}" não cabe na largura da tela. Use um nome mais curto.`);
  }

  return { valido: erros.length === 0, erros, avisos };
}
