# T54, T57, T58, T59 e T61: explicação

Cinco tasks num commit só, porque uma muda a outra: a T61 trocou as pastas das outras antes do primeiro commit.
O caminho é: `live-guardar` → `audio-extrair` → `audio-transcrever` → `corte-montar`.

## 1. A casca das ferramentas (T54, `cabine/ferramentas/`)
Cada ferramenta diz o nome, os parâmetros e um exemplo. A casca confere a entrada e responde sempre no mesmo formato, que um agente lê com `--json`.
```ts
const { entrada, erros } = validarEntrada(ferramenta, args);     // confere tudo antes de executar
if (erros.length) { /* responde os erros, cada um com como_corrigir */ return SAIDA_DE_ENTRADA_ERRADA; }  // código 2
const resposta = await obterResposta(ferramenta, entrada, saidas);  // executa; uma falha vira resposta, não queda
return resposta.ok ? SAIDA_CERTA : SAIDA_DE_FALHA;                  // código 0 ou 1
```
Um erro que ninguém previu vira `falha_interna`, sem mostrar a mensagem original, que pode ter uma chave.

## 2. Cada live numa pasta (T61, `engine/live/`)
**Antes:** o plano era guardar o caminho do vídeo no Windows. Noutro computador, a montagem não acharia o original.
**Agora:** `lives/<data>_<nome>/` tem o original, a ficha, o som, as palavras e os cortes.
```ts
gravarFicha(pasta, ficha);        // a ficha vem primeiro: se cair a luz aqui, a próxima chamada completa a pasta
mover(origem, pasta, ficha);      // renomeia o original; ele nunca deixa de existir num dos dois lugares
```
```ts
if (codigoDe(falha) !== 'EXDEV') throw falha;            // EXDEV: `lives/` está em outro disco
return guardarPorCopia(arquivo, nome, ficha, antes);     // copia, confere o tamanho, grava no disco e só então apaga
```
A limpeza só apaga nomes exatos de som, que se refazem de graça:
```ts
const SOM_GRAVADO = /^som(_\d+_\d+)?\.ogg(\.\d+\.tmp)?$/;  // `som da festa.ogg`, do usuário, não casa
```

## 3. Tirar o som (T57, `engine/audio/bruto/extrair.ts`)
```ts
`[0:a:${i}]asetpts=PTS-(${instante_zero_s})/TB,`                              // o zero do som é o zero do vídeo
`aresample=…:async=1:min_hard_comp=${MENOR_BURACO_S}:first_pts=0`             // buraco de 10 ms ou mais vira silêncio
`amix=inputs=${faixas}:normalize=0,alimiter=limit=0.95:level=false:latency=true`  // soma as faixas sem baixar a voz nem estourar
```
`-map_metadata -1 -map_chapters -1` tira título e autor. Um `.ts` emendado é recusado, com o comando que o refaz.

## 4. Transcrever sem pagar duas vezes (T58, `engine/transcricao/`)
```ts
writeFileSync(arquivo, …, { flag: 'wx' });   // cria a marca; se ela já existe, falha, e nada é enviado
```
```ts
.update(JSON.stringify([id, nomeDoSom, idioma, VERSAO_DA_TRANSCRICAO]))  // a chave vem da live, não dos bytes do som
```
Outro FFmpeg gera outros bytes para o mesmo som. Com a chave pela live, o outro computador reconhece as palavras.
Sem `--enviar`, não há rede. O nome enviado é sempre `som.ogg`. Se não der para saber se o serviço recebeu, a marca fica, e a ferramenta manda perguntar ao usuário.

## 5. Montar o corte (T59, `engine/corte/`)
O que fica no vídeo (`trechos_que_ficam.ts`):
```ts
if (silencio > SILENCIO_LONGO_S) {                                      // pausa de mais de 0,5 s
  const sobra = som.reacao ? Math.min(silencio, SILENCIO_ANTES_DA_REACAO_S) : SILENCIO_QUE_FICA_S;  // ficam 0,2 s, ou até 0,8 s antes de um riso ou grito
```
Imagem e som usam a mesma lista de trechos, em quadros inteiros. Por isso não saem de sincronia.

A memória (`som_em_disco.ts`):
```ts
const amostras = new Float32Array(quadros * AMOSTRAS_POR_QUADRO);   // só o tamanho do que fica, não da live
preencher(descritor, destino, (trechos[i]!.de - primeiro_quadro) * AMOSTRAS_POR_QUADRO);  // lê cada trecho direto do disco
```
Com 3 horas de som, o Node usou 106 MB.

O FFmpeg preso (`rodar_ffmpeg.ts`):
```ts
if (vistos.get(chave!) === valor) continue;   // o mesmo número de novo não conta como avanço
reiniciar();                                  // avançou: mais 120 s de prazo; sem avanço, o processo é encerrado
```
`-aac_coder fast` evita um laço sem fim do próprio FFmpeg em alguns sons mono.

O corte só aparece pronto (`publicar_corte.ts`): o vídeo nasce com nome temporário e troca de nome no fim. Se falhar, a pasta do corte sai inteira.

## 6. Abre brecha?
- A chave da Speechmatics nunca aparece em erro, e o `fetch` não segue redirecionamento.
- `anexar-audio` recusa `input/lives/`, para uma live não ir parar num projeto.
- `lives/` e `marcas/` ficam fora do Git, com voz, máscara e transcrição.

## 7. O que a revisão achou
- Uma ficha inválida criava uma segunda pasta para a mesma live.
- O FFmpeg podia ficar preso para sempre.
- Um `.ts` emendado perdia a sincronia.
- Um erro inesperado podia mostrar a chave.

Tudo foi corrigido e tem teste.

## 8. Limites
- A Speechmatics nunca foi chamada de verdade: falta a chave. Os testes usam um servidor falso.
- Um corte usa perto de 640 MB no FFmpeg, e uma live de 3 h ocupa 2 GB de disco enquanto o corte é feito.
- Um processo morto à força deixa uma pasta `corte-*` na pasta temporária do sistema.
- T55 e T56 têm só o contrato. O código delas não existe.

## 9. O que o GitHub achou depois do primeiro envio
- **FFmpeg preso no Windows:** o `ffmpeg.exe` do Chocolatey é um lançador. Encerrar só ele deixava o FFmpeg vivo.
  ```ts
  spawn('taskkill', ['/PID', String(processo.pid), '/T', '/F'], …);  // encerra o lançador e tudo o que ele abriu
  ```
- **Nome curto de pasta (`RUNNER~1`):** `reconhecerArquivoDaLive` agora usa `realpathSync.native`, que devolve o nome verdadeiro.
- **Quadros que variam:** na escala 0,25 dos testes, o Chrome às vezes pinta de outro jeito a borda de 1 pixel. No tamanho do vídeo final, a maior diferença em 88 desenhos foi 2 em 255. O teste redesenha os dois quadros até 2 vezes antes de falhar.
