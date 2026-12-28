# T25: transições e sons

O código espera a ordem do usuário.

## Pedido (2026-12-28)
- "vamos pensar em transições mais criativas, teve uma do video da filosofia que foi incrivel o zoom na foto, ai nesse tem a foto sendo puxada, isso é bom, mantenha assim e pense em outras".
- "poderia ter um pouco mais de efeitos sonoros, não exagerar, mas a maior parte do video não tem nada".
- "crie um selo de carta mesmo que será para quando eu for colocar as logos em especifico, sem o nome".
- "o video tem que ter essa cara meio analogica, como se fosse feito em 1960 por alguém que nasceu no seculo XVIII".

## Transições
As duas aprovadas ficam: o zoom que entra na pintura e a foto puxada (`entrada=direita`).

| Nova | O que se vê | Som | Quando usar |
|---|---|---|---|
| `projetor` | o slide desce, a tela pisca em branco quente e o próximo slide cai no lugar | `click_projetor` | troca de exemplo |
| `quadro` | o quadro gira na parede, e atrás dele está a próxima obra | `papel_pousando` | contraste, o outro lado da ideia |
| `tinta` | uma gota de tinta se espalha e revela a próxima cena | `whoosh_grave` baixo | ideia que contamina, virada ruim |
| `vela` | a luz se apaga e acende em outro ponto, já na próxima obra | nenhum | silêncio, morte, reflexão |
| `pagina` | a cena vira como folha de livro antigo | `papel_deslizando` | novo capítulo |

1. Use de 3 a 5 transições especiais em um vídeo de 3 minutos. O resto é corte seco.
2. Não repita a mesma transição em duas trocas seguidas.
3. Cada uma dura de 0,4 a 0,8 s e não corta a palavra nem a legenda.
4. A transição é parte da imagem: anima com `useCurrentFrame()`, sem sorteio fora do `random(seed)`.
5. A engine recebe as transições sem conhecer o perfil. Hoje cada cena é um arquivo separado e não vê a anterior: o desenho técnico precisa resolver isso sem perder o cache por cena.

## Selos por cima da cena
Foram para a `t26_selos_e_logos.md`.

## Sons
- Mire em 5 a 8 por minuto. Dez por minuto é exceção: "é a exceção, não a regra" (2026-12-28). O teto de 11 continua.
- O sistema preenche o vazio só com um elemento que aparece na tela: quadro que chega, título que se escreve, cartão que desliza. Sem elemento, fica o silêncio.
- A pausa que o usuário fez de propósito não recebe efeito.
- O som de papel hoje se repete demais: 6 de 13 no vídeo da ganância. Varie entre os sons equivalentes.
- Referência a confirmar pelo usuário: `output/06_ganancia/video.mp4`, com 29 efeitos em 2 min 50 s.

## Pronto quando
1. Uma amostra de 30 s mostra as cinco transições, e o usuário escolhe as que ficam. Isso vem antes do código da engine.
2. O roteiro pede transição, e o `validar` explica o erro de nome.
3. Os testes cobrem o cache por cena.
