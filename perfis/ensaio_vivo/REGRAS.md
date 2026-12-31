# Perfil: ensaio_vivo (Regras Estritas)

Vídeo falado de opinião, filosofia e história (`16:9` por padrão, também `9:16`). **A pintura faz o que a fala diz, e o texto ensina por cima.** A obra ocupa a tela toda, sem moldura e sem cartão. A câmera anda o tempo todo. Algo acontece dentro do quadro: quebra, cai, acende ou troca de mundo.

Tema, fontes, legenda e nome do canal são os do `ensaio_escuro`. As regras de texto, de fala, de música e de efeitos sonoros do `perfis/ensaio_escuro/REGRAS.md` valem aqui.

## Primeiro a pergunta: o que a pintura faz enquanto eu falo isto?

Responda para cada frase da fala, antes de escrever a cena. Sem resposta, a cena fica parada e o vídeo vira uma apresentação de slides.

| Tipo de frase | Gesto da imagem | Cena |
|---|---|---|
| Negar ou desfazer | A coisa negada racha e cai | `vivo_quadro` com `efeito=quebra` |
| Perder a base | O chão cai e as figuras ficam no escuro | `vivo_quadro` com `efeito=chao_cai` |
| Comparar dois mundos | As mesmas figuras, outro mundo atrás | `vivo_troca` com o mesmo `recorte` |
| Idolatrar | A auréola se desenha em volta de alguém | `vivo_troca` com `aureola` |
| Definir | A definição ao lado de quem encarna a ideia | `vivo_definicao` |
| Contar, descrever, ligar ideias | A câmera vai do todo ao detalhe que a fala cita | `vivo_quadro` com `camera` |

## Os efeitos (`efeito=<nome>` no `vivo_quadro`)
A maior parte das cenas é simples: a pintura e a `camera`. O efeito é o ponto alto. Ele marca a virada, a tese, a prova ou a conclusão.

Escolha nesta ordem:
1. Marque na fala os momentos mais importantes, dentro do limite: até 3 em um vídeo de até 2 minutos, e mais 1 a cada minuto e meio depois. 5 minutos pedem 5, e 10 minutos pedem 8.
2. Para cada momento, ache a ideia da fala e escolha um efeito diferente que diz essa ideia.
3. Deixe as outras cenas sem efeito.

Efeito que não diz o que a fala diz não entra. A transição entre cenas continua `corte` ou `dissolve`: o efeito acontece dentro da cena.

| O que a fala diz | Efeito | O que pede |
|---|---|---|
| Isso é falso | `quebra` | `area` e `fundo_limpo` |
| Não há base | `chao_cai` | `area` e `recorte` |
| Isso passa e some | `poeira` | `recorte` e `fundo_limpo` |
| O velho dá lugar ao novo | `fogo` | `fundo_limpo` |
| Procurar e, por fim, entender | `lanterna` | nada |
| Um sistema que roda sozinho | `engrenagem` | desenho circular (mapa do céu, relógio, mandala) e `area="x,y,raio"`; o `raio` é fração da largura da imagem |
| Uma ideia que nasce | `esboco` | nada |
| Todos fazem igual | `multidao` | `recorte` e `fundo_limpo` |
| Quebrou, mas ganhou valor | `ouro` | nada |
| A dúvida toma conta | `tinta` | `fundo_limpo` |
| O que se via não era tudo | `agua` | `fundo_limpo` |
| Uma certeza se desmancha | `derreter` | `fundo_limpo` |
| Duas ideias se unem | `tear` | `fundo_limpo` |
| Ligar os pontos | `constelacao` | nada |
| A verdade estava debaixo da sujeira | `restauro` | nada |
| A ideia na essência | `gravura` | nada |

1. Use cada efeito 1 vez por vídeo. O `validar` avisa o efeito repetido, no vídeo e nos 2 projetos anteriores.
2. Deixe a cena com a duração mínima do efeito, ou mais. O efeito acaba 0,5 s antes do fim dela.
3. Para ver a fala de exemplo e a linha pronta de cada efeito, execute `npm run -s cli -- referencia efeitos --perfil=ensaio_vivo`.
4. `lanterna`, `esboco`, `ouro`, `constelacao`, `restauro` e `gravura` funcionam só com o nome. Na `lanterna`, a `camera` é o caminho da luz.

## O texto ensina
1. Ponha texto só quando ele ensina: definição, risco, citação ou contraste. Texto de enfeite não entra.
2. `titulo` tem até 40 caracteres, e `significado` até 90.
3. Quando o `titulo` repete a fala, a legenda desse trecho some sozinha. O `.srt` continua completo.
4. `destaque` pinta palavras de dourado. `risco` passa o traço vermelho nas palavras negadas.
5. Em `quando_termo`, `quando_titulo`, `quando_titulo_final` e `quando_risco`, use uma palavra do começo ou do meio da fala.
6. O texto fica ao menos 2 s na tela, e 3 s no `vivo_definicao`. A pausa conta. O `validar` avisa o texto que entra tarde.

## A pausa
1. O vídeo tem 1 ou 2 pausas ao todo. Em vídeo de mais de 3 minutos, no máximo 1 a cada minuto e meio.
2. Ponha a pausa na virada da ideia e na conclusão. Nas outras cenas, a fala segue direto.
3. `pausa=2`, depois do segundo `|`, acrescenta 2 s depois da fala da cena. A voz para, a música sobe e a imagem continua. Use de 1,5 a 2,5 s.
4. Ponha o efeito antes da pausa: ela é o tempo de a pessoa ver o resultado.

## O ritmo
Vídeo parado fica pedante. Fora das pausas, o ritmo é vivo.
1. A cada 3 a 4 s, traga um gesto, um detalhe da obra (pela `camera`) ou um texto novo.
2. Troque de cena em até 8 s. Fala longa vira 2 ou mais cenas.
3. O `validar` avisa a cena com mais de 9 s, sem contar a pausa.
4. Um momento forte é um efeito, uma `vivo_troca` ou a auréola. Espalhe os momentos até o fim do vídeo.
5. Entre os momentos, o ritmo vem da `camera` no detalhe que a fala cita e da troca de cena. O `validar` avisa o trecho de mais de 150 s sem momento forte.
6. O `validar` avisa o vídeo com momentos fortes demais e 2 cenas fortes seguidas. O `chao_cai` com a `vivo_troca` do mesmo `recorte` conta 1.

## As cenas
Posições são frações da imagem, de 0 a 1. `x=0` é a esquerda, e `y=0` é o alto.

- `camera="x,y,zoom;x,y,zoom"`: uma cena tem um movimento só, com 2 pontos. A câmera vai do que a fala começa a dizer até o detalhe que ela cita, em linha reta. O 3º ponto só entra quando a fala cita um 2º detalhe. Não aproxime e afaste na mesma cena. Os pontos são percorridos na cena inteira. O ponto `x,y` vai ao centro da tela. `zoom=1` mostra a obra cobrindo a tela. Comece no todo e acabe no detalhe.
- `lado=esquerda`: o texto fica à esquerda, e a obra se dissolve no preto. Escolha `x` menor que o do rosto, para o rosto ficar à direita. Em `9:16`, o texto vai para cima.
- `lado=baixo` (padrão): o texto fica embaixo, no centro.
- `quando_efeito`, `quando_titulo`, `quando_risco`, `quando_termo`, `quando_aureola`, `quando_titulo_final`: a palavra da fala que dispara o momento. `palavra#2` é a segunda vez.

### Como ligar a quebra, o chão e a troca
1. `efeito=quebra` pede `area="x,y;x,y;..."` (o contorno do que cai) e `fundo_limpo`. O `fundo_limpo` mostra o que fica no lugar.
2. `efeito=chao_cai` pede `area="y"` (a altura do horizonte) e `recorte`. Ponha também `fundo_limpo`, ou as figuras caem duas vezes.
3. `vivo_troca` vem logo depois do `chao_cai`, com o mesmo `recorte`. O primeiro ponto da `camera` dela é igual ao último da cena anterior. A transição dela é `corte`.

### Quando outra coisa vem no lugar
Se a fala desfaz uma ideia e dá outra, quebre a obra inteira. O `area` cobre a tela, e o `fundo_limpo` é a obra da ideia nova, no mesmo formato. Aqui o trem cai e o rio calmo aparece:

```
== devagar vivo_quadro | 6s | imagem="originais/imagens/trem.jpg" fundo_limpo="originais/imagens/rio.jpg" efeito=quebra area="0,0;1,0;1,1;0,1" titulo="Correr não é chegar." risco="Correr" camera="0.5,0.5,1;0.5,0.5,1.1" quando_efeito="não"
A pressa não leva mais longe. O que leva é saber onde parar.
```

### A auréola
`aureola="x,y,raio"` fica na `vivo_troca`. `x` e `y` são o centro do rosto na `imagem` nova, de 0 a 1. `raio` é a fração da largura dela: use um pouco mais que meio rosto. Os anéis vão até quase 2 raios: deixe essa folga até a borda de cima.

Para ver os parâmetros de cada cena, execute `npm run -s cli -- referencia cenas --perfil=ensaio_vivo`.

## A obra e o recorte
1. Use obra em domínio público com figura clara e fundo simples. Veja `npm run -s cli -- acervo imagens`.
2. Para a troca e o chão que cai, escolha figuras separadas, contra céu ou campo.
3. Faça o recorte e o fundo sem a figura:

```bash
npm run -s cli -- recortar assets/imagens/<obra>.jpg --figura="x,y;x,y;x,y" --saida=<nome>
```

4. Use um `--figura` para cada figura. Contorne por fora, com 12 a 30 pontos.
5. O comando grava `assets/imagens/<nome>_recorte.png` e `<nome>_fundo.jpg`. Ele não troca arquivo que existe. Para refazer um recorte dele, junte `--sobrescrever`.
6. Abra o recorte e confira a borda. Depois rode `npm run -s conferir -- <id_projeto> --folha` e olhe a borda sobre o fundo novo. Borda ruim: refaça o contorno.

### Obra vertical em 16:9
1. A tela corta o alto e o baixo de uma obra vertical. Use na `camera` um `y` perto do `foco` da ficha da obra.
2. Use `zoom` de 1 a 1,12, para não cortar a cabeça.
3. Busto ou figura em fundo branco pede `recortar` e um fundo escuro. Sem isso, escolha outra obra.

## Nunca
- Nunca moldura, cartão ou imagem parada por mais de 2 s.
- Nunca cena de cartão, tabela ou fundo liso no meio do vídeo: `ensaio_comparacao`, `ensaio_linha_tempo`, `ensaio_mapa` e `ensaio_frase` sem `imagem`. Só `ensaio_encerramento` entra, no fim.
- Para comparar 2 lados, use `vivo_quadro` com um `titulo` de contraste: `titulo="Subir é ambição. Ficar é paz."`
- Nunca ponha no repositório o nome do canal, a voz ou o material de uma pessoa.
- Nunca repita o mesmo gesto em 2 cenas seguidas.

## Cara profissional (`docs/preferencias.md`)
Antes de entregar, olhe os quadros. Um "não" pede correção.
1. Tudo o que aparece pertence a este assunto?
2. Cada cena mostra algo novo?
3. As cores são as mesmas do primeiro ao último quadro?
4. A frase é de gente? Leia em voz alta.
5. Tudo se lê e respira? Nada cortado, coberto nem sumindo no fundo.
6. A voz parece de gente? Voz de computador só entra em rascunho.
7. O final pede uma ação só?

## Roteiro inteiro de exemplo

As imagens vão para `input/` antes do `criar`. De onde vem cada arquivo do exemplo:

| Arquivo | De onde vem |
|---|---|
| `vanitas.jpg`, `babel.jpg`, `caminhante.jpg`, `trono.jpg` | Obra em domínio público de `assets/imagens/`, copiada com esse nome |
| `vanitas_fundo.jpg` | `recortar` na `vanitas.jpg`, com o contorno da ampulheta (`--saida=vanitas`) |
| `caminhante_recorte.png`, `caminhante_fundo.jpg` | `recortar` na `caminhante.jpg`, com o contorno do homem (`--saida=caminhante`) |

O contorno da ampulheta é o mesmo do `area` da cena de quebra.

```
titulo: O preço de subir
perfil: ensaio_vivo
formato: 16:9
legendas: true
audio: voz.mp3
musica: arquivo="assets/musicas/885108_4bf26f8ba53e.mp3"

== abertura vivo_quadro | 4.5s | imagem="originais/imagens/vanitas.jpg" fundo_limpo="originais/imagens/vanitas_fundo.jpg" efeito=quebra area="0.73,0.22;0.81,0.20;0.91,0.22;0.90,0.73;0.91,0.77;0.83,0.80;0.73,0.77;0.73,0.22" brilho=true chapeu="UMA PERGUNTA" titulo="Há tempo para tudo?" risco="para tudo" camera="0.5,0.5,1;0.64,0.52,1.25" quando_efeito="mas"
A ambição promete que há tempo para tudo, mas a areia acaba.

== definir vivo_definicao | dissolve 5s | imagem="originais/imagens/babel.jpg" termo="Ambição" origem="do latim: andar em volta" significado="Desejo forte de subir, de ter mais poder ou mais fama." camera="0.45,0.72,1.9;0.56,0.4,1.55" quando_termo="ambição" sons=nenhum
Ter ambição é não se contentar com o lugar onde se está.

== cume vivo_quadro | dissolve 4s | imagem="originais/imagens/caminhante.jpg" recorte="originais/imagens/caminhante_recorte.png" fundo_limpo="originais/imagens/caminhante_fundo.jpg" efeito=chao_cai area="0.55" titulo="“Cheguei ao topo.”" destaque="topo" camera="0.5,0.52,1;0.5,0.53,1.05" quando_efeito="nada" pausa=2
E quem chega ao alto descobre que não há mais nada embaixo dos pés.

== trono vivo_troca | corte 6s | imagem="originais/imagens/trono.jpg" recorte="originais/imagens/caminhante_recorte.png" aureola="0.502,0.213,0.085" titulo_final="Quem sobe quer um trono." destaque="um trono" camera="0.5,0.53,1.05;0.5,0.25,1" quando_aureola="trono" quando_titulo_final="outro" sons=nenhum
Então procura outro lugar para subir, e sonha com um trono.
```
