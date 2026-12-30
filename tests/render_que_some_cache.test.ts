// T47 comp. 1 e 2: outro processo grava o mesmo cache do webpack no meio do empacotamento, com o Remotion de verdade.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { empacotar } from '../engine/render/empacotar.ts';
import { esperarPasso } from '../engine/render/passos_do_render.ts';

type Renomear = (de: string, para: string, fim: (erro: NodeJS.ErrnoException | null) => void) => void;
// O mesmo objeto que o webpack usa para gravar o cache.
const disco = createRequire(import.meta.url)('graceful-fs') as { rename: Renomear };

test('T47 comp. 2: o pacote termina quando outro processo leva o índice do cache antes', async (t) => {
  // Um projeto mínimo só para este teste: o cache dele é novo, então o webpack sempre grava o índice.
  const raiz = path.resolve(import.meta.dirname, '../node_modules/.cache');
  mkdirSync(raiz, { recursive: true });
  const projeto = mkdtempSync(path.join(raiz, 'render_que_some_'));
  writeFileSync(path.join(projeto, 'package.json'), '{}');
  const entryPoint = path.join(projeto, 'entrada.tsx');
  writeFileSync(entryPoint, "import { registerRoot } from 'remotion';\nregisterRoot(() => null);\n");
  const original = disco.rename;
  let levados = 0;
  disco.rename = (de, para, fim) => {
    // Sem o temporário, o `rename` do sistema devolve ENOENT, como na corrida entre dois processos.
    if (de.endsWith('index.pack_')) { levados += 1; rmSync(de); }
    original(de, para, fim);
  };
  let pacote = '';
  t.after(() => {
    disco.rename = original;
    for (const pasta of [projeto, pacote]) if (pasta) rmSync(pasta, { recursive: true, force: true });
  });

  // Sem a correção o pacote nunca termina: o prazo transforma a espera em falha, com ou sem fila vazia.
  pacote = await esperarPasso('empacotar os arquivos do vídeo', empacotar({ entryPoint }));

  assert.equal(levados, 1);
  assert.ok(existsSync(path.join(pacote, 'bundle.js')));
});
