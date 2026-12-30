// O Remotion não avisa que o navegador caiu: sem esta vigia, a promessa do render pode ficar pendente para sempre.
import type { openBrowser } from '@remotion/renderer';
import { esperarPasso, PassoParado, type PassoDoRender } from './passos_do_render.ts';

export type Navegador = Awaited<ReturnType<typeof openBrowser>>;

type ConexaoInterna = { transport?: { websocket?: { addEventListener(evento: 'close', ouvir: () => void): void } } };

const PRAZO_PARA_FECHAR_MS = 10_000;
const FALHA_AO_ABRIR = /Failed to launch the browser|trying to connect to the browser/;
const SEM_VIGIA = 'aviso: não dá para vigiar a queda do navegador: a versão do @remotion/renderer mudou. Use a 4.0.551.';
const SINAIS_DE_QUEDA = /Target closed|Session closed|Page crashed|browser has disconnected/;

export class NavegadorCaiu extends Error {
  constructor(causa?: unknown) {
    // Se o navegador nem abriu ou um passo parou, o texto original diz o motivo.
    const temMotivo = causa instanceof PassoParado || (causa instanceof Error && FALHA_AO_ABRIR.test(causa.message));
    const motivo = temMotivo ? `\n${(causa as Error).message}` : '';
    super(`O navegador do render caiu ou perdeu a conexão. Execute de novo.${motivo}`, { cause: causa });
  }
}

export function traduzirQueda(erro: unknown): unknown {
  if (!(erro instanceof Error)) return erro;
  return SINAIS_DE_QUEDA.test(erro.message) || FALHA_AO_ABRIR.test(erro.message) ? new NavegadorCaiu(erro) : erro;
}

/** Um passo do navegador que não responde conta como queda. */
export function esperarPassoDoNavegador<T>(passo: PassoDoRender, operacao: Promise<T>): Promise<T> {
  return esperarPasso(passo, operacao).catch((erro) => {
    throw erro instanceof PassoParado ? new NavegadorCaiu(erro) : erro;
  });
}

/** Devolve um vigia: a operação vigiada falha com NavegadorCaiu se a conexão fechar antes de ela acabar. */
// O renderStill do Remotion 4.0.551 fecha a página sem esperar quando ela dá erro. Se o navegador cai
// junto, essa rejeição fica solta e derruba o processo antes da nova tentativa.
function fecharPaginasSemRejeicaoSolta(navegador: Navegador): void {
  const abrir = navegador.newPage?.bind(navegador);
  if (!abrir) return;
  navegador.newPage = async (opcoes) => {
    const pagina = await abrir(opcoes);
    const fechar = pagina.close.bind(pagina);
    pagina.close = (...args) =>
      fechar(...args).catch((erro) => {
        if (!(erro instanceof Error) || !SINAIS_DE_QUEDA.test(erro.message)) throw erro;
      });
    return pagina;
  };
}

export function vigiarNavegador(navegador: Navegador, aoCair: () => void = () => {}) {
  fecharPaginasSemRejeicaoSolta(navegador);
  // A conexão é interna do Remotion 4.0.551: ele não tem evento público de queda.
  const conexao = (navegador as unknown as { connection?: ConexaoInterna }).connection;
  const websocket = conexao?.transport?.websocket;
  // Sem ela, outra versão do Remotion deixaria a queda sem vigia: avisa, sem parar um render que funciona.
  if (!websocket) console.warn(SEM_VIGIA);
  let caiu = false;
  const queda = new Promise<never>((_, falhar) => {
    websocket?.addEventListener('close', () => {
      caiu = true;
      falhar(new NavegadorCaiu());
      aoCair();
    });
  });
  // O fechamento normal também fecha a conexão, sem ninguém esperando.
  queda.catch(() => {});
  return async <T>(operacao: Promise<T>): Promise<T> => {
    try {
      return await Promise.race([operacao, queda]);
    } catch (erro) {
      throw caiu ? new NavegadorCaiu(erro) : traduzirQueda(erro);
    }
  };
}

// Fechar um navegador caído pode falhar ou nunca responder: nenhum dos dois pode esconder o erro do render.
export async function fecharNavegador(navegador: Navegador): Promise<void> {
  let prazo: NodeJS.Timeout | undefined;
  await Promise.race([
    Promise.resolve(navegador.close({ silent: true })).catch(() => {}),
    new Promise<void>((desistir) => {
      prazo = setTimeout(desistir, PRAZO_PARA_FECHAR_MS);
    }),
  ]);
  clearTimeout(prazo);
}
