# T32: roteiro igual à fala

**Objetivo:** o sistema percebe quando o roteiro diz algo diferente da voz da pessoa.
**Porquê:** no teste de 2026-12-28, a Hydrogen escreveu "mas é o suficiente". A voz diz "mas não é o suficiente". A legenda inverteu o sentido, e a qualidade deu 9 de 9.

## Entrada
Um texto de referência da fala: `--transcricao=<arquivo>` no `criar` e no `validar`. Sem a opção, o sistema usa `material/transcricao.txt`, se existir. O `criar` guarda uma cópia em `originais/transcricao.txt`, que `conferir`, `plano` e `qualidade` leem.

## Comportamentos
1. A comparação ignora maiúsculas, pontuação e acentos, e segue a ordem das palavras.
2. Negação que falta, sobra ou muda é **erro**: não, nunca, nem, nenhum, nenhuma, ninguém, nada, sem, jamais. `validar` termina com código 1, e `qualidade` marca o vídeo como não aprovável.
3. Número, em dígito ou por extenso, que falta, sobra ou muda também é erro. "45" e "quarenta e cinco" são iguais.
4. Três ou mais palavras seguidas que faltam ou sobram são **aviso**.
5. Não há aviso para gagueira e forma falada: palavra repetida em sequência ("um, um"), trecho cortado com hífen ("vi--"), "cê/você", "tá/está", "pra/para", "né". Em "e vi-- queriam", o "e" e o "vi" somem juntos.
6. Cada linha mostra a cena, o trecho da transcrição, o trecho do roteiro e a correção.
7. Sem transcrição, nada muda, e `qualidade` escreve `Fala × roteiro: não conferido (sem transcrição)`.
8. As listas de palavras ficam por idioma, em dados. Idioma sem lista usa só os comportamentos 4 e 7.

## Precisões depois da 1ª revisão
9. Palavra repetida só é gagueira dentro da mesma frase: `.`, `?` ou `!` separa. "Não. Não quero." tem duas negações.
10. Uma negação ou um número inteiro nunca é apagado como trecho cortado. Só hífen marca corte; travessão é pontuação.
11. Todos os grupos de dígitos contam: "24/7", "10-15" e "14h30" têm dois números. "10-15" e "10 a 15" são iguais. "e meio" vale 0,5: "dois e meio" é "2,5", e "um milhão e meio" é "1,5 milhão".
12. Palavra que some no começo de uma cena é erro dessa cena, e a correção mostra só texto dela.
13. "um" e "uma" sozinhos são artigo. `criar` não recusa o roteiro com erro de fala.
14. Ordem da referência: `--transcricao`; `originais/transcricao.txt` do projeto; `material/transcricao.txt`, só para roteiro fora de `projetos/`. Arquivo de `--transcricao` que não existe é erro.
15. Vídeo sem fala não copia nem compara transcrição.

## Nunca
- Nunca corrigir o roteiro sozinho.
- Nunca pacote novo nem internet.

## Prova
Roteiros da Hydrogen e da Neon, em `out/bastidores/teste_ias/`, contra `material/transcricao.txt`: a Hydrogen dá exatamente um erro (o "não"), e a Neon não dá nenhum erro nem aviso.
