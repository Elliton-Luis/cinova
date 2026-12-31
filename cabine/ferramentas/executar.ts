import { escreverResposta } from './escrever_resposta.ts';
import { executarSemEscape } from './executar_sem_escape.ts';
import { FalhaDaFerramenta } from './falha.ts';
import {
  CODIGO_DE_FALHA_INTERNA,
  descreverFalhaSemMotivo,
  montarLinhaDeFalha,
} from './falha_interna.ts';
import {
  SAIDA_CERTA,
  SAIDA_DE_ENTRADA_ERRADA,
  SAIDA_DE_FALHA,
  type Contexto,
  type Entrada,
  type ErroDaFerramenta,
  type Ferramenta,
  type Resposta,
  type Saidas,
} from './tipos.ts';
import { validarEntrada } from './validar_entrada.ts';

const LIMITE_DO_RESULTADO = 4_000;
const INTERVALO_DO_PROGRESSO_MS = 5_000;

function criarContexto({ stderr, agora = Date.now }: Saidas): Contexto {
  let ultimaLinha: number | undefined;
  return {
    progresso: (porcento) => {
      if (!Number.isFinite(porcento)) return;
      const instante = agora();
      if (ultimaLinha !== undefined && instante - ultimaLinha < INTERVALO_DO_PROGRESSO_MS) return;
      ultimaLinha = instante;
      stderr(`progresso ${Math.round(Math.min(100, Math.max(0, porcento)))}%\n`);
    },
  };
}

// Texto e JSON usam esta cópia: o que o JSON perde ou muda não aparece em nenhum dos dois.
function converterResultado(resultado: unknown): object {
  const json: string | undefined = JSON.stringify(resultado);
  const convertido: unknown = json === undefined ? undefined : JSON.parse(json);
  if (json === undefined || typeof convertido !== 'object' || convertido === null || Array.isArray(convertido)) {
    throw new FalhaDaFerramenta(
      CODIGO_DE_FALHA_INTERNA,
      'A ferramenta não devolveu um objeto em `resultado`.',
      'Avise quem mantém a ferramenta.',
    );
  }
  if (json.length > LIMITE_DO_RESULTADO) {
    throw new FalhaDaFerramenta(
      CODIGO_DE_FALHA_INTERNA,
      `O resultado tem ${json.length} caracteres. O limite é ${LIMITE_DO_RESULTADO}.`,
      'Avise quem mantém a ferramenta: ela deve gravar o resultado num arquivo.',
    );
  }
  return convertido;
}

function descreverFalha(falha: unknown): ErroDaFerramenta {
  if (!(falha instanceof FalhaDaFerramenta)) return descreverFalhaSemMotivo(falha);
  return { codigo: falha.codigo, motivo: falha.message, como_corrigir: falha.como_corrigir };
}

async function obterResposta(ferramenta: Ferramenta, entrada: Entrada, saidas: Saidas): Promise<Resposta> {
  const { nome } = ferramenta;
  try {
    const retorno = await executarSemEscape(ferramenta, entrada, criarContexto(saidas));
    const { resultado, avisos = [], proximo = '' } = retorno;
    return { ok: true, ferramenta: nome, resultado: converterResultado(resultado), avisos, proximo };
  } catch (falha) {
    const erro = descreverFalha(falha);
    if (erro.codigo === CODIGO_DE_FALHA_INTERNA) saidas.stderr(montarLinhaDeFalha(falha));
    return { ok: false, ferramenta: nome, erros: [erro] };
  }
}

export async function executarFerramenta(ferramenta: Ferramenta, args: string[], saidas: Saidas): Promise<number> {
  const { entrada, erros } = validarEntrada(ferramenta, args);
  if (erros.length) {
    escreverResposta({ ok: false, ferramenta: ferramenta.nome, erros }, args, saidas);
    return SAIDA_DE_ENTRADA_ERRADA;
  }
  const resposta = await obterResposta(ferramenta, entrada, saidas);
  escreverResposta(resposta, args, saidas);
  return resposta.ok ? SAIDA_CERTA : SAIDA_DE_FALHA;
}
