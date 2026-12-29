# T37: comando nunca acaba com sucesso falso

## Por quê
Na rodada `52421596748` do GitHub, no Windows, `thumbs` saiu com código 0, sem mensagem e sem imagem, em 2 testes. O Node encerra em silêncio quando a fila de tarefas esvazia antes de `main()` acabar. Uma IA leria isso como sucesso.

## O que muda
1. Se o processo da linha de comando acabar antes de o comando terminar, ele sai com código 1 e a mensagem: "O comando <nome> parou antes de terminar. Execute de novo.". Vale para todos os comandos de `cabine/cli.ts`.
2. Se o navegador do Remotion cair ou perder a conexão num quadro parado, a promessa falha com um erro claro. Nunca fica pendente.
3. Nesse caso, os quadros parados tentam mais uma vez, com um navegador novo. Se a segunda falhar, o comando mostra o erro.
4. Vale para `thumbs` e para a folha rápida, que usam `engine/render/quadros_parados.ts`.
5. O render de segmentos (prévia e final) também falha com erro claro se o navegador cair. Ele não ganha nova tentativa nesta task.

## Nunca
- Erro do roteiro, de imagem ausente ou de composição nunca tenta de novo: a resposta seria a mesma.
- Um comando que termina bem nunca muda de código de saída nem de texto.
- O navegador da primeira tentativa nunca fica aberto.

## Onde
`cabine/cli.ts`, `engine/render/quadros_parados.ts`, `engine/render/renderizar_segmentos.ts`.

## Prova
- Encerrar o navegador no meio do render, antes e depois da correção: código de saída e mensagem.
- `thumbs_estilos` e `thumbs_texto` verdes, e as 8 partes verdes no GitHub.

## Precisões (2026-12-28)
- `<nome>` é o primeiro argumento da linha de comando.
- O erro de queda diz, em português, que o navegador caiu. O texto do Remotion pode vir depois, nunca sozinho.
- A queda vale com a promessa pendente e com a promessa rejeitada.
