import type {
  CenaRoteiro,
  ConfigVozRoteiro,
  FormatoVideo,
  ProporcaoTela,
  RoteiroParsed,
  TipoTransicao,
} from '../contratos.ts';
import { carregarPerfil, listarIdsPerfis } from '../perfis_loader.ts';
import { normalizarIdioma } from './idiomas.ts';
import { separarPausa } from './pausa.ts';
import { lerSelo } from './selos.ts';

const TRANSICOES_VALIDAS: readonly TipoTransicao[] = [
  'corte',
  'fade',
  'dissolve',
  'deslizar_cima',
  'deslizar_lado',
  'zoom_suave',
];

// Roteiro sem `perfil:` cai neste, para um perfil novo não mudar o resultado dos antigos.
const PERFIL_DE_ROTEIRO_SEM_PERFIL = 'arquivo_historico';

export function criarFormatoVideo(proporcao: ProporcaoTela, fps = 24): FormatoVideo {
  return proporcao === '16:9'
    ? { proporcao: '16:9', largura: 1920, altura: 1080, fps }
    : { proporcao: '9:16', largura: 1080, altura: 1920, fps };
}

function converterValor(v: string): unknown {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (/^-?\d*\.?\d+$/.test(v)) return Number(v);
  if (v.startsWith('[') || v.startsWith('{')) return JSON.parse(v);
  return v.replace(/^"|"$/g, '');
}

const tokenizar = (s: string): string[] =>
  s.match(/"[^"]*"|\S+=\[[^\]]*\]|\S+="[^"]*"|\S+/g) ?? [];

export function parsearParams(s: string): Record<string, unknown> {
  const p: Record<string, unknown> = {};
  for (const t of tokenizar(s)) {
    const i = t.indexOf('=');
    if (i > 0) p[t.slice(0, i)] = converterValor(t.slice(i + 1));
  }
  return p;
}

function parsearVoz(def: string, existentes: Record<string, ConfigVozRoteiro>): ConfigVozRoteiro {
  const [base, ...resto] = def.split('|').map((x) => x.trim());
  let v: ConfigVozRoteiro;
  if (base.startsWith('=')) {
    const origem = existentes[base.slice(1)];
    v = origem ? { ...origem } : { provedor: 'kokoro', voz: '' };
  } else {
    const [motor, ...r] = base.split(/\s+/);
    const id = r.join(' ').replace(/^"|"$/g, '');
    if (motor === 'magpie') {
      const voz = !id || id.startsWith('Magpie') ? id : `Magpie-Multilingual.${id}`;
      v = { provedor: 'magpie', voz };
    } else {
      v = { provedor: 'kokoro', voz: id }; // sem nome: a voz padrão do idioma entra na síntese
    }
  }
  for (const r of resto) {
    if (r.startsWith('#')) v.cor = r;
    else if (r.startsWith('vel ')) v.velocidade = Number(r.slice(4));
    else if (r.startsWith('idioma ')) v.idioma = r.slice(7).trim();
  }
  return v;
}

const lerDuracaoDoSom = (v: string): number | 'cena' => (v === 'cena' ? 'cena' : Number(v));

// "nome [segundo] [quando="palavra"] [vVOLUME] [dSEGUNDOS|dcena|duracao=SEGUNDOS]"
function parsearSom(linha: string, erro: (msg: string) => Error): CenaRoteiro['sons'][number] {
  const [som, ...resto] = tokenizar(linha);
  if (!som) throw erro('informe o nome do som após "~"');
  const em = Number.isFinite(Number(resto[0])) ? resto.shift() : undefined;
  const itemSom: CenaRoteiro['sons'][number] = { som, ...(em !== undefined ? { em: Number(em) } : {}) };
  for (const x of resto) {
    if (x.startsWith('quando=')) itemSom.quando = x.slice('quando='.length).replace(/^"|"$/g, '');
    else if (x.startsWith('v')) itemSom.volume = Number(x.slice(1));
    else if (x.startsWith('duracao=')) itemSom.duracao = lerDuracaoDoSom(x.slice('duracao='.length));
    else if (x.startsWith('d')) itemSom.duracao = lerDuracaoDoSom(x.slice(1));
  }
  if (em === undefined && !itemSom.quando) itemSom.em = 0;
  return itemSom;
}

export function limparBlocoMarkdown(bruto: string): string {
  const texto = bruto.replace(/\r\n?/g, '\n').trim();
  const cerca = texto.match(/```(?:txt|roteiro|text)?\s*\n([\s\S]*?)```/i);
  return (cerca ? cerca[1] : texto).trim();
}

export type OpcoesParserRoteiro = {
  perfilPadrao?: string;
  proporcaoForcada?: ProporcaoTela;
  fpsForcado?: number;
};

// Le roteiro.txt direto em memoria (sem criar episodio.json nem cenas/*.json).
export function interpretarRoteiro(bruto: string, opcoes: OpcoesParserRoteiro = {}): RoteiroParsed {
  const texto = limparBlocoMarkdown(bruto);
  const idsDisponiveis = listarIdsPerfis();
  const semPerfil = idsDisponiveis.includes(PERFIL_DE_ROTEIRO_SEM_PERFIL) ? PERFIL_DE_ROTEIRO_SEM_PERFIL : idsDisponiveis[0];
  let perfilId = opcoes.perfilPadrao ?? semPerfil ?? 'colagem_editorial';
  let proporcaoExplicitada: ProporcaoTela | undefined;
  let fpsExplicitado: number | undefined;
  let titulo = 'Projeto Sem Título';
  let audioExterno: string | undefined;
  let musica: RoteiroParsed['musica'];
  let semMusica = false;
  let legendas: boolean | undefined;
  let semLogos = false;
  let filmeAntigo: number | undefined;
  let somDoFilme: boolean | undefined;
  let idioma: string | undefined;
  let canal: string | undefined;
  const vozes: Record<string, ConfigVozRoteiro> = Object.create(null);
  const cenas: CenaRoteiro[] = [];
  let cenaAtual: CenaRoteiro | null = null;

  texto.split('\n').forEach((linhaBruta, idx) => {
    const l = linhaBruta.trim();
    if (!l || l.startsWith('#')) return;
    const erro = (msg: string) => new Error(`roteiro.txt linha ${idx + 1}: ${msg}\n  ${l}`);

    try {
      if (l.startsWith('==')) {
        const semMarcador = l.replace(/^={2,3}\s*/, '').replace(/\s*={2,3}$/, '');
        const [cab, opcoesCena = '', ...resto] = semMarcador.split('|');
        // Depois do segundo "|" é tudo parâmetro: o valor pode ter "|" (ex.: eventos="1277|texto").
        const ps = resto.join('|').trim();
        const [id, tipo] = cab.trim().split(/\s+/);
        if (!id || !tipo) throw erro('cena precisa de "== id_cena tipo_cena"');
        const params = parsearParams(ps);
        const buscaImg = typeof params.busca_imagem === 'string' && params.busca_imagem.trim()
          ? params.busca_imagem.trim()
          : undefined;
        cenaAtual = {
          id,
          tipo,
          params,
          falas: [],
          sons: [],
          ...(buscaImg ? { busca_imagem: buscaImg } : {}),
          ...separarPausa(params),
        };
        for (const tok of tokenizar(opcoesCena.trim())) {
          if (/^[a-z_0-9]+=/i.test(tok)) throw erro(`"${tok}" está antes do segundo "|". Escreva: == ${id} ${tipo} | dissolve 4s | ${tok} (sem transição nem duração: == ${id} ${tipo} | | ${tok})`);
          if ((TRANSICOES_VALIDAS as readonly string[]).includes(tok)) {
            cenaAtual.transicao = tok as TipoTransicao;
          } else if (/^\d*\.?\d+s$/.test(tok)) {
            cenaAtual.duracao_min = Number(tok.slice(0, -1));
          }
        }
        cenas.push(cenaAtual);
        return;
      }

      // "@ selo ..."; com ":" depois do nome é a definição de uma voz.
      const mSelo = l.match(/^@\s*selo(?=\s|$)(?!\s*:)(.*)$/);
      if (mSelo) {
        if (!cenaAtual) throw erro('selo declarado antes de qualquer cena');
        (cenaAtual.selos ??= []).push(lerSelo(parsearParams(mSelo[1])));
        return;
      }

      if (l.startsWith('@')) {
        const i = l.indexOf(':');
        if (i < 2) throw erro('definição de voz inválida (use "@narrador: kokoro pm_alex")');
        const nomeVoz = l.slice(1, i).trim();
        vozes[nomeVoz] = parsearVoz(l.slice(i + 1).trim(), vozes);
        return;
      }

      if (l.startsWith('~')) {
        if (!cenaAtual) throw erro('som (~) declarado antes de qualquer cena');
        cenaAtual.sons.push(parsearSom(l.slice(1), erro));
        return;
      }

      if (!cenaAtual && /^[\w-]+\s*:/.test(l)) {
        const i = l.indexOf(':');
        const k = l.slice(0, i).trim().toLowerCase();
        const v = l.slice(i + 1).trim();
        if (k === 'titulo') titulo = v;
        else if (k === 'perfil' || k === 'estilo') perfilId = v;
        else if (k === 'idioma') idioma = v ? normalizarIdioma(v) : undefined;
        else if (k === 'canal') canal = v || undefined;
        else if (k === 'formato' || k === 'proporcao') {
          if (v !== '9:16' && v !== '16:9') throw erro('formato deve ser 9:16 ou 16:9');
          proporcaoExplicitada = v;
        } else if (k === 'fps') {
          const n = Number(v);
          if (!Number.isFinite(n) || n < 12 || n > 60) throw erro('fps deve estar entre 12 e 60');
          fpsExplicitado = Math.round(n);
        } else if (k === 'audio') {
          audioExterno = v;
        } else if (k === 'musica') {
          semMusica = v.trim() === 'nenhuma';
          const pm = parsearParams(v);
          if (typeof pm.arquivo === 'string' && pm.arquivo.trim()) {
            musica = {
              arquivo: pm.arquivo.trim(),
              volume: typeof pm.volume === 'number' ? pm.volume : 0.14,
              ...(typeof pm.volume === 'number' ? {} : { medir_volume: true }),
            };
          }
        } else if (k === 'legendas') {
          legendas = v === 'true';
        } else if (k === 'logos') {
          semLogos = v === 'nenhum';
        } else if (k === 'filme_antigo') {
          const n = v === '' ? Number.NaN : Number(v);
          if (!(n >= 0 && n <= 1)) throw erro('filme_antigo deve ser um número de 0 a 1');
          filmeAntigo = n;
        } else if (k === 'som_do_filme') {
          if (v !== 'sim' && v !== 'nao') throw erro('som_do_filme deve ser sim ou nao');
          somDoFilme = v === 'sim';
        }
        return;
      }

      if (!cenaAtual) {
        throw erro('linha fora de cena não reconhecida no cabeçalho');
      }

      // Aceita tanto "narrador: Texto..." quanto linha livre de locucao (para fluxos com ElevenLabs)
      const mFala = l.match(/^([a-zA-Z0-9_]+)\s*(?:\((-?\d*\.?\d+)\))?\s*:\s*(.+)$/);
      if (mFala && (vozes[mFala[1]] || mFala[1] === 'narrador' || mFala[1] === 'locutor')) {
        const [, quem, pausa, textoFala] = mFala;
        cenaAtual.falas.push({
          quem,
          texto: textoFala.trim(),
          ...(pausa ? { pausa_antes: Number(pausa) } : {}),
        });
      } else {
        const vozPadrao = Object.keys(vozes)[0] ?? 'narrador';
        cenaAtual.falas.push({ quem: vozPadrao, texto: l });
      }
    } catch (e) {
      throw e instanceof SyntaxError ? erro(`valor inválido (${e.message})`) : e;
    }
  });

  const perfil = idsDisponiveis.includes(perfilId) ? carregarPerfil(perfilId) : null;
  const proporcao = opcoes.proporcaoForcada ?? proporcaoExplicitada ?? perfil?.proporcao_padrao ?? '9:16';
  const fps = opcoes.fpsForcado ?? fpsExplicitado ?? perfil?.fps_padrao ?? 24;
  const legendasAtivas = legendas ?? (perfil ? perfil.legenda.modo !== 'desativada' : true);

  return {
    titulo,
    perfil: perfilId,
    formato: criarFormatoVideo(proporcao, fps),
    ...(audioExterno ? { audio_externo: audioExterno } : {}),
    ...(musica ? { musica } : {}),
    ...(semMusica ? { sem_musica: true } : {}),
    legendas: legendasAtivas,
    ...(semLogos ? { sem_logos: true as const } : {}),
    ...(filmeAntigo !== undefined ? { filme_antigo: filmeAntigo } : {}),
    ...(somDoFilme !== undefined ? { som_do_filme: somDoFilme } : {}),
    ...(canal ? { canal } : {}),
    ...(idioma ? { idioma } : {}),
    vozes,
    cenas,
  };
}

// Extrai o texto limpo e natural pronto para colar no ElevenLabs (sem marcacoes tecnicas).
export function extrairTextoLocucaoElevenLabs(roteiro: RoteiroParsed): string {
  const blocos: string[] = [];
  for (const cena of roteiro.cenas) {
    if (cena.falas.length > 0) {
      const paragrafo = cena.falas.map((f) => f.texto.trim()).filter(Boolean).join(' ');
      if (paragrafo) blocos.push(paragrafo);
    } else if (typeof cena.params.legenda_tira === 'string' && cena.params.legenda_tira.trim()) {
      const tira = cena.params.legenda_tira
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean)
        .join(' ');
      if (tira) blocos.push(tira);
    }
  }
  return blocos.join('\n\n').trim();
}
