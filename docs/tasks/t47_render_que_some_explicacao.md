# T47: explicação

O render que sumia vinha do cache em disco do webpack 5.105.0. Agora o empacotamento termina, e um passo parado falha com o nome dele.

## 1. A causa, com a prova

O `bundle()` do Remotion só termina depois que o webpack grava o cache. No fim da gravação, o webpack troca o nome de `index.pack_` para `index.pack`. O código está em `node_modules/webpack/lib/serialization/FileMiddleware.js`:

```js
await new Promise((resolve) => {                          // promessa que só tem `resolve`
  this.fs.rename(`${filename}_`, filename, (err) => {     // troca o índice novo pelo antigo
    if (err) return reject(err);                          // `reject` é da promessa de fora, que já resolveu
    resolve();                                            // no erro, ninguém chama isto
  });
});
```

Se o `rename` falhar, a promessa de dentro nunca termina. O disco já não tem trabalho, então a fila do Node esvazia. O processo sai com o render pendente.

O `rename` falha quando dois processos gravam o mesmo cache ao mesmo tempo. O primeiro leva o `index.pack_`, e o segundo recebe `ENOENT`. Os testes do GitHub rodam vários processos juntos, com o cache vazio no começo.

**Provado neste PC:** um `bundle()` de verdade, com o `index.pack_` apagado antes do `rename`, saiu com código 0. O `bundle()` não resolveu nem rejeitou, e o Node não tinha recurso ativo.

**Hipótese:** as 3 rodadas do GitHub tiveram essa corrida. A rodada `52665372130` tem o aviso `Caching failed for pack: ENOENT ... rename`, que mostra processos a disputar o cache. Nenhum log mostra o `rename` do índice, porque o webpack não escreve nada nesse caso.

## 2. A correção (`engine/render/empacotar.ts`)

```ts
const tolerarFalhaNoIndiceDoCache = {                          // plugin do webpack
  apply(compiler) {                                            // roda antes de o cache ser criado
    const disco = compiler.intermediateFileSystem;             // o disco que o cache usa
    compiler.intermediateFileSystem = Object.assign(Object.create(disco), {   // cópia que herda o resto
      rename: (de, para, fim) =>
        disco.rename(de, para, (erro) => fim(para.endsWith('index.pack') ? null : erro)),  // só o índice ignora o erro
    });
  },
};
```

Se a troca do índice falhar, o próximo processo só monta o cache de novo. O pacote e os pixels não mudam. Os segmentos (prévia e final) usam a mesma função.

**Alternativa descartada:** desligar o cache. Cada render ficaria mais lento.

## 3. O limite de cada passo (`engine/render/passos_do_render.ts`)

| Passo | Prazo | Se parar |
|---|---|---|
| empacotar os arquivos do vídeo | 300 s | falha com o nome do passo |
| baixar o navegador | 1800 s | falha com o nome do passo |
| abrir o navegador | 60 s | nova tentativa com navegador novo |
| escolher a composição | 150 s | nova tentativa com navegador novo |
| renderizar o quadro | 150 s | nova tentativa com navegador novo |
| fechar o navegador | 10 s (já existia) | o comando segue |

```ts
const prazoMs = Number(process.env.HS_PRAZO_DO_PASSO_MS) || PRAZOS_MS[passo];  // a variável serve aos testes
return await Promise.race([
  operacao,                                                                    // o passo
  new Promise((_, falhar) => {
    prazo = setTimeout(() => falhar(new PassoParado(passo, prazoMs)), prazoMs); // o timer mantém o processo vivo
  }),
]);
clearTimeout(prazo);                                                           // no `finally`: não atrasa a saída
```

Em `engine/render/quadros_parados.ts`:

```ts
await esperarPasso('baixar o navegador', ensureBrowser({ browserExecutable }));  // o download fica fora do prazo de abrir
const abrindo = openBrowser('chrome', { chromiumOptions, browserExecutable });  // guarda a promessa
const navegador = await esperarPassoDoNavegador('abrir o navegador', abrindo).catch((erro) => {
  abrindo.then(fecharNavegador, () => {});                                      // fecha o que abrir depois do prazo
  throw traduzirQueda(erro);
});
```

O `openBrowser` baixa o Chrome quando ele falta. Sem o passo separado, uma rede lenta passaria dos 60 s. O download não ganha segunda tentativa, porque o Remotion põe a segunda na fila atrás da primeira.

`esperarPassoDoNavegador` troca `PassoParado` por `NavegadorCaiu`. Assim a segunda tentativa da T37 vale também para o passo parado.

Em `cabine/cli.ts`:

```ts
if (e instanceof PassoParado) console.error(mensagemDeParada());  // o empacotamento parado mantém o texto da T37
```

## 4. Os testes

- `tests/render_que_some_cache.test.ts`: `bundle()` de verdade, com o índice levado antes do `rename`.
- `tests/render_que_some_passos.test.ts`: um dublê deixa cada passo pendente.
- `tests/sem_sucesso_falso.test.ts`: o caso do pacote pendente agora passa `HS_PRAZO_DO_PASSO_MS: '2000'`. As conferências não mudaram.
- Os apoios `auditoria_de_teste.ts`, `filme_de_teste.ts`, `folha_quadros_de_teste.ts`, `quadro_de_teste.ts` e `ensaio_midia_falha.test.ts` chamam o `bundle` de verdade, com `tolerarCacheDisputado` e `esperarPasso`. O `renderFrames` de `filme_de_teste.ts` tem o passo `renderizar o trecho`, de 600 s.

Os apoios não usam `empacotar`. Ele importa o `bundle` só na hora do uso, e aí recebe o dublê de `remotion_duble.ts`. O `import` no topo do apoio resolve antes do dublê:

```ts
import { bundle } from '@remotion/bundler';   // o de verdade: resolve antes de qualquer dublê
await esperarPasso('empacotar os arquivos do vídeo',
  bundle({ entryPoint, publicDir, webpackOverride: tolerarCacheDisputado }));  // mesma tolerância do produto
```

## 5. O que sobra

- Os apoios de teste têm o limite, mas não têm a segunda tentativa.
- Os segmentos não ganharam limite por passo. Eles ganharam a correção do cache.
- O defeito continua no webpack. Numa versão nova, confira se o `reject` já está certo e apague o plugin.
- As 8 partes do GitHub ainda não rodaram com a correção.
- A pasta `node_modules/.cache/webpack` tem 11 GB neste PC. Esta task não muda isso.
