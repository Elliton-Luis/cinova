// T43 a T45: o que os perfis de modelo pronto têm em comum: a demonstração e a linha do tempo. Sem navegador.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { linhaSemVoz, REPOSITORIO } from './anuncio_de_teste.ts';

export type Proporcao = '16:9' | '9:16';

export function criarModelo(perfil: string, demonstracao: string, proporcaoDaDemo: Proporcao) {
  const DEMO = path.join(REPOSITORIO, 'exemplos', demonstracao);
  /** O roteiro de demonstração, no formato pedido; sem pedido, o do contrato. */
  const lerDemo = (formato: string = proporcaoDaDemo): string =>
    readFileSync(DEMO, 'utf-8').replace(/^formato:.*$/m, `formato: ${formato}`);
  /** Um roteiro do perfil com as cenas dadas. */
  const roteiro = (cenas: string, formato: string = proporcaoDaDemo): string =>
    `titulo: Modelo de teste\nperfil: ${perfil}\nformato: ${formato}\n${cenas}\n`;
  const linha = (texto: string): TimelineProjeto => linhaSemVoz(texto, perfil);
  /** Sem sons, para renderizar quadros. */
  const mudo = (texto: string): TimelineProjeto => ({ ...linha(texto), sons: [] });
  return { perfil, proporcaoDaDemo, DEMO, lerDemo, roteiro, linha, mudo };
}

export type Modelo = ReturnType<typeof criarModelo>;
