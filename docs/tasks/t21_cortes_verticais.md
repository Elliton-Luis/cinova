# T21: cortes verticais (ideia 14)

**Objetivo:** tirar de um vídeo longo um trecho vertical de até 60 s.
**Depende de:** T19 (tempo real das palavras) e um teste do `ensaio_escuro` em 9:16 visto pelo usuário.

## Reaproveitar
`criarProjeto`, `montarTimelineDoProjeto`, o cache de imagens e as cenas atuais em 9:16.

## Comportamentos
1. `cli -- corte-vertical <id> --de=<cena> --ate=<cena>` cria o projeto `<id>_vertical_<n>`, em 9:16, com as cenas do intervalo, a mesma voz recortada e as mesmas imagens.
2. O projeto novo é independente: mudar um não muda o outro.
3. Trecho com mais de 60 s: erro com a duração. `--maximo=<s>` aceita até 180.
4. `--de` depois de `--ate`, ou cena inexistente: erro, sem criar projeto.
5. O corte do áudio cai no silêncio entre as falas. Se não houver silêncio, cai no ponto mais baixo.
6. A frase cortada no meio gera aviso.
7. A música começa do início da faixa, com a mesma mixagem.
8. O `foco` de cada obra vale no recorte vertical. Obra sem `foco` em `modo=cheia` gera aviso.
9. `cli -- corte-vertical <id> --sugerir` lista até 3 intervalos de 20 a 60 s que começam numa pergunta ou numa cena com `citacao=true`.

## Nunca
- Nunca mudar o projeto de origem.
