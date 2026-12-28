# T31: ritmo do texto grande

**Objetivo:** o texto que importa aparece cedo e fica na tela tempo bastante para ler.
**Porquê (usuário, 2026-12-28, vídeo da Hydrogen):** 'ficou só amigos por 5 segundos depois o resto foi rushado, ele teve muito desses problemas de ficar atrasado em uma cena intermediária e rushar o que realmente era valioso'.

## Causa medida
Em `ensaio_frase` sem imagem, `temposDaFrase` prende a 1ª palavra em 0,25 s, e as outras esperam a fala. Maior espera entre duas palavras:

| Cena | Duração | Espera | O que ficou parado |
|---|---|---|---|
| `armadilha` | 13,3 s | 6,3 s | "Planos" |
| `youtube_amigos` | 10,8 s | 6,4 s | "Amigos" |
| `netflix_bloqueio` | 7,9 s | 4,0 s | "Proibiu" |
| `youtube_casa` | 10,2 s | 3,9 s | "Família" |

No vídeo de referência, a maior espera foi 0,8 s, porque o texto copiava a fala. A síntese, que o canal prefere, quebra o ritmo.
`quando_texto` em `ensaio_frase` é aceito no roteiro e não faz nada.

## Comportamentos
1. Se a espera entre duas palavras seguidas passa de 1 s, a frase não segue a fala: as palavras entram em ritmo igual, uma a cada 0,25 s.
2. Se nenhuma espera passa de 1 s, tudo fica como hoje.
3. `quando_texto` funciona em `ensaio_frase`: a frase começa nessa palavra. Sem imagem, o começo é no máximo a 1,5 s da cena, para a tela não ficar vazia.
4. `destaque`, `risco` e `resposta` continuam presos à fala e nunca entram antes de a frase estar completa.
5. O som das palavras segue os mesmos quadros do desenho.
6. `validar`, `plano` e `qualidade` avisam, com a cena, o tempo e a correção:
   - trecho de mais de 4 s sem nada novo na tela, em qualquer cena sem imagem ou com caixa vazia;
   - texto grande que fica completo por menos de 1,5 s antes do corte, ou menos de 0,3 s por palavra;
   - parâmetro `quando_*` que a cena aceita e ignora.

## Texto que chega tarde
No vídeo da Neon, o texto de apoio de `steam_contrario` entrou aos 13,8 s de uma cena de 14,5 s, e o de `youtube_familia` aos 9,6 s de 10,8 s.

7. Todo texto fica completo na tela por pelo menos 1,5 s, ou 0,3 s por palavra, o que for maior. Se a fala manda entrar mais tarde, o sistema adianta a entrada.
8. Exceção: a `citacao` dita palavra por palavra no fim da cena segue a fala, como hoje.

## Começo de cena vazio
**Usuário, 2026-12-28, sobre o nosso vídeo:** 'vc foi para a proxima cena, mas a frase que iria aparecer foi 1 segundo depois, então ficou com a tela vazia por 1-3s'; 'pode segurar a cena anterior ou só fazer uma transição mais caprichada e lenta para disfarçar, não precisa refazer, só garantir'.

Medida no vídeo de referência, em cenas com a obra num lado e o texto no outro: o lado do texto esperou 5,3 s em `casa` (94 s), 4,8 s em `valor` (78 s) e 2,2 s em `dividir` (39 s).

9. Conta como vazio: tela sem obra e sem texto, ou metade reservada ao texto ainda sem texto. Obra em tela cheia não conta.
10. Se o vazio do começo passa de 0,5 s, o sistema resolve sozinho, nesta ordem:
    a. vazio de até 1,5 s: a cena anterior fica na tela até o primeiro elemento da nova. O corte de imagem atrasa, e o áudio não muda;
    b. vazio maior, com obra: a obra entra no centro, com movimento lento, e desliza para o lado quando o texto chega;
    c. vazio maior, sem obra: o texto entra no começo da cena.
11. O chapéu sozinho não conta como texto: ele entra junto com o título.
12. Quem escreve `quando_*` continua mandando no texto, até os limites dos itens 3, 7 e 10c.
13. `plano` mostra a coluna `vazio no começo`, em segundos. `qualidade` avisa se sobrar mais de 0,5 s.
14. Projetos prontos não são refeitos. Se alguém renderiza um deles de novo, os sons são recalculados junto com a imagem, sem alinhar a fala outra vez. Perfil que não usa estes tempos não muda: a chave do áudio dele continua igual.
15. Uma `citacao` fica completa por pelo menos 1,2 s: a cena dela é segurada na tela, sem cobrir o texto da cena seguinte por mais de 1 s.

## Precisões depois da 1ª revisão
16. Na cena segurada, som e selo começam junto com a imagem da cena nova. Nada toca nem aparece antes. Um selo cujo `ate` cai antes disso não aparece e não toca, e `plano` avisa.
17. O apoio nunca entra antes do título. Se o roteiro atrasa o título com `quando_*`, o apoio espera por ele. Só quando a leitura dos dois não cabe no resto da cena o título é adiantado para junto do apoio, e `validar` e `plano` avisam.
18. Os itens 7 e 8 valem também para os itens do mapa e para o `destaque` solto.
19. `quando_texto` em `citacao` que segue a fala é ignorado com aviso, e o aviso diz por quê.
20. Se a frase entra em ritmo igual e tem duas orações separadas por `.`, `?` ou `!`, a segunda entra 2 a 3 s depois da primeira, se couber no item 7. Assim a tela não para cedo demais. Se a frase tem `risco`, não há essa pausa: o risco acompanha a fala.

## Onde
`perfis/ensaio_escuro/cenas/tempos_das_cenas.ts` e `engine/roteiro/tempo_dos_elementos.ts` (tempos), as cenas `ensaio_imagem_texto` e `ensaio_frase`, e os avisos em `engine/roteiro/`. Som, folha rápida e `plano` leem os mesmos tempos.

## Nunca
- Nunca `if (perfil === ...)` na `engine/`.
- Nunca mudar o áudio nem a duração do vídeo.

## Prova
`out/ferramentas/ritmo_frase.ts` e `tela_vazia.ts`, sobre os `timeline.json` da Hydrogen e da Neon: nenhuma palavra presa por mais de 1 s, fora a pausa de propósito do item 20, nenhum texto com menos de 1,5 s, nenhum vazio no começo acima de 0,5 s.
