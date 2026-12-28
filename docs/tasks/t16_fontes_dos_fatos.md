# T16: conferência de fatos (ideia 6)

**Objetivo:** nenhum nome, data, número ou citação vai ao vídeo sem uma fonte anotada ou uma dúvida declarada.
**Porquê:** nos quatro temas de teste houve fatos errados, corrigidos à mão.

## Onde cada peça vai
- `engine/roteiro/fatos.ts`: funções puras que listam os trechos e leem o arquivo de fontes.
- `projetos/<perfil>/<id>/fontes.md`: escrito pelo agente. `cabine/cli_fatos.ts`: o comando.

## Comportamentos
1. `cli -- fatos <roteiro.txt|id_projeto>` lista os trechos a conferir na fala e nos textos da tela: ano e data, número com unidade ou `%`, palavra com maiúscula no meio da frase, texto entre aspas e cena com `citacao=true`.
2. Formato de cada linha de `fontes.md`: `- [ok] trecho | fonte` ou `- [duvida] trecho | motivo`. A fonte é um endereço `https://` ou o nome de um livro com o autor.
3. Um trecho está coberto quando o texto de uma linha o contém, sem contar maiúscula, acento e pontuação.
4. A saída separa: com fonte, em dúvida e sem fonte. O código de saída é 0 nos três casos.
5. `[ok]` sem fonte conta como sem fonte. Linha fora do formato gera aviso com o número dela.
6. `produzir` avisa quantos trechos estão sem fonte ou em dúvida. Não recusa.
7. Fala do próprio autor sobre a vida dele não precisa de fonte: `- [autor] trecho`.
8. `fontes.md` fica guardado depois do `aprovar`.

## Nunca
- Nunca dizer que um fato é verdadeiro: o comando só diz que há uma fonte anotada.
- Nunca acessar a internet neste comando. A pesquisa é do agente.

## Cuidados
A lista erra para mais: nome comum com maiúscula pode aparecer. Isso é aceito.
