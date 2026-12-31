// Cor do cliente fora do hex usa a cor do perfil.json, sem NaN, nos 3 perfis que derivam a paleta. Sem navegador.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import React from 'react';
import type { TemaVisualPerfil } from '../engine/contratos.ts';
import { coresApagadas, corNoCenario } from '../perfis/explicativo/cenas/comum/cores.ts';
import explicativo from '../perfis/explicativo/perfil.json' with { type: 'json' };
import lancamento from '../perfis/lancamento/perfil.json' with { type: 'json' };
import { coresDaObra } from '../perfis/obra_em_etapas/cenas/comum/cores.ts';
import obra from '../perfis/obra_em_etapas/perfil.json' with { type: 'json' };
import { DUBLES_DO_LANCAMENTO, empacotarComDubles, exigir } from './pacote_sem_navegador.ts';

const { renderToStaticMarkup } = exigir('react-dom/server') as { renderToStaticMarkup: (e: React.ReactElement) => string };
const { useCena } = await empacotarComDubles<{ useCena: () => { c: Record<string, string> } }>(
  'perfis/lancamento/cenas/comum/palco.tsx', DUBLES_DO_LANCAMENTO);

type Cena = { c: Record<string, string>; tema: TemaVisualPerfil };
const { useCena: useCenaDoExplicativo } = await empacotarComDubles<{ useCena: () => Cena }>(
  'perfis/explicativo/cenas/comum/palco.tsx', DUBLES_DO_LANCAMENTO);

/** O que um `useCena` entrega à cena quando o tema do perfil é `tema`. */
function cenaDe<T>(usar: () => T, tema: TemaVisualPerfil): T {
  Object.assign(globalThis, { tema });
  let cena!: T;
  renderToStaticMarkup(React.createElement(() => { cena = usar(); return null; }));
  return cena;
}

const PALETAS: [string, TemaVisualPerfil, (t: TemaVisualPerfil) => Record<string, string>][] = [
  // A conta das cenas: o tema e as cores do `useCena`, e o destaque em texto pelo `corNoCenario`.
  ['explicativo', explicativo.tema as TemaVisualPerfil, (t) => {
    const { c, tema } = cenaDe(useCenaDoExplicativo, t);
    return {
      ...c, texto_em_cor: corNoCenario(tema.destaque, tema),
      ...Object.fromEntries(Object.entries(coresApagadas(t)).map(([k, v]) => [`apagada_${k}`, v])),
    };
  }],
  ['lancamento', lancamento.tema as TemaVisualPerfil, (t) => cenaDe(useCena, t).c],
  ['obra_em_etapas', obra.tema as TemaVisualPerfil, coresDaObra],
];

for (const [perfil, tema, paleta] of PALETAS) {
  for (const ruim of ['red', '']) {
    for (const chave of ['destaque', 'destaque_secundario']) {
      test(`${perfil}: ${chave}="${ruim}" usa a cor do perfil, so com cores em hex`, () => {
        const cores = paleta({ ...tema, [chave]: ruim });

        for (const [nome, cor] of Object.entries(cores)) assert.match(cor, /^#([0-9a-f]{3}){1,2}$/i, `${nome}: "${cor}"`);
        assert.deepEqual(cores, paleta(tema));
      });
    }
  }
}
