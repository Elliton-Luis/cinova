# T28: thumbs feitas pelo sistema e perfil próprio

**Objetivo:** o sistema gera 3 thumbs por vídeo, em estilos diferentes, e cria um perfil novo a partir de outro.
**Porquê (usuário, 2026-12-28):** "temos que adicionar as thumbs como algo a ser feito pelo sistema, outro perfil, outra tool, mas o sistema tem que fazer"; "achei as thumbs muito igual [...] é bom variar um pouco"; "eu gosto desse humor ironico, mas também dessas frases [...] que dão um choque"; "a pessoa cria o perfil dela, só add exemplos".
**Substitui:** o item 5 da T20.

## Reaproveitar
- A leitura de `chave="valor"` do parser e as proteções de caminho das imagens das cenas.
- `perfil.json` (cores e fontes), `assets/fontes/`, `assets/papelaria/` e o desenho do selo de carta da T26.
- Desenhos aprovados, só para olhar: `out/ferramentas/thumb.py`, `out/ferramentas/thumb_estilos.py`, `out/bastidores/thumbs/v4/fazer.py` e `out/bastidores/thumbs/v4/folha.jpg`. O código novo usa o Remotion, sem pacote novo.

## Onde cada peça vai
- `engine/thumbs/`: leitura do `thumbs.txt`, validação e geração. Sem estilo e sem `if (perfil === ...)`.
- `perfis/_base/thumbs/`: um componente por estilo, mais o catálogo dos estilos.
- `perfil.json`, bloco opcional `thumb`: `estilos` (lista permitida), `cor_forte`, `cor_do_carimbo`, `fonte_forte`, `fonte_papel`. Sem o bloco, valem as cores do `tema` e todos os estilos. O `ensaio_escuro` permite todos, menos `papel`, por decisão do usuário.
- `cabine/cli.ts`: comandos `thumbs`, `referencia thumbs` e `novo-perfil`.

## Formato do `thumbs.txt` (na pasta do projeto)
```
== 1 carimbo | imagem="originais/imagens/a.jpg" foco="0.36,0.40" zoom=1.6 texto="Plano família" carimbo="Cancelado"
== 2 desmorona | imagem="assets/imagens/b.jpg" texto="Lucro"
== 3 papel | imagem="assets/imagens/c.jpg" texto="Parabéns, / perderam."
```

## Estilos
| Estilo | Aparência | Textos |
|---|---|---|
| `risco` | três linhas, a do meio riscada de vermelho, a última na cor forte | `texto`, `risco`, `resposta` |
| `carimbo` | texto grande e um carimbo de borracha torto por cima | `texto`, `carimbo` |
| `desmorona` | a palavra quebra e cai a partir da metade | `texto`, `chapeu` opcional |
| `cruza` | uma palavra atravessa a obra, e a obra vira negativo dentro da letra | `texto` |
| `papel` | papel antigo, gravura e letra de tipografia em preto e vermelho | `texto` |
| `objeto` | um objeto, uma palavra enorme e uma frase pequena | `texto`, `frase` |

## Comportamentos
1. `cli -- thumbs <id_projeto>` lê o `thumbs.txt` e grava `thumb_1.jpg`, `thumb_2.jpg` e `thumb_3.jpg` em `output/<perfil>/<id>_thumbs/`. Gera também `folha.jpg`, com as 3 em tamanho normal e em 168×94.
2. `--arquivo=<thumbs.txt> --saida=<pasta> --perfil=<id>` gera thumbs sem projeto.
3. Cada thumb tem 1280×720, em JPEG de até 2 MB. O mesmo arquivo gera sempre a mesma imagem.
4. ` / ` dentro de `texto` quebra a linha e conta como 1 caractere no limite. No `cruza`, que tem uma linha só, ` / ` vale como espaço. O texto sai em maiúsculas nos estilos de letra forte. Ele diminui até caber e nunca sai da tela.
5. `foco`, `zoom` e `luz` funcionam como em `ensaio_imagem`. `lado=direita` troca a obra e o texto de lado. No `cruza`, que é centrado, `lado` gera um aviso. Valor inválido em `foco`, `zoom`, `luz`, `lado` ou `negativo` é erro, com os valores aceitos.
6. `logo=<nome>` põe o selo de carta em qualquer estilo.
7. `cruza`: a parte clara da obra deixa a letra escura, e a parte escura deixa a letra clara. `negativo=cor` usa o negativo colorido.
8. `objeto` em tema escuro recorta o fundo claro da foto, sem deixar sobra de papel. `recorte=nao` desliga o recorte.
   `desmorona`: a primeira metade da palavra fica inteira.
9. Erros, com o número da opção: estilo desconhecido ou fora da lista do perfil (com os disponíveis), imagem que não existe, texto que falta, `texto` com mais de 24 caracteres, `carimbo` com mais de 12, número de opção repetido ou fora de 1 a 3.
10. Avisos: menos de 3 opções; dois estilos iguais no mesmo arquivo; o mesmo estilo da `thumb_1` nos dois últimos projetos; a frase da thumb (com o `chapeu`) igual ao título.
11. `referencia thumbs` mostra os estilos, os textos de cada um e um exemplo pronto para copiar.
12. O `thumbs.txt` faz parte do projeto: `aprovar` preserva o arquivo. As thumbs não mudam o estado nem a qualidade do vídeo.
13. `cli -- novo-perfil --id=<id> --base=<perfil> [--nome="..."]` cria `perfis/<id>/` com `perfil.json` e `REGRAS.md`, copiados da base, com o `id` e o `nome` novos. O `REGRAS.md` novo começa com um aviso: o que veio da base e o que a pessoa deve mudar. Não copia o vídeo de exemplo.
14. O perfil novo funciona na hora em `perfis`, `validar`, `criar` e `conferir`, com as cenas da base.
15. `novo-perfil` recusa `id` fora de `snake_case`, `id` que já existe e base que não existe. Se falhar, não deixa pasta pela metade.

16. Gerar de novo com menos opções apaga as `thumb_N.jpg` antigas daquela pasta de saída do projeto. Com `--saida`, nada é apagado.
17. Sem o bloco `thumb`, a cor forte tem contraste de pelo menos 4,5 com o fundo do estilo.

## Nunca
- Nunca imagem gerada por IA. Nunca caminho de fora do projeto ou de `assets/`.
- Nunca pedido à internet para gerar a thumb.
- Nunca texto cortado, nem carimbo que cubra a palavra inteira.

## Prova
As 18 thumbs de `out/bastidores/thumbs/v4/` refeitas pelo sistema, lado a lado com as originais. As de estilo `papel` usam um perfil que o permite, como o `colagem_editorial`.
