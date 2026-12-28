# T11: estilo dinâmico no perfil `ensaio_escuro`

**Objetivo:** qualquer agente produz, só com `roteiro.txt` e os comandos do projeto, um vídeo com o estilo do teste aprovado.
**Fonte:** usuário, 2026-12-27, sobre a terceira versão do vídeo de teste: "agora ficou incrivel". Antes: "eu gostei da transição com o zoom"; "deixe mais dinamico"; "alguns efeitos [...] foram repetidos muitas vezes, ficaram cansativos". Também: "o video será feito no meu pc com o gemini".
**Referência visual:** `out/bastidores/referencia_aprovada/index.tsx` e `out/bastidores/video_v3/previa.mp4`. A pasta `out/` não vai para o Git: copie o que for preciso.
**Base:** T10. Tudo o que o contrato da T10 diz continua valendo, exceto o que este contrato muda.

## Cenas e parâmetros novos
| Tipo | O que muda |
|---|---|
| `ensaio_dueto` (nova) | `esq_imagem`, `esq_busca_imagem`, `esq_texto`, `dir_imagem`, `dir_busca_imagem`, `dir_texto` (até 40 cada texto), `final_titulo` (até 30), `final_texto` (até 40), `credito` |
| `ensaio_encerramento` (nova) | `imagem` (marca do canal, opcional), `titulo` (nome do canal, até 30) |
| `ensaio_imagem` | `modo` (`inteira`, o padrão atual, ou `cheia`), `foco="x,y"` (0 a 1), `zoom` (1 a 3), `titulo` (até 40), `texto` (até 60) |
| `ensaio_frase` | `imagem` e `busca_imagem` (fundo escurecido), `risco` (palavras riscadas em vermelho), `resposta` (até 20, em vermelho) |
| `ensaio_imagem_texto` | `marca="x"`: um X vermelho sobre a imagem |
| Todas as `ensaio_*` | `entrada`: `corte` (padrão), `direita`, `sobe` ou `circulo` |

## Comportamentos
1. Em `ensaio_dueto`, a imagem da esquerda entra no começo, e a da direita entra com o `dir_texto`. Quando a fala chega ao `final_titulo`, a imagem da direita cresce até a tela cheia em 1,5 s, e os textos dos lados somem. `quando_cresce` muda esse momento. Sem `final_titulo` e sem `quando_cresce`, as duas ficam lado a lado até o fim. Esta é a única cena com zoom em movimento.
2. Em `9:16`, o dueto põe uma imagem em cima da outra, com o texto de cada uma abaixo dela.
3. Com `modo="cheia"`, a imagem cobre a tela, parada, no ponto de `foco` e com o `zoom` pedido. A imagem nunca deixa borda vazia, mesmo com `foco` no canto. Um degradê escuro garante a leitura do texto, que fica embaixo à esquerda.
4. Cada linha de título e de texto sobe de trás de uma máscara, em até 0,6 s. Os acentos e as letras com perna aparecem inteiros.
5. O risco cruza as palavras de `risco` numa linha contínua, da esquerda para a direita, quando a fala diz a última delas. `quando_risco` muda o momento.
6. O X entra traço por traço e escurece a imagem. `quando_marca` muda a entrada. `quando_marca_some` faz o X sumir e a imagem clarear de novo. Sem ele, o X fica até o fim.
7. `entrada` move a cena inteira em até 0,7 s (`circulo`: até 1,1 s) e cobre a tela toda ao terminar, nas duas proporções. Nas cenas com `entrada` diferente de `corte`, os elementos do começo aparecem junto com a cena.
8. As cenas `ensaio_*` harmonizam a cor das obras com um tom sépia leve. `tom="original"` desliga o tom. A marca do encerramento nunca recebe o tom.
9. Os campos `esq_imagem` e `dir_imagem` seguem o caminho de `imagem`: arquivo local, busca, acervo, origem no `manifesto.json` e fotos soltas de `input/`. O catálogo diz quais são os campos de imagem de cada cena. A engine não cita nome de cena.
10. Valor inválido (`foco="abc"`, `zoom="9"`, `entrada="gira"`) usa o padrão ou o limite mais próximo e não quebra o render.
11. Uma cena sem os parâmetros novos fica igual à da T10, exceto pela máscara (4) e pelo tom (8).
12. `REGRAS.md` troca a seção "Ritmo" por estas regras: cada ideia fica de 5 a 14 s; não ilustrar cada frase; não explicar o óbvio; toda cena com imagem traz texto curto que entra com a fala; câmera parada, com zoom só no dueto; não repetir o mesmo recurso (`risco`, `marca`, `carimbo`, `circulo`, `destaque`) em duas cenas seguidas; `destaque` ondulado no máximo uma vez a cada 2 minutos; corte seco para um detalhe (`foco` e `zoom`) quando a fala cita o detalhe. Traz também um roteiro curto de exemplo com cada recurso.
13. Um roteiro com o texto do vídeo aprovado, escrito só com cenas `ensaio_*`, passa na validação e reproduz a ordem e os recursos da referência.

## Nunca
- Nunca muda as cenas dos outros perfis nem os hashes delas.
- Nunca põe na `engine/` um `if` por perfil ou por nome de cena.

## Cuidados
- Arquivos de até 200 linhas e funções de até 40.
- A escala do render precisa dar altura e largura inteiras.
- Testes de quadro: poucos quadros por arquivo, para cada arquivo terminar em cerca de 1 minuto. Divida também `ensaio_quadro_quando`, que leva 5 minutos.

## Fora desta task
Corte do áudio bruto, tratamento da voz, pausas entre ideias, música e thumb: são as próximas tasks.
