// Avisos sobre o que a tela mostra: texto que mal se lê, cena de cartão e trecho sem gesto.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro, PerfilVideo } from '../contratos.ts';
import { dividirPalavras } from './palavras.ts';
import { estimarSegundos, PALAVRAS_POR_SEGUNDO } from './pausa.ts';
import { quadroMandado } from './tempo_dos_elementos.ts';

type Regras = NonNullable<PerfilVideo['avisos_da_tela']>;

const escrito = (cena: CenaRoteiro, chave: string): string => String(cena.params[chave] ?? '').trim();
const segundosNaTela = (cena: CenaRoteiro): number => estimarSegundos(cena) + (cena.pausa ?? 0);

// O tempo de cada palavra é a posição dela na fala: ainda não há áudio.
function avisarTextoTardio(cena: CenaRoteiro, { leitura }: Regras): string[] {
  if (!leitura) return [];
  const palavras = cena.falas
    .flatMap((f) => dividirPalavras(f.texto))
    .map((texto, i) => ({ texto, inicio: i / PALAVRAS_POR_SEGUNDO, fim: (i + 1) / PALAVRAS_POR_SEGUNDO }));
  const minimo = leitura.min_s_por_cena?.[cena.tipo] ?? leitura.min_s;
  return leitura.textos.flatMap((texto) => {
    const quando = escrito(cena, `quando_${texto}`);
    const entrada = escrito(cena, texto) ? quadroMandado(quando, palavras) : null;
    if (entrada === null) return [];
    const sobra = segundosNaTela(cena) - entrada;
    if (sobra >= minimo) return [];
    return [`Cena "${cena.id}": quando_${texto}="${quando}" deixa o texto cerca de ${sobra.toFixed(1)} s na tela, menos de ${minimo} s. Use uma palavra do começo ou do meio da fala.`];
  });
}

function avisarCartao(cena: CenaRoteiro, { cartoes }: Regras): string[] {
  const semImagem = !escrito(cena, 'imagem') && !escrito(cena, 'busca_imagem');
  const ehCartao = cartoes?.sempre.includes(cena.tipo) || (semImagem && cartoes?.sem_imagem.includes(cena.tipo));
  if (!ehCartao) return [];
  return [`Cena "${cena.id}": "${cena.tipo}" é cartão e vira slide neste perfil. Ponha o contraste no titulo de uma cena com a obra.`];
}

function listarTrechosSemGesto(cenas: CenaRoteiro[], { max_sem_gesto_s: maximo, gestos_fortes: gestos }: Regras): string[] {
  if (!maximo) return [];
  const trechos: CenaRoteiro[][] = [[]];
  for (const cena of cenas) {
    if (METADADOS_CENAS[cena.tipo]?.gesto_forte?.(cena.params)) trechos.push([]);
    else trechos.at(-1)!.push(cena);
  }
  return trechos.flatMap((trecho) => {
    const total = trecho.reduce((soma, c) => soma + segundosNaTela(c), 0);
    if (total <= maximo) return [];
    return [`Da cena "${trecho[0].id}" à cena "${trecho.at(-1)!.id}": cerca de ${Math.round(total)} s sem gesto forte, mais de ${maximo} s. Ponha ${gestos ?? 'um gesto forte numa cena desse trecho'}.`];
  });
}

export function listarAvisosDaTela(cenas: CenaRoteiro[], regras: PerfilVideo['avisos_da_tela']): string[] {
  if (!regras) return [];
  return [
    ...cenas.flatMap((cena) => [...avisarTextoTardio(cena, regras), ...avisarCartao(cena, regras)]),
    ...listarTrechosSemGesto(cenas, regras),
  ];
}
