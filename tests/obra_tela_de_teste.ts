// T45: o que cada cena da demonstração da obra mostra.
import assert from 'node:assert/strict';
import type { Proporcao } from './modelo_de_teste.ts';
import { conferirDemonstracao, escritos, lista } from './modelo_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

const POR_TIPO: Record<string, string[]> = {
  obra_antes: ['titulo'],
  obra_etapa: ['titulo', 'texto'],
  obra_comparacao: ['titulo', 'antes', 'depois'],
  obra_final: ['marca', 'chamada', 'apoio', 'aviso'],
};

export function textosDaObra(tipo: string, p: Record<string, unknown>): string[] {
  assert.ok(POR_TIPO[tipo], `cena desconhecida: ${tipo}`);
  const textos = [...escritos(p, ...POR_TIPO[tipo]), ...lista(p.rotulos)];
  return tipo === 'obra_etapa' ? [...textos, `${p.numero} de 4`] : textos;
}

export function conferirObra(proporcao: Proporcao): void {
  conferirDemonstracao(MODELO, {
    tarefa: 'T45',
    textosDaCena: textosDaObra,
    // Na comparação, a linha no meio mostra o antes e o depois.
    instante: (tipo) => (tipo === 'obra_comparacao' ? 0.5 : 0.8),
    soOsProprios: () => false,
    marcador: { tipo: 'obra_etapa', total: 4 },
  }, proporcao);
}
