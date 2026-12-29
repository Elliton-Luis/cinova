# T38: som do filme raro

## Por quê
O usuário ouviu a amostra da T35, em 2026-12-29: "o audio ficou bom, mas ele ficou repetido vezes demais, esse som deve ser raro, bem as vezes mesmo, só no inicio e na conclusão ou mudança real de tópico".

## O que muda
1. O começo e o fim continuam com o som, como na T35.
2. Uma `filme=troca` só tem som se ficar a 60 s ou mais do começo do vídeo, do fim do vídeo e da última troca com som.
3. No máximo 2 trocas têm som por vídeo.
4. As trocas são lidas na ordem do vídeo. A primeira que cumpre o item 2 ganha o som.
5. A troca sem som continua com o escorregão na imagem.
6. A distância conta entre os quadros em que cada troca aparece na tela.
7. `REGRAS.md` e `docs/guia_agente.md` dizem: marque `filme=troca` só na mudança real de tópico, e o sistema escolhe quais têm som.

Um vídeo com menos de 2 minutos tem som só no começo e no fim. Um vídeo com menos de 3 minutos tem no máximo uma troca com som.

## Nunca
- Volume, duração, entradas e saídas da T35 nunca mudam.
- A imagem nunca muda.
- O pedido com `~ projetor_rodando` nunca é barrado por esta regra.

## Onde
`engine/roteiro/som_do_filme.ts`, `perfis/ensaio_escuro/REGRAS.md`, `docs/guia_agente.md`. Os testes da T35 que supõem som em toda troca mudam junto.

## Prova
O roteiro da ganância, de 170 s e 4 trocas: em que segundos o som toca antes e depois.
