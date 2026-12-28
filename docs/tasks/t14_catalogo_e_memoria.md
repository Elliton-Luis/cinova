# T14: catálogo em texto e memória de uso (ideias 5 e 8)

**Objetivo:** o agente escolhe imagem e música lendo uma linha de texto, e sabe o que já apareceu nos últimos vídeos.
**Porquê:** abrir cada imagem gasta muitos tokens, e o usuário teme repetição: "esse risco de todo video ficar igual mata".

## Reaproveitar
`carregarIndiceAcervo`, `salvarIndiceAcervo` e `buscarNoAcervoLocal` (`engine/midia/acervo.ts`), `listarImagensDaCena` (`engine/midia/imagens_das_cenas.ts`), `separarProjetos` (`engine/ciclo/orquestrador.ts`), `medirAudioEbur128` (`engine/render/medicoes_de_midia.ts`).

## Onde cada peça vai
- `engine/midia/ficha_do_acervo.ts`: tipo e leitura da ficha.
- `engine/midia/uso_do_acervo.ts`: função pura que recebe roteiros e devolve usos.
- `cabine/cli_acervo.ts`: o comando. `cabine/cli.ts` só o chama.

## Comportamentos
1. Cada item do `assets/indice.json` aceita `ficha`, opcional. Imagem: `titulo`, `autor`, `ano`, `ideias` (1 a 4), `clima` (1 a 3), `foco` (`"x,y"`, de 0 a 1), `largura`, `altura`. Música: `titulo`, `autor`, `clima`, `lufs`, `duracao_s`.
2. Item sem ficha continua válido em todos os comandos atuais.
3. `cli -- acervo [imagens|musicas] [--busca="..."]` mostra uma linha por item: caminho, autor e título, ideias, clima, foco, tamanho, usos e `id`. O `anotar` aceita o `id` ou o caminho. Na música, mostra também o volume medido em LUFS (a T24 calcula o `volume` sozinha).
4. A busca ignora maiúscula e acento e procura em título, autor, ideias, clima e tags. O termo casa com o começo de uma palavra ("ganan" acha "ganância"). Termo de até 3 letras casa só com a palavra inteira ("fé" não acha "ferro"). Sem resultado: `Nada no acervo para "...". Use busca_imagem no roteiro.`
5. `cli -- acervo medir` preenche só as medidas que faltam (tamanho, LUFS, duração). Não toca no que uma pessoa escreveu.
6. `cli -- acervo anotar <id> campo="valor"` grava um campo da ficha. Id inexistente ou campo desconhecido: erro com a lista de campos, sem gravar.
7. **Uso:** conta os roteiros dos 5 projetos mais recentes, sem o projeto atual. Projeto sem `roteiro.txt` não conta. A mesma imagem em várias cenas de um projeto conta uma vez. A imagem que `busca_imagem` trouxe do acervo também conta, pelo que está no `manifesto.json`.
8. O `validar` e o `criar` avisam, sem recusar: `A imagem "..." já apareceu em "...".`, o mesmo para a música, e quando a primeira cena tem o mesmo tipo e a mesma `entrada` dos 2 últimos projetos do perfil.
9. As 145 imagens e as 8 músicas de hoje recebem ficha completa. Autor e título vêm da página de origem.

## Nunca
- Nunca um nome ou caminho de arquivo do usuário aparece no índice.
- Nunca gravar o histórico de uso no Git: ele é calculado na hora.
- Nunca gravar por cima de um índice que existe e não se lê: é erro, com o caminho dele. A Cabine continua a mostrar os projetos e exibe o aviso. O render avisa no terminal e segue com as outras fontes.
- Nunca recusar um título comum com barra, como `Adam / Eve`.
- Nunca inventar autor, título ou ano. Sem fonte, o campo fica vazio.

## Corridas em par
Duas gravações do índice ao mesmo tempo: uma espera a outra por uma trava, relê o arquivo e grava. Nenhum campo se perde. Vale para `anotar`, `medir` e a entrada de um asset novo. Trava que sobrou de um processo morto não bloqueia para sempre. O arquivo troca por renomeação, e nenhum `.tmp` sobra.
