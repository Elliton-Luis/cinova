// T43: o que cada cena da demonstração do explicativo mostra.
import assert from 'node:assert/strict';
import { MODELO } from './explicativo_de_teste.ts';
import type { Proporcao } from './modelo_de_teste.ts';
import { conferirDemonstracao, escritos } from './modelo_tela_de_teste.ts';

const POR_TIPO: Record<string, string[]> = {
  explica_pergunta: ['texto'],
  explica_mapa: ['titulo'],
  explica_etapa: ['titulo', 'texto'],
  explica_acao: ['marca', 'acao', 'contato', 'aviso'],
};

export function textosDoExplicativo(tipo: string, p: Record<string, unknown>): string[] {
  assert.ok(POR_TIPO[tipo], `cena desconhecida: ${tipo}`);
  const textos = escritos(p, ...POR_TIPO[tipo]);
  return tipo === 'explica_etapa' ? [...textos, `${p.numero} de 4`] : textos;
}

export function conferirExplicativo(proporcao: Proporcao): void {
  conferirDemonstracao(MODELO, {
    tarefa: 'T43',
    textosDaCena: textosDoExplicativo,
    // O mapa apagado termina em cima da primeira estação: o título é medido no meio.
    instante: (tipo) => (tipo === 'explica_mapa' ? 0.5 : 0.8),
    soOsProprios: (tipo) => tipo === 'explica_mapa',
    marcador: { tipo: 'explica_etapa', total: 4 },
  }, proporcao);
}
