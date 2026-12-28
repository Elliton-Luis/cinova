# T33: filme antigo como opção do perfil

**Objetivo:** todo vídeo do `ensaio_escuro` sai com o ar de filme antigo, sem ferramenta solta.
**Porquê (usuário, 2026-12-28, vídeo da Neon):** 'faltou o efeito de filme que eu pedi para vc adicionar'. O efeito só existia em `out/ferramentas/filme.py`, e nenhuma outra IA tinha como usar.
**Gosto do usuário:** 'reduza um pouco os efeitos do cinema, os de falhas, os pontos brancos e pretos que surgem, o resto tá ok, mas esses podem distrair um pouco se forem o tempo todo'.
**Depende de:** T31 (mexe nas mesmas trocas de cena).

## Decisão
O efeito é uma camada do Remotion em `engine/video/`, e não um passo a mais no fim. Assim ele aparece na prévia e não pede pacote novo. A legenda e o nome do canal ficam firmes por cima. O grão continua desligado, porque o usuário pediu.

## Comportamentos
1. `perfil.json` aceita `filme_antigo`: número de 0 a 1. `ensaio_escuro` usa 1. Perfil sem o campo fica em 0 e não muda nada.
2. O cabeçalho do roteiro aceita `filme_antigo: 0` a `1` e vale mais que o perfil.
3. Medidas em força 1, iguais às de `filme.py`:
   - quadro que respira: cerca de 1 pixel;
   - luz que oscila: até 3%;
   - pontos brancos: 1 ou 2 a cada 10 s, por no máximo 2 quadros; pontos pretos: a cada 17 s;
   - risco vertical fino a cada 11 s, por até 20 quadros;
   - fio preso na borda a cada 19 s, por até 15 quadros;
   - começo (26 quadros) e fim (20 quadros) do vídeo com mais defeitos e luz quente.
4. `filme=troca` numa cena faz o filme escorregar por 5 quadros no começo dela, com marca de rolo 1 segundo antes e luz que vaza na borda por 9 quadros. `plano` avisa quando um vídeo de mais de 1 minuto não tem nenhuma, ou tem mais de 4.
5. A força multiplica o tamanho dos movimentos e a frequência dos defeitos.
6. Tudo sai do quadro do vídeo inteiro e de sementes fixas. A troca de uma cena não muda os defeitos das outras, e um segmento emenda no outro sem salto.
7. A folha rápida e as thumbs saem sem o efeito.
8. O efeito não muda o áudio, a duração nem o teto de 8 Mbps.

## Precisões depois da 1ª revisão
- Um ponto branco por janela de 10 s. No máximo 12 pontos em qualquer janela de 60 s, fora do começo e do fim.
- A marca de rolo não cobre o crédito da obra nem o nome do canal.
- Cena com `filme=troca` entra por corte seco. Se o roteiro escolhe outra transição, ela vale, e o `plano` avisa que o escorregão quase não aparece.
- O borrão da troca não muda as cores da imagem.
- `filme=` desconhecido e `filme=troca` na primeira cena geram aviso no `validar`. Valor inválido de `filme_antigo` no `perfil.json` dá erro.

## Nunca
- Nunca defeito por cima da legenda.
- Nunca `Math.random()`, `Date.now()`, pacote novo ou `if (perfil === ...)` na `engine/`.

## Prova
- O mesmo trecho de 10 s com `filme.py` e com a camada nova, lado a lado, em quadros numa folha só.
- Tempo de render de uma cena com e sem o efeito: aumento de até 20%.
- Contagem de pontos em 60 s: até 12.
