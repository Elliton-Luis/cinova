# T61: cada live numa pasta completa

**Pedido do usuário (2026-12-31):** "as pastas devem ser organizadas em si e baseadas em si, todo fluxo deve ser organizado".
**Objetivo:** tudo de uma live fica na pasta dela, e nenhum arquivo guarda caminho de fora. Copiar a pasta para outro computador, com outro sistema, basta para continuar.
**Muda:** T57, T58 e T59, antes do primeiro commit. Não há dado antigo para manter, fora os do teste, que o orquestrador move.

## A pasta
```
lives/<data>_<nome>/
  original.<ext>          o vídeo, sem mudança
  live.json               ficha da live
  som/                    som.ogg, som_<de>_<ate>.ogg
  transcricao/            palavras_<chave>.json, trabalho_<chave>.json
  cortes/<nn>_<titulo>/   video.mp4 e corte.json
marcas/<marca>/           mascara.png (e o que o usuário quiser)
input/lives/              por onde a live entra
```
`lives/` substitui `gravacoes/` e `output/cortes_de_live/`. Entra no `.gitignore`. `DIR_LIVES` substitui `DIR_GRAVACOES`.

## Guardar a live
1. **Ferramenta nova `live-guardar`:** `arquivo` (obrigatório), `nome`, `dono` e `marca` (opcionais). A live entra por `input/lives/`; outro lugar: `fora_de_input`, com a instrução. `criar` não lê essa subpasta, e nenhum escopo de `limpar` a apaga: ela pode ter o único original. `anexar-audio` também recusa arquivo dessa subpasta.
2. **Conferir antes de mover:** o FFmpeg abre, não é `hls`, `concat` nem `dash`, e o tempo de um `.ts` não volta (`tempo_quebrado`; o arquivo refeito vai para `input/lives/`). Atalho: `arquivo_invalido`. Tamanho ou data que muda durante a leitura: `arquivo_em_uso`. Na recusa, o arquivo fica onde está.
3. **Ordem, sob `comTrava` em `lives/`:** escolher o nome, criar a pasta, gravar o `live.json`, renomear o original. Se `lives/` está em outro disco: copiar para um parcial, conferir o tamanho, gravar de verdade no disco (`fsync`), renomear e só então apagar a origem. Se a mudança falhar, a pasta nova sai e o arquivo fica. `live.json` sem original (queda no meio): a próxima chamada com o mesmo `id` completa a pasta.
4. **Nome:** `<data>` é o dia local; `<nome>` vem de `nome` ou do arquivo, só `[a-z0-9_]`; nome ocupado ganha número. A extensão é minúscula, só `[a-z0-9]`.
5. **Mesma live duas vezes:** o SHA-1 (`id`) já está num `live.json` com original: devolve a pasta que existe, com `repetido`, e avisa que o arquivo em `input/lives/` está sobrando. Não o apaga. Com `dono` ou `marca` na chamada, atualiza a ficha: é assim que se grava o dono depois. Para isso, `arquivo` também aceita o original que já está em `lives/<pasta>/`: nada se move, só a ficha muda. Ficha com o mesmo `id` e campo inválido: `live_invalida`, sem criar outra pasta.
6. **`live.json`:** `versao`, `id`, `original` (só o nome), `nome_de_origem`, `dono`, `marca`, tamanho, duração, largura, altura e fps. `original` com `/`, `\` ou `..`: `live_invalida`. Sem `dono`: aviso `sem_dono`, que manda perguntar de quem é a live. `marca` só aceita `[a-z0-9_]`, também quando lida do arquivo.

## As outras ferramentas
7. **`audio-extrair`:** `live` substitui `arquivo`. É um texto: um nome em `lives/`, ou um caminho cujo destino real é filho direto de `lives/`. Usa o `id` do `live.json`. Original ausente ou com outro tamanho: `original_sumiu`. O resto da T57 vale. Trecho sem `ate_s` usa a duração do `live.json`, não uma medida nova: outro FFmpeg mediria 1 ms a mais e mudaria a chave.
8. **`audio-transcrever`:** só aceita `lives/<pasta>/som/som*.ogg`. Cria `transcricao/` antes da marca de envio.
9. **Chave da transcrição (substitui o item 14 da T58):** SHA-1 do `id` da live, do nome do som (que traz o trecho), do idioma e de `VERSAO_DA_TRANSCRICAO`. Os bytes do som não entram: outro FFmpeg, no outro computador, gera outros bytes e pagaria de novo.
10. **Marca de envio copiada para outro computador:** o `como_corrigir` de `trabalho_perdido` e `envio_incerto` diz para ver antes se o outro computador já tem as palavras.
11. **`corte-montar`:** só aceita palavras de `lives/<pasta>/transcricao/`. Usa o original dessa pasta. Publica em `cortes/<nn>_<titulo>/`: `<nn>` é o maior mais 1, com 2 dígitos ou mais, escolhido sob `comTrava`. `corte.json` é gravado antes da troca do vídeo; na falha, a pasta do corte sai inteira.
12. **`corte.json`:** `titulo`, `de_s`, `ate_s`, `palavras` (relativo à pasta da live), `marca`, `mascara` (nome do arquivo na marca), `duracao_s`, `lufs` e `pico_dbtp`.
13. **Máscara:** `mascara` é o nome de um PNG dentro de `marcas/<marca>/`. Sem ela, vale `mascara.png`. Sem marca ou sem o arquivo: aviso `sem_mascara`. `marcas/padrao.png` deixa de existir. Para outro computador, copie a pasta da live e `marcas/<marca>/`.

## Geral
14. **Nenhum JSON guarda caminho absoluto.** Caminho gravado é relativo à pasta da live, com `/`. A saída do comando pode mostrar o caminho completo.
15. **Limpeza:** o escopo `lives` substitui `gravacoes` e só apaga `som/som*.ogg` de nome exato e os parciais `.PID.tmp` deles. Nunca apaga original, transcrição (custou crédito), corte nem arquivo do usuário. Não segue atalho nem junção. Escopo desconhecido é erro, não lista vazia.
16. **Contratos que mudam:** T57 itens 2, 5 (motivo), 7 e 11; T58 itens 1, 13 e 14; T59 itens 14, 16 e 19 (a linha do `AGENTS.md` sai). `.gitignore`: `/lives/` no lugar de `/gravacoes/`.
17. **Mapa do fluxo** em `docs/arquitetura.md`, com uma linha no `AGENTS.md`: `input/` é só a entrada; `projetos/` são os vídeos com roteiro em andamento; `lives/` são as lives, com os cortes; `output/` são os vídeos com roteiro prontos; `marcas/` são as identidades.

## Prova
- Fluxo inteiro por uma pasta: guardar, extrair, palavras postas à mão, montar. Depois, **mover e renomear a pasta** para outra raiz (`HS_RAIZ_DADOS`) e montar de novo, sem extrair nem transcrever.
- Nenhum `.json` da pasta contém o caminho da raiz, nem na forma com `\\`.
- Som apagado e refeito com outros bytes: as palavras guardadas valem, sem envio.
- Dois `live-guardar` juntos do mesmo arquivo: uma pasta só. Falha na mudança: o arquivo continua em `input/lives/`.
- Mesmo original duas vezes; nome ocupado; `marca` com `..`; limpeza com vídeo, transcrição e corte presentes.
- Os testes da T57 à T59 passam com os caminhos novos.
