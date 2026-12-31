# T50: segunda leva de efeitos do `ensaio_vivo`

## Porquê (usuário, 2026-12-30)
"Acho que vamos precisar de outros, serão muitos vídeos, rapidamente esses efeitos ficam batidos." Sobre a amostra dos oito: "ficaram incríveis".

## Referência aprovada
`out/bastidores/efeitos_novos/oito_efeitos_segunda_leva.mp4` e `leva2.py` (Python, só referência de aparência).

## Comportamentos
Valem todas as regras da T49. Cada efeito é um arquivo e uma linha no registro.
1. `ouro`: a obra racha, e ouro líquido enche as rachaduras. Só pede a `imagem`. Diz: quebrou, mas ganhou valor.
2. `tinta`: tinta escura cobre a obra, e o `fundo_limpo` nasce dentro dela. A tela fica mais de 90% escura por no máximo 0,4 s. Diz: a dúvida toma conta.
3. `agua`: uma gota cai, os anéis se abrem, e o `fundo_limpo` aparece dentro deles. Diz: o que se via não era tudo.
4. `derreter`: a pintura escorre e revela o `fundo_limpo`, que é obrigatório. As pontas que sobram são redondas, como tinta, e somem antes do fim. Diz: uma certeza se desmancha.
5. `tear`: os fios do `fundo_limpo` atravessam a obra, linha por linha, até formar a imagem nova. A trama parece tecido, com fio e sombra, e não um xadrez. Diz: duas ideias se unem.
6. `constelacao`: a obra escurece como céu, e linhas ligam as estrelas sobre as figuras, que continuam reconhecíveis. Só pede a `imagem`. Diz: ligar os pontos.
7. `restauro`: a obra aparece com verniz velho e craquelado, e um pano limpa até a cor original. Só pede a `imagem`. Diz: a verdade estava debaixo da sujeira.
8. `gravura`: a obra vira linhas de gravura antiga, que seguem o volume. Só pede a `imagem`. Diz: a ideia reduzida à essência.

## Correções da primeira leva
9. `cli -- recortar` grava um `_fundo.jpg` com textura de verdade no lugar da figura, e não um borrão. A textura vem da própria obra, da mesma altura, ao lado da figura (campo com campo, céu com céu), com a emenda suave. Vale para 1 ou mais figuras e para obra de qualquer tamanho, em até 60 s. O motivo: quem usa o sistema não conserta o fundo à mão, e `poeira`, `chao_cai` e `multidao` mostram esse fundo.
10. `multidao`: as cópias não mostram pés soltos nem pontas do recorte. Uma névoa na cor do fundo cobre a base de cada fileira, e a fileira da frente sai pela borda de baixo da tela.
11. `lanterna` em 9:16: a luz fica sempre dentro da tela.

## Prova
A mesma da T49, com as folhas em `out/bastidores/t50/`.
