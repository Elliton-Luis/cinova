// Avisos sobre o texto da tela. O catálogo diz o que conferir em cada cena.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro } from '../contratos.ts';
import { copiaAFala } from './copia_da_fala.ts';
import { dividirPalavras } from './palavras.ts';

const escrito = (cena: CenaRoteiro, chave: string): string => String(cena.params[chave] ?? '').trim();

function avisarCopias(cena: CenaRoteiro): string[] {
  if (escrito(cena, 'citacao') === 'true') return [];
  const fala = cena.falas.map((f) => f.texto).join(' ');
  return (METADADOS_CENAS[cena.tipo]?.parametros_de_sintese ?? [])
    .filter((chave) => copiaAFala(escrito(cena, chave), fala))
    .map((chave) => `Cena "${cena.id}": o parâmetro "${chave}" copia a fala: "${escrito(cena, chave)}". Escreva uma síntese ou use citacao=true.`);
}

function avisarSignificadoIncompleto(cena: CenaRoteiro): string[] {
  const [termo, significado] = [escrito(cena, 'termo'), escrito(cena, 'significado')];
  if (Boolean(termo) === Boolean(significado)) return [];
  const [ha, falta] = termo ? ['termo', 'significado'] : ['significado', 'termo'];
  return [`Cena "${cena.id}": há "${ha}" sem "${falta}".`];
}

function avisarQuandoIgnorado(cena: CenaRoteiro): string[] {
  // Sem o tempo da voz: só importa quais palavras a fala tem.
  const ditas = cena.falas.flatMap((f) => dividirPalavras(f.texto)).map((texto) => ({ texto, inicio: 0, fim: 0 }));
  const lidos = METADADOS_CENAS[cena.tipo]?.quandos_lidos?.(cena.params, ditas);
  if (!lidos) return [];
  return Object.keys(cena.params)
    .filter((chave) => chave.startsWith('quando_') && escrito(cena, chave) && !lidos.includes(chave.slice('quando_'.length)))
    .map((chave) => chave === 'quando_texto' && escrito(cena, 'citacao') === 'true'
      ? `Cena "${cena.id}": "quando_texto" é ignorado, porque a citação dita segue a fala. Apague o parâmetro ou tire citacao=true.`
      : `Cena "${cena.id}": "${chave}" não muda nada nesta cena. Apague o parâmetro.`);
}

export const listarAvisosDeTexto = (cena: CenaRoteiro): string[] => [
  ...avisarCopias(cena),
  ...avisarSignificadoIncompleto(cena),
  ...avisarQuandoIgnorado(cena),
];
