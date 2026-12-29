# T36: testes do GitHub no Windows e no Linux

## Por quê
O commit `254380a` falhou no GitHub. No Linux, 4 medidas de selo deram menos que o mínimo. No Windows, nenhum teste falhou, mas a rodada passou de 20 minutos e o GitHub a cancelou.

## O que muda
1. A rodada se divide em 4 partes por sistema, com `--test-shard`. Cada parte leva no máximo 25 minutos.
2. Os testes de Python e o `typecheck` rodam uma vez por sistema.
3. Em um computador pessoal, `npm test` continua a rodar tudo.
4. As 4 medidas valem nos dois sistemas: `ensaio_imagem` em 16:9 (crédito) e `ensaio_comparacao` com print (16:9 e 9:16) e com dois selos (9:16).

## Nunca
- O mínimo do contrato da T26 não baixa: 75 % com print e 85 % com logo.
- Nenhum teste é pulado em um sistema só.
- Se o texto sai mesmo pequeno demais no Linux, o defeito é do vídeo, e a correção é no código.

## Prova
- A causa medida, com o tamanho real da letra e não só a "tinta".
- A rodada verde no GitHub, nos dois sistemas.
