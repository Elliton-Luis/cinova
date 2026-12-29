# T35: som do projetor e chiado de filme

## Por quê
O usuário pediu, em 2026-12-28: "seria bom add um chiado de filme, um som do projetor rodando, não para o video inteiro mas para alguns momentos".

## O que muda
1. O acervo ganha três sons, com origem e licença em `assets/sons/origens.json`:
   - `projetor_ligando`: o projetor liga e pega velocidade.
   - `projetor_rodando`: ruído constante, que pode repetir.
   - `chiado_de_filme`: estalos e chiado leves.
2. Com `filme_antigo` maior que 0, os sons entram sozinhos em três momentos:
   - **Começo:** `projetor_ligando` e `chiado_de_filme`. Somem aos poucos e acabam até 3 s.
   - **Cada `filme=troca`:** `projetor_rodando` por 1,5 s, junto com o escorregão da imagem.
   - **Fim:** `projetor_rodando` e `chiado_de_filme` nos últimos 3 s, somem com o vídeo.
3. Fora desses momentos, não há som de projetor nem chiado.
4. Todo som do filme entra e sai aos poucos: 0,15 s para entrar e no mínimo 0,6 s para sair.
5. O som do filme fica sob a voz: a margem entre a fala e o fundo continua dentro da regra de `qualidade`. O volume fica no bloco `mixagem` do perfil.
6. A força multiplica o volume. Com força 0, não há som do filme.
7. O cabeçalho aceita `som_do_filme: nao`. O efeito de imagem continua.
8. O som do filme não conta nos 5 a 8 efeitos por minuto. Ele não tira nem empurra outro efeito.
9. O roteiro também pode pedir um deles à mão, como qualquer som: `~ projetor_rodando d3`. O parser aceita também `duracao=3`, que hoje perde a duração sem aviso.
10. `plano` mostra em que segundos o som do filme toca. `REGRAS.md` e `docs/guia_agente.md` explicam o uso em até 6 linhas.

## Nunca
- Perfil sem `filme_antigo` nunca muda: o áudio dele fica igual.
- O som do filme nunca toca antes da imagem a que ele pertence.
- A engine nunca tem `if` de perfil.
- Nunca um som sem origem e licença.

## Onde
`engine/roteiro/filme_antigo.ts` (momentos), `engine/audio/` (lista e mixagem), `engine/roteiro/parser.ts`, `perfis/ensaio_escuro/perfil.json`, `cabine/cli_plano.ts`.

## Prova
- Um trecho de 20 s com começo, uma troca e fim, com a fala. Mostre o volume a cada 0,5 s, com e sem o som do filme.
- A `qualidade` do trecho: volume, pico e margem entre a fala e o fundo.

## Precisões (2026-12-28)
- Os momentos ficam em `timeline.sons_do_filme`: lista de `{ arquivo, inicio, duracao, entrada, saida, volume }`, em quadros. Sem som do filme, o campo não existe.
- Vale a força final: um roteiro com `filme_antigo: 1` ganha o som mesmo num perfil que não tem o campo.
- Os três sons são gravações CC0 prontas, versionadas em `assets/sons/`. O `sfx.py` não os cria.
- O som pedido com `~` é um som comum: conta no limite por minuto e não segue o item 4.
- Vídeo com menos de 6 s: o começo e o fim ficam com metade do tempo cada um.
- Janelas do mesmo som que se cruzam, se encostam ou têm menos de 0,6 s entre elas viram uma só.
- `projetor_rodando` e `chiado_de_filme` repetem sem silêncio na emenda. Um som mais curto que a janela repete até o fim dela.
- O volume parte de 16 dB abaixo da voz: `mixagem.som_do_filme_abaixo_da_voz_db`.
- As regras do som ficam em arquivos próprios, fora de `filme_antigo.ts`: mudar o som não refaz a imagem.
- O áudio guardado muda de chave quando a regra do som do filme muda.
- `limpar` com o escopo `assets_baixados` preserva as gravações listadas em `assets/sons/origens.json`: elas fazem parte do projeto. Som fora dessa lista continua a ser apagado.
- Toda gravação de `origens.json` é procurada na pasta de dados e depois em `assets/sons/` do repositório. Se faltar nos dois, o erro cita o arquivo e o comando `git checkout`.
