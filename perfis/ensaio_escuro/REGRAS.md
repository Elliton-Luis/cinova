# Perfil: ensaio_escuro (Regras Estritas)

Vídeo falado de opinião, filosofia e história (`16:9` por padrão, também `9:16`). Visual editorial: fundo quase preto `#0C0B0A`, texto marfim `#F3EDE2`, dourado `#D4A857`, Gelasio nos títulos e Inter no texto. Vermelho `#D4695A` só para risco, resposta, marca e carimbo.

## Tom
1. O vídeo tem um ar intelectual, e qualquer pessoa o entende.
2. Use palavras simples no texto da tela.
3. Use primeiro imagens reais: pintura, gravura, manuscrito, mapa, foto de época.
4. Desenhe em código (`ensaio_mapa`, `ensaio_linha_tempo`, `ensaio_comparacao`) só quando nenhuma imagem real mostra a ideia.

## Regras de texto
1. O texto grande é uma síntese que ajuda a aprender. Ele não copia a fala. Exemplo: a fala diz "já não são mais fontes confiáveis do que é a física", e a tela diz "Superada como física".
2. A tela só tem ideias que a fala tem. A exceção é o significado de uma palavra.
3. Explique toda palavra difícil ou estrangeira na primeira vez, com palavras simples (`termo` e `significado`).
4. Confira o significado num dicionário ou numa fonte conhecida. Se não achar, não ponha. Nunca invente.
5. A frase marcante é a exceção da regra 1: ela aparece inteira no texto grande, com as palavras da fala e `citacao=true`. Nunca troque uma frase dessas por uma síntese.
6. Frase marcante é a que a pessoa repetiria para um amigo: tem uma ideia completa, força própria e o jeito de falar do autor. A maioria das cenas não tem uma.
7. Use `citacao=true` só para a frase marcante e para as palavras de outra pessoa.
8. A síntese mantém o sentido e soa como português falado. Leia a síntese sozinha antes de usar.
9. A síntese dá nome à ideia, em 3 a 5 palavras. Exemplo: a fala conta que o médico perdeu o emprego por mandar lavar as mãos, e a tela diz "Punido por acertar".

## Texto da fala no roteiro
A legenda e o `.srt` usam a fala do `roteiro.txt`. O tempo vem do áudio.
1. Escreva a fala sem gagueira, repetição nem palavra cortada. Exemplo: o áudio diz "o que que as pessoas", e o roteiro diz "o que as pessoas".
2. Comece cada frase com maiúscula e termine com pontuação. A legenda corta os blocos nesses pontos.

Com `citacao=true`, a legenda gravada não repete o que já está inteiro no texto grande. O `.srt` continua completo.

O comando `validar` avisa quando `titulo`, `texto` ou outro texto de síntese copia a fala da cena.

| Fala | Cópia ruim | Síntese boa |
|---|---|---|
| "já não são mais fontes confiáveis do que é a física" | "Já não são mais fontes confiáveis" | "Superada como física" |
| "quando você aceita algo sem duvidar, o nome disso é fé" | "Quando você aceita algo sem duvidar" | "Aceitar sem duvidar é fé" |
| "as pessoas só acreditam se tiverem certeza" | "Só acreditam se tiverem certeza" | "Exigir certeza antes" |

## Música de fundo
Todo vídeo tem música baixa, do clima do tema, também sem voz. O usuário pode pedir um vídeo sem música.

1. Abra o `assets/indice.json` e leia os itens com `"tipo": "musica"`.
2. Escolha a faixa pelas `tags`. Exemplo: `meditativo` para filosofia.
3. Escreva no cabeçalho `musica: arquivo="..."`, sem `volume`. A engine mede a faixa e acerta o volume.

```
musica: arquivo="assets/musicas/<faixa>.mp3"
```

Para um vídeo sem música, escreva `musica: nenhuma`. Sem essa linha e sem faixa, o `validar` avisa.

## Efeitos sonoros
1. A cena toca sozinha o som do risco, do carimbo, do termo, da resposta, da imagem emoldurada, das entradas e do encerramento.
2. Ponha um som só no que a imagem mostra ou na frase mais forte. Na dúvida, não ponha som.
3. Para pôr um som, escreva `~ carimbo_borracha quando="ciência"` abaixo da cena. Ele toca quando a fala diz a palavra.
4. Use `quando="ciência#2"` para a segunda vez.
5. Em `~ relogio 0 v0.7 d3`, `0` é o segundo da cena, `v` o volume, `d` a duração e `dcena` até o fim da cena.
6. Para ver os sons, execute `npm run -s cli -- referencia sons`.
7. Uma cena com `~` toca só os sons do `~`.
8. Escreva `sons=nenhum` no cabeçalho da cena para tirar os sons dela.

Exemplo de tensão: o `relogio` baixo toca na pergunta e para na cena da resposta.

```
== pergunta ensaio_frase | corte | texto="Você tem certeza?"
~ relogio 0 v0.7 dcena
Você tem certeza disso?

== resposta ensaio_frase | corte | texto="Pensar só com certeza?" resposta="Não."
~ impacto quando="não" v0.37 d2.5
Pensar só quando tiver certeza? Não.
```

## Selos: prints e logos
Um selo fica por cima da cena. Há dois tipos: o print que o usuário manda e o selo de carta com o logo de uma empresa.

### Como pedir
Escreva a linha `@ selo` dentro da cena:

```
== conta ensaio_frase | corte | texto="A porta se fechou"
@ selo imagem="originais/imagens/netflix.png" quando="compartilhar" lugar=direita
@ selo logo=netflix quando="netflix"
A Netflix disse que você não pode compartilhar a conta.
```

1. Use `imagem="..."` para um print ou `logo=<nome>` para um logo de `assets/logos/`. Nunca os dois na mesma linha.
2. `quando` diz a palavra em que o selo entra. `quando="conta#2"` é a segunda vez. Sem `quando`, ele entra 0,5 s depois do começo da cena.
3. `ate="palavra"` diz quando ele sai. Sem `ate`, ele fica até 0,3 s antes do fim da cena.
4. `lugar` aceita `alto_esquerda`, `alto_direita`, `baixo_direita`, `direita` e `centro`.
5. Deixe o `lugar` vazio. O padrão não cobre título, legenda nem crédito. Numa cena sem imagem, o texto encolhe um pouco (até 87% com um logo, 76% com um print ou dois selos) e dá lugar ao selo.
6. Um `lugar` escrito pode cobrir o texto. Confira na prévia.
7. Cada cena aceita no máximo 2 selos. Se os dois aparecem juntos, ficam lado a lado.

### Quando usar
1. Use um print como prova do que a fala diz: um aviso, um e-mail, uma tela.
2. Use de 3 a 5 prints num vídeo de 3 minutos. Mais do que isso polui a tela.
3. Tire do print o nome, o e-mail e outros dados pessoais antes de usar. O sistema não recorta sozinho.

### Logo automático
1. Na primeira vez que a fala cita uma empresa do acervo, o selo de carta entra sozinho e fica 4 s.
2. Entram no máximo 5 logos automáticos por vídeo.
3. Um nome comum, como "vale" ou "oi", não entra sozinho. O `validar` avisa e mostra a linha para escrever.
4. Para desligar no vídeo inteiro, escreva `logos: nenhum` no cabeçalho.

### Som
O selo de carta toca um carimbo, e o print toca um papel. `sons=nenhum` cala o selo. O selo também toca na cena com `~`. Se os dois sons ficam muito perto, o do `~` ganha.

## Camadas da tela
Cada cena mostra no máximo um item de cada camada.

| Camada | Parâmetro | Aparência |
|---|---|---|
| Rótulo | `chapeu` | maiúsculas pequenas e espaçadas, em dourado |
| Título | `titulo`, `faixa` ou `texto` da frase | grande; `destaque` fica em itálico dourado |
| Apoio | `texto` | frase menor que completa o título |
| Significado | `termo` e `significado` | bloco discreto com um fio dourado |
| Obra | `imagem` e `credito` | moldura dupla ou tela cheia |
| Legenda | `legendas: true` | só ela ocupa a faixa de baixo |

O `canal: Nome` no cabeçalho do roteiro mostra o nome do canal no alto. Use um nome curto: a validação avisa quando ele não cabe. O encerramento não o mostra. Uma linha dourada no topo mostra o andamento do vídeo.

## Filme antigo
O vídeo sai com o ar de filme antigo. A legenda e o nome do canal ficam firmes.

1. Escreva `filme=troca` só na cena em que o tópico muda de verdade, de 1 a 4 vezes num vídeo de mais de 1 minuto.
2. A cena com `filme=troca` entra por corte seco. Não escreva outra transição nela, porque o escorregão quase não aparece.
3. `filme=troca` na primeira cena não faz nada.
4. Para mudar a força, escreva `filme_antigo: 0` a `1` no cabeçalho. O padrão do perfil é 1.
5. O projetor e o chiado tocam sozinhos no começo e no fim. O sistema escolhe quais trocas têm som: no máximo 2, a 60 s ou mais do começo, do fim e uma da outra. Não peça esses sons com `~` nesses momentos.
6. Para tirar o som e manter a imagem, escreva `som_do_filme: nao` no cabeçalho.

## Quando usar cada cena
| Cena | Use para |
|---|---|
| `ensaio_definicao` | explicar uma palavra: termo, idioma e significado |
| `ensaio_imagem` | mostrar uma obra, um lugar ou um documento, com uma frase curta |
| `ensaio_imagem_texto` | explicar uma ideia ao lado da imagem dela |
| `ensaio_frase` | a tese ou a frase de impacto |
| `ensaio_comparacao` | duas ideias que o público confunde |
| `ensaio_mapa` | um conceito com 2 a 4 partes |
| `ensaio_linha_tempo` | 2 a 5 datas em ordem |
| `ensaio_dueto` | duas posições que se parecem, cada uma com a sua imagem |
| `ensaio_encerramento` | o último quadro, com o nome do canal |

## Ritmo
1. Deixe cada ideia na tela de 5 a 14 s.
2. Não ilustre cada frase. Não explique o óbvio.
3. Em toda cena com imagem, ponha um texto curto que entra com a fala.
4. Não repita o mesmo recurso (`risco`, `marca`, `carimbo`, `circulo`, `destaque`) em duas cenas seguidas.
5. Quando a fala cita um detalhe da obra, faça um corte seco para ele com `foco` e `zoom`.

## Recursos
| Recurso | Como pedir |
|---|---|
| Cartão de definição | `ensaio_definicao` com `termo`, `origem`, `significado` e `texto` |
| Imagem na tela toda | `ensaio_imagem` com `modo=cheia`, `foco="x,y"` (0 a 1) e `zoom` (1 a 3) |
| Movimento da obra | automático e diferente entre cenas seguidas; `movimento=nenhum` para a obra |
| Obra escura ou clara | `luz` de 0.5 a 2; sem `luz`, a obra emoldurada tem o brilho original |
| Gravura ou diagrama claro | `inverter=true` mostra traço claro em fundo escuro |
| Tom sépia | `tom=sepia`; o padrão usa as cores da obra |
| Palavras riscadas | `ensaio_frase` com `risco="palavras"`; `quando_risco` muda o momento |
| Resposta em vermelho | `ensaio_frase` com `resposta="Não."` |
| X sobre a imagem | `ensaio_imagem_texto` com `marca=x`; `quando_marca` e `quando_marca_some` |
| Duas imagens | `ensaio_dueto`: a primeira fica no centro até a segunda chegar com o `dir_texto`; `quando_dir_texto` muda o momento |
| Duas ideias | `ensaio_comparacao`: o primeiro quadro fica no centro até o segundo chegar; os dois títulos usam a mesma letra |
| Mapa com 2 partes | `ensaio_mapa`: em 16:9, um cartão em cada lado da tela |
| Crédito e foco na frase | `ensaio_frase` com imagem aceita `credito`, `foco` e `zoom` |
| Imagem que cresce | `ensaio_dueto` com `final_titulo` ou `quando_cresce` |
| Entrada da cena | `entrada=direita`, `sobe` ou `circulo`; o padrão é `corte` |

1. Escreva `| corte |` no cabeçalho de toda cena. Sem isso, o perfil usa `dissolve`.
2. Cada campo de imagem aceita um arquivo local ou a busca: `imagem` e `busca_imagem`, `esq_imagem` e `esq_busca_imagem`.
3. O vídeo final sai com um arquivo `.srt` ao lado, com o texto da legenda.

## Leitura sobre a obra
1. Na tela cheia, a obra escurece de leve, e um degradê sem borda entra junto com o texto.
2. Uma obra quase toda branca perde brilho na tela cheia. Se ainda estourar, use `luz=0.65`.
3. Toda cena mostra o título, a obra ou a primeira palavra até 0,5 s depois do começo.
4. Na tela cheia, o `credito` recebe um degradê reto no alto, de lado a lado. Use um crédito curto, com autor e obra.

## Exemplo
```
titulo: Fé e ciência
perfil: ensaio_escuro
formato: 16:9
legendas: true
canal: Crivo Racional
musica: arquivo="assets/musicas/<faixa>.mp3"

== abertura ensaio_frase | corte | chapeu="ANTES DE COMEÇAR" texto="Não é uma verdade nova." risco="verdade nova"
Este vídeo não traz uma fonte da verdade, algo que ninguém pensou antes.

== filosofar ensaio_definicao | corte | busca_imagem="death of socrates painting" chapeu="DEFINIÇÃO" termo="Filosofar" origem="grego: philosophia" significado="Refletir a fundo sobre uma questão." quando_termo="filosofar"
Quero falar sobre o que é filosofar.

== ceu ensaio_imagem | corte | busca_imagem="flammarion engraving" modo=cheia foco="0.5,0.62" titulo="Pensar sem certeza" entrada=circulo
A capacidade de pensar sobre algo, mesmo sem saber se é verdade.

== descartada ensaio_imagem_texto | corte | busca_imagem="ptolemaic spheres engraving" marca=x titulo="Boa parte foi superada" quando_marca="descartada" quando_marca_some="porém"
A maior parte já foi descartada. Porém, ainda tem valor.

== resposta ensaio_frase | corte | texto="Pensar só com certeza?" resposta="Não."
Eu vou pensar sobre isso só quando tiver certeza? Não.

== fim ensaio_encerramento | corte | titulo="Crivo Racional"
```

## Limites de texto
| Parâmetro | Máximo |
|---|---|
| `texto` em `ensaio_frase` | 110 caracteres |
| `titulo` | 60 caracteres |
| `texto` em `ensaio_imagem_texto` | 140 caracteres |
| `faixa` | 60 caracteres |
| `subtitulo` | 90 caracteres |
| `chapeu` | 40 caracteres |
| `carimbo` | 22 caracteres (2 ou 3 palavras) |
| `esq_titulo`, `dir_titulo` | 18 caracteres |
| `esq_texto`, `dir_texto` | 60 caracteres |
| `centro` | 30 caracteres |
| `titulo` e `texto` em `ensaio_imagem` | 40 e 60 caracteres |
| `esq_texto`, `dir_texto` em `ensaio_dueto` | 40 caracteres |
| `final_titulo`, `final_texto` | 30 e 40 caracteres |
| `resposta` | 20 caracteres |
| `termo`, `origem` | 24 e 20 caracteres |
| `significado` | 90 na definição; 60 nas outras cenas |
| `texto` em `ensaio_definicao` | 110 caracteres |
| Ramo, item e texto de evento | 30, 34 e 60 caracteres |

## Legenda
1. O perfil usa a legenda por padrão: no máximo 2 linhas, numa caixa escura.
2. Com `legendas: true`, as cenas deixam livre a faixa de baixo.
3. Com `legendas: false`, o conteúdo fica no centro e a imagem fica maior.

## Tempo da fala
1. Cada elemento entra quando a fala diz a primeira palavra dele com 4 letras ou mais.
2. Para mudar o momento, use `quando_<elemento>="palavra"`. Exemplos: `quando_carimbo="prova"`, `quando_dir_titulo="saber#2"` (a segunda vez).
3. Em `ramos` e `eventos`, dê uma lista na ordem: `quando_ramos="crença;razão"`.
4. Sem fala, os elementos entram em intervalos iguais.

### Ritmo do texto
A engine cuida do ritmo. Escreva `quando_*` só quando o momento importa.
1. A frase entra inteira em ritmo igual. Nenhuma palavra fica presa à espera da fala.
2. Todo texto fica completo na tela por tempo suficiente para ser lido. A engine adianta o que entraria tarde demais.
3. Com `citacao=true`, as palavras seguem a fala, e `quando_texto` não vale.
4. Se a cena nova ainda não tem o que mostrar, a anterior fica na tela até ela ter.
5. Quando `validar` ou `plano` avisa que a cena fica parada muito tempo, divida a cena ou acrescente um elemento.

## Imagens
1. Use somente imagens livres para uso comercial. Prefira domínio público e CC0.
2. Uma imagem CC BY pede o crédito em `credito="Autor, licença"`.
3. Sem arquivo local, preencha `busca_imagem` com um termo em inglês. Exemplo: `busca_imagem="antique map engraving"`.
4. A busca não preenche o `credito`. Preencha-o depois de ver a origem no `manifesto.json`.

## Proibições
Não invente data, citação ou número. Não copie texto nem imagem de outro canal. Não use música com direitos restritos.
