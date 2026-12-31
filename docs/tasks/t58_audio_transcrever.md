# T58: `audio-transcrever`

**Objetivo:** transformar o áudio em palavras com tempo, pessoa e risos.
**Depende de:** T57.
**Onde:** `cabine/ferramentas/audio_transcrever.ts` (casca) e `engine/transcricao/` (`tipos.ts`, `speechmatics.ts` só com a rede, `traduzir_speechmatics.ts` pura, `trabalho_pendente.ts`).
**Fora:** outro serviço, áudio reduzido e arquivo de mais de 4 h.

## Entrada
`audio` (obrigatório). `idioma` (padrão `pt`; só duas ou três letras minúsculas, ou `idioma_invalido`, sem rede). `enviar` (`sim_nao`, padrão não). `gasta: true`.

## Rede (documentação lida em 2026-12-31)
- Base `https://eu1.asr.api.speechmatics.com/v2`. Cabeçalho `Authorization: Bearer <chave>`.
- Criar: `POST /jobs`, multipart, com `data_file` e `config`. Resposta 201: `{"id":"…"}`.
- `config`: `{"type":"transcription","transcription_config":{"language":"pt","model":"enhanced","diarization":"speaker"},"audio_events_config":{"types":["laughter"]}}`.
- Estado: `GET /jobs/<id>`, com `status` em `running`, `done`, `rejected`, `deleted` ou `expired`. O leitor aceita `status` na raiz ou dentro de `job`.
- Resultado: `GET /jobs/<id>/transcript?format=json-v2`. Palavra: `results[]` com `type` (`word` ou `punctuation`), `start_time`, `end_time` e `alternatives[0]` (`content`, `confidence`, `speaker`). Pessoa: `S1`, `S2`…, ou `UU` se não souber. Riso: `audio_events[]` com `type`, `start_time`, `end_time`.
- Apagar: `DELETE /jobs/<id>`.
- **Não confirmado:** se o Ogg com Opus é aceito (a página diz só `ogg`), o preço dos eventos de som e o erro de crédito acabado.

## Ordem de decisão
1. `audio` só aceita `gravacoes/<id>/som.ogg` ou `som_<de>_<ate>.ogg`. Outro caminho: `audio_invalido`, sem rede, com o comando de `audio-extrair`. O arquivo precisa ser Ogg de verdade, só com som, legível e de até 4 h; se não, também é `audio_invalido`. Assim, o vídeo nunca sai do PC. Vale o caminho real: um atalho leva à mesma marca e às mesmas palavras.
2. Palavras já guardadas: devolve o resultado, com `"repetido": true`, sem rede e sem chave, com ou sem `enviar`.
3. Sem `enviar`: nenhuma rede. `resultado` traz `minutos`, `ja_transcrito: false` e `pendente`. `proximo` traz o comando com `--enviar`.
4. Com `enviar` e trabalho pendente: só consulta esse trabalho.
5. Se não: envia.

## Nunca pagar duas vezes
6. Antes do envio, cria `trabalho_<chave>.json` com `wx` e `{estado: "enviando", pid}`. Depois do 201, grava o número do trabalho.
7. Marca sem número e PID vivo: `em_andamento`, com o caminho da marca, porque o sistema pode reusar um PID. PID morto: `envio_incerto`, sem rede. `como_corrigir` manda o orquestrador perguntar ao usuário, conferir o painel da Speechmatics e só então apagar a marca.
8. A marca sai sozinha só quando o serviço com certeza não criou o trabalho: resposta 4xx (`envio_recusado`, fora 401 e 403) ou conexão que não abriu. Com 5xx, queda no meio ou 201 ilegível, ela fica como `incerto`, e o erro é `envio_incerto`.
9. `rejected`, `deleted`, `expired` ou 404: apaga a marca e devolve `trabalho_recusado` ou `trabalho_perdido`. Não reenvia sozinho.
   - Resposta em formato inesperado (palavra sem texto, tempo que não é número): `servico_falhou`. A marca fica, e o trabalho não é apagado no serviço.
   - **Limite aceito:** o envio e a resposta cabem em cerca de 5 min, o prazo do `fetch`. Um trecho de 20 min tem perto de 5 MB.

## Outros comportamentos
10. O nome enviado é sempre `som.ogg`. Nome, pasta e título do usuário não saem do PC.
11. A chave vem de `SPEECHMATICS_API_KEY`. Sem ela: `chave_faltando`. Ela não aparece em saída, log nem arquivo. 401 e 403: `chave_recusada`. A variável entra vazia no `.env.exemplo` e na lista que `provedores_texto.ts` apaga antes de chamar outro programa.
12. Consulta a cada 5 s, por até 30 min; depois, `demorou`. Três consultas seguidas com 429, 5xx ou queda: `servico_falhou`, com o número HTTP e sem o corpo. Nos dois casos, a próxima chamada continua o trabalho.
13. Grava `gravacoes/<id>/palavras_<chave>.json`: `{versao, idioma, duracao_s, palavras: [{texto, de, ate, pessoa, confianca}], risos: [{de, ate}]}`. Os tempos valem no vídeo original: o começo do trecho vem do nome do arquivo e é somado. A pontuação cola na palavra anterior. `pessoa` é 1, 2, 3…, pela ordem de entrada, ou `null` para `UU`.
14. `<chave>`: 12 primeiros caracteres do SHA-1 dos bytes do áudio, do idioma, do começo do trecho e de `VERSAO_DA_TRANSCRICAO`.
15. Depois de guardar as palavras, apaga a marca e o trabalho no serviço. Se apagar no serviço falhar, é aviso.
16. `resultado`: `palavras` (caminho), `quantas`, `pessoas`, `risos`, `minutos` e os primeiros 200 caracteres do texto. Zero palavras: aviso `sem_fala`.

## Prova
- A ferramenta nasce de `criarAudioTranscrever({enderecoBase, lerChave, esperar, agora})`. O catálogo usa os valores reais. Nenhuma opção do usuário troca o endereço.
- Servidor HTTP de mentira, local, sobre todos os itens. Conferir campos, `config` e nome no corpo recebido.
- Queda no meio do envio, processo morto e duas chamadas juntas: o servidor recebe um envio só.
- Nenhum teste chama a Speechmatics nem lê a chave real. O teste pelo `cli` roda sem `--env-file` e sem `--enviar`. Um teste procura a chave de mentira em tudo o que sai.
- A chamada real é uma só, feita depois, com a chave do usuário.
