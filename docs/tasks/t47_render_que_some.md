# T47: render que some no meio

## Por quê
Nos envios `69487df`, `c7aadf9` e `6c9ff44`, o GitHub falhou em testes diferentes, no Windows e no Ubuntu. O código do produto não mudou nesses envios.
Os sinais são dois, e o motivo provável é o mesmo: a fila de tarefas do Node esvazia com um render pendente.
- `thumbs` sai com código 1 e a mensagem "parou antes de terminar", depois de 25 a 27 s.
- `ensaio_tela_significado` acaba com "Promise resolution is still pending but the event loop has already resolved".

A T37 trata a queda que fecha a conexão do navegador. Este caso passa por fora dela: nenhum erro de queda aparece.

## O que muda
1. A causa fica escrita na explicação, com a prova. Se a prova não for possível neste PC, a explicação diz o que é hipótese.
2. Nenhuma espera de `quadros_parados.ts` fica pendente sem limite: empacotar, abrir o navegador, escolher a composição, renderizar e fechar. A que parar falha com um erro claro, que diz em qual passo parou.
3. Enquanto o comando espera um passo, o processo continua vivo.
4. Um passo do navegador que para conta como queda: tenta mais uma vez com um navegador novo.
5. Os apoios de teste que abrem o navegador direto (`auditoria_de_teste.ts` e semelhantes) usam a mesma proteção, sem copiar código.

## Nunca
- Aumentar o prazo de um teste, pular um teste ou repetir a suíte para esconder a falha.
- Mudar a saída ou o código de um comando que termina bem.
- Mudar um pixel de um quadro.

## Prova
- Um dublê que deixa cada passo pendente: o comando falha com o nome do passo ou se recupera na segunda tentativa.
- Os testes da T37 e das thumbs passam.
- As 8 partes verdes no GitHub, depois do envio.
