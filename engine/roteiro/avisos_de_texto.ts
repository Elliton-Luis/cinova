// Avisos sobre o texto da tela. O catálogo diz o que conferir em cada cena.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro } from '../contratos.ts';
import { copiaAFala } from './copia_da_fala.ts';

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

export const listarAvisosDeTexto = (cena: CenaRoteiro): string[] => [...avisarCopias(cena), ...avisarSignificadoIncompleto(cena)];
