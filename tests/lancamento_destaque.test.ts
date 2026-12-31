// `destaque` do lanca_gancho colore o trecho dentro do bloco, e não só o bloco inteiro. Sem navegador.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import React from 'react';
import perfil from '../perfis/lancamento/perfil.json' with { type: 'json' };
import { DUBLES_DO_LANCAMENTO, empacotarComDubles, exigir } from './pacote_sem_navegador.ts';

const { renderToStaticMarkup } = exigir('react-dom/server') as { renderToStaticMarkup: (e: React.ReactElement) => string };
let Gancho: React.FC<{ params: Record<string, string> }>;

before(async () => {
  // A medida do texto: 50 px por letra, com a letra em 100 px.
  Object.assign(globalThis, {
    tema: perfil.tema,
    document: {
      createElement: () => ({ style: {}, textContent: '', get offsetWidth() { return this.textContent.length * 50; }, remove() {} }),
      body: { appendChild() {} },
    },
  });
  Gancho = (await empacotarComDubles<{ default: typeof Gancho }>('perfis/lancamento/cenas/lanca_gancho.tsx', DUBLES_DO_LANCAMENTO)).default;
});

/** O texto da tela sem espaços, e o trecho dele que saiu na cor do destaque. */
function desenhar(destaque: string): { tudo: string; colorido: string } {
  const html = renderToStaticMarkup(React.createElement(Gancho, { params: { texto: 'Você perde clientes / Todo dia', destaque } }));
  const cores: string[] = [''];
  let [tudo, colorido] = ['', ''];
  for (const [, fecha, atributos, solta, texto] of html.matchAll(/<(\/)?\w+([^>]*?)(\/)?>|([^<]+)/g)) {
    if (texto) {
      const letras = texto.replace(/\s|&#x27;|&nbsp;/g, '');
      tudo += letras;
      if (cores.at(-1)!.toLowerCase() === perfil.tema.destaque.toLowerCase()) colorido += letras;
    } else if (fecha) cores.pop();
    else if (!solta) cores.push(/(?:^|[;"])color:([^;"]+)/.exec(atributos)?.[1] ?? cores.at(-1)!);
  }
  return { tudo, colorido };
}

for (const [nome, destaque, colorido] of [
  ['uma palavra dentro do bloco', 'clientes', 'clientes'],
  ['um trecho que cruza a quebra de linha', 'perde clientes', 'perdeclientes'],
  ['um trecho do segundo bloco', 'dia', 'dia'],
  ['o bloco inteiro', 'Todo dia', 'Tododia'],
  ['sem destaque', '', ''],
]) {
  test(`lanca_gancho: ${nome} sai na cor do destaque, e so ele`, () => {
    assert.deepEqual(desenhar(destaque), { tudo: 'VocêperdeclientesTododia', colorido });
  });
}
