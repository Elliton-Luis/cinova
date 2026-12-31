import { escreverResposta, listarCampos } from './escrever_resposta.ts';
import { SAIDA_CERTA, SAIDA_DE_ENTRADA_ERRADA, type Ferramenta, type Saidas } from './tipos.ts';
import { validarEntrada } from './validar_entrada.ts';

export const COMANDO_DA_LISTA = 'ferramentas';

export type Catalogo = {
  ferramentas: Ferramenta[];
  achar: (nome: string) => Ferramenta | undefined;
};

export function montarCatalogo(ferramentas: Ferramenta[], comandosAntigos: readonly string[]): Catalogo {
  const porNome = new Map<string, Ferramenta>();
  for (const ferramenta of ferramentas) {
    const { nome } = ferramenta;
    if (nome === COMANDO_DA_LISTA || comandosAntigos.includes(nome)) {
      throw new Error(`A ferramenta "${nome}" tem o nome de um comando que já existe.`);
    }
    if (porNome.has(nome)) throw new Error(`Há duas ferramentas com o nome "${nome}".`);
    porNome.set(nome, ferramenta);
  }
  return { ferramentas, achar: (nome) => porNome.get(nome) };
}

// O pedido da lista passa pela mesma validação de uma ferramenta.
function descreverPedidoDaLista(ferramentas: Ferramenta[]): Ferramenta {
  return {
    nome: COMANDO_DA_LISTA,
    descricao: 'Lista as ferramentas.',
    parametros: [
      { nome: 'nome', tipo: 'opcao', opcoes: ferramentas.map((f) => f.nome), descricao: 'Mostra uma ferramenta só.' },
    ],
    exemplo: 'npm run -s cli -- ferramentas --json',
    gasta: false,
    executar: () => ({ resultado: {} }),
  };
}

const descrever = ({ nome, descricao, parametros, exemplo, gasta }: Ferramenta) =>
  ({ nome, descricao, parametros, exemplo, gasta });

export function listarFerramentas(catalogo: Catalogo, args: string[], saidas: Saidas): number {
  const { entrada, erros } = validarEntrada(descreverPedidoDaLista(catalogo.ferramentas), args);
  if (erros.length) {
    escreverResposta({ ok: false, ferramenta: COMANDO_DA_LISTA, erros }, args, saidas);
    return SAIDA_DE_ENTRADA_ERRADA;
  }
  const escolhidas = catalogo.ferramentas.filter((f) => !entrada.nome || f.nome === entrada.nome).map(descrever);
  const resultado = { ferramentas: escolhidas };
  const linhas = entrada.nome ? listarCampos(resultado) : escolhidas.map((f) => `${f.nome}: ${f.descricao}`);
  escreverResposta({ ok: true, ferramenta: COMANDO_DA_LISTA, resultado, avisos: [], proximo: '' }, args, saidas, linhas);
  return SAIDA_CERTA;
}
