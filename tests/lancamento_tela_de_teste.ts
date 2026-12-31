// T44: o que cada cena da demonstração do lançamento mostra.
import assert from 'node:assert/strict';
import { MODELO } from './lancamento_de_teste.ts';
import type { Proporcao } from './modelo_de_teste.ts';
import { conferirDemonstracao, escritos, lista } from './modelo_tela_de_teste.ts';

const POR_TIPO: Record<string, string[]> = {
  lanca_gancho: ['texto'],
  lanca_tela: ['produto', 'titulo'],
  lanca_acao: ['titulo', 'campo', 'digitado', 'botao'],
  lanca_resultado: ['titulo', 'aviso_na_tela'],
  lanca_final: ['marca', 'chamada', 'apoio', 'aviso'],
};

export function textosDoLancamento(tipo: string, p: Record<string, unknown>): string[] {
  assert.ok(POR_TIPO[tipo], `cena desconhecida: ${tipo}`);
  const itens = [...lista(p.itens), ...lista(p.novo)].flatMap((item) => item.split('|'));
  return [...escritos(p, ...POR_TIPO[tipo]), ...itens];
}

export function conferirLancamento(proporcao: Proporcao): void {
  conferirDemonstracao(MODELO, {
    tarefa: 'T44',
    textosDaCena: textosDoLancamento,
    instante: () => 0.85,
    // Peças da interface atravessam a tela e a câmera entra em close.
    soOsProprios: (tipo) => tipo !== 'lanca_final',
  }, proporcao);
}
