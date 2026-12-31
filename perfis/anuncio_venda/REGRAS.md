# Formato: anuncio_venda

Anúncio curto e sem narração que vende o produto de um cliente. O acabamento é sempre o mesmo. O texto, o produto e a marca são do cliente.

## Primeiro: com quem o anúncio fala

Responda antes de escrever:
1. Quem assiste?
2. O que trava essa pessoa?
3. O que ela faz depois do vídeo?

A primeira cena (`venda_gancho`) mostra o que trava. A última (`venda_oferta`) pede uma ação só.

Use as palavras de quem assiste. Ruim: "Degustação de produtos artesanais." Bom: "Bateu a fome de pizza?"

Antes do vídeo final, abra os quadros e responda a lista "Cara profissional em todo vídeo", de `docs/preferencias.md`. Um "não" pede correção.

O anúncio fala com quem compra do cliente. Ele nunca fala com o dono do negócio.

- Numa pizzaria, fale com quem quer comer pizza. Não escreva "seu cliente", "venda mais" nem "seu negócio".
- O cliente do seu cliente precisa querer o produto. Mostre o produto com `produto=`.
- A frase da Cinova ("Seu cliente passou direto.") é um caso especial. O cliente da Cinova é o dono.
- Não copie as frases da demonstração. O `validar` avisa quando uma frase inteira se repete.

## Estrutura de venda
Escolha 1 das 4 estruturas. Cada roteiro abaixo é um ponto de partida completo. Troque as frases, o produto e a marca.

### 1. Desejo
Use quando a pessoa compra por vontade: comida, café, doce.

```
titulo: Pizzaria, noite de pizza
perfil: anuncio_venda
formato: 9:16
musica: arquivo="assets/musicas/disco_challenge_komiku_0ed59847e1d9.mp3" volume=0.6

== desejo venda_gancho | corte 2.8s | texto="Bateu aquela / fome de pizza?" destaque="fome de pizza?" produto=pizza cobre=creme
== feed venda_feed | corte 4.4s | texto="Só post / sem graça?" destaque="sem graça?" publicacoes="Bom dia!;Foto do gato;Meme velho;Sem assunto" parada="Queijo puxando. / Quer?" produto=pizza cobre=apoio
== turma venda_conversa | corte 4.6s | mensagens="Bora de pizza hoje?;Eu quero calabresa;Pede uma doce também;Já estou indo" texto="A mesa já está cheia." destaque="cheia." cobre=principal
== chamada venda_oferta | corte 4.4s | marca="Forno da Praça" chamada="Pedir a minha" apoio="Pizza quente hoje à noite." produto=pizza aviso="Empresa fictícia. Anúncio de demonstração."
```

### 2. Problema
Use quando a pessoa compra para acabar com um incômodo: conserto, reparo, limpeza.

```
titulo: Consertos, a torneira
perfil: anuncio_venda
formato: 9:16
musica: arquivo="assets/musicas/disco_challenge_komiku_0ed59847e1d9.mp3" volume=0.6

== dor venda_gancho | corte 2.8s | texto="A torneira / não para de pingar?" destaque="pingar?" produto=ferramenta cobre=creme
== feed venda_feed | corte 4.4s | texto="Você adia / de novo." destaque="de novo." publicacoes="Receita da semana;Vídeo de cachorro;Placar do jogo" parada="Chega de balde. / Chama quem sabe." produto=ferramenta cobre=apoio
== pedido venda_conversa | corte 4.4s | mensagens="Vocês trocam torneira?;Pode ser no sábado?;Mando uma foto do vazamento" texto="Uma mensagem resolve o começo." destaque="resolve o começo." cobre=principal
== chamada venda_oferta | corte 4.4s | marca="Reparo Certo" chamada="Chamar agora" apoio="Consertos na sua casa." produto=ferramenta aviso="Empresa fictícia. Anúncio de demonstração."
```

### 3. Comparação
Use quando a pessoa pode fazer sozinha ou contratar. Não cite concorrente.

```
titulo: Barbearia, antes do compromisso
perfil: anuncio_venda
formato: 9:16
musica: arquivo="assets/musicas/disco_challenge_komiku_0ed59847e1d9.mp3" volume=0.6

== antes venda_gancho | corte 3.0s | texto="Cortar em casa / ou na cadeira certa?" destaque="cadeira certa?" produto=tesoura cobre=secundaria
== risco venda_gancho | corte 3.4s | texto="Espelho torto. / Mão tremendo." riscado="Mão tremendo." fundo=secundaria produto=tesoura cobre=creme
== feed venda_feed | corte 4.4s | texto="Deixe com / quem corta todo dia." destaque="todo dia." publicacoes="Frase do dia;Foto da praia;Corrente antiga" parada="Barba e cabelo. / Você relaxa." produto=tesoura cobre=principal
== chamada venda_oferta | corte 4.6s | marca="Barbearia do Largo" chamada="Marcar horário" apoio="Sente. O resto é com a gente." produto=tesoura aviso="Empresa fictícia. Anúncio de demonstração."
```

### 4. Ocasião
Use quando existe uma data: aniversário, fim de semana, volta às aulas.

```
titulo: Loja de presentes, aniversário
perfil: anuncio_venda
formato: 9:16
musica: arquivo="assets/musicas/disco_challenge_komiku_0ed59847e1d9.mp3" volume=0.6

== data venda_gancho | corte 2.8s | texto="O aniversário / é sábado." destaque="é sábado." produto=sacola cobre=creme
== feed venda_feed | corte 4.4s | texto="E o presente? / Nada ainda." destaque="Nada ainda." publicacoes="Lembrete;Foto antiga;Enquete;Bom fim de semana" parada="Já vai embrulhado." produto=sacola cobre=apoio
== pedido venda_conversa | corte 4.4s | mensagens="É para a minha mãe;Ela gosta de verde;Dá para embrulhar?" texto="A escolha fica fácil." destaque="fácil." cobre=principal
== chamada venda_oferta | corte 4.4s | marca="Loja Girassol" chamada="Ver presentes" apoio="Para a festa de sábado." produto=sacola aviso="Empresa fictícia. Anúncio de demonstração."
```

## Produto
`venda_gancho`, `venda_feed` e `venda_oferta` aceitam `produto=`. Use o mesmo valor nas 3 cenas.

| `produto` | Negócio |
|---|---|
| `pizza` | pizzaria |
| `hamburguer` | lanchonete |
| `cafe` | cafeteria, padaria |
| `haltere` | academia |
| `tesoura` | salão, barbearia, costura |
| `casa` | imobiliária, reforma, limpeza |
| `carro` | oficina, lava-rápido, autoescola |
| `ferramenta` | consertos, obra |
| `sacola` | loja e qualquer outro negócio |

Quando o produto volta em outra cena, o tamanho, o ângulo e o movimento mudam sozinhos. Na segunda vez, o vídeo mostra um detalhe de perto.

Um valor desconhecido vira `sacola`, com aviso do `validar`. No `venda_gancho`, o `produto` vale no lugar da `figura`.

## Cores do cliente
Mude as 2 cores no `perfil.json` do cliente: `tema.destaque` (principal) e `tema.destaque_secundario` (secundária). A engine cria o tom de apoio e escolhe creme ou tinta para cada texto.

| Nome no roteiro | Cor de fábrica | Com as cores do cliente |
|---|---|---|
| `principal` | vermelho | `tema.destaque` |
| `secundaria` | amarelo | `tema.destaque_secundario` |
| `apoio` | verde | tom mais claro ou mais fundo da cor mais escura |
| `creme`, `tinta` | creme, tinta | não mudam |

No `perfil.json` de fábrica, `tema.destaque_secundario` é verde, e não amarelo. Com as 2 cores de fábrica, o desenho usa a paleta original. Quando você muda uma delas, valem as cores da tabela.

Os nomes `vermelho`, `amarelo` e `verde` continuam aceitos. A comida do `produto` fica com a cor de comida.

## Regras
- Use de 15 a 22 s. O texto se entende sem som.
- A última cena é sempre `venda_oferta`.
- Ponha no máximo 9 palavras grandes por vez.
- Ponha em `destaque` a palavra que dói ou que vende. No `venda_gancho`, uma palavra só nunca quebra. Duas ou mais palavras podem ficar em 2 caixas, uma sobre a outra, mesmo se forem curtas. Isso fica bom quando cada caixa se lê sozinha, como "passou / direto.". Se uma caixa ficar só com "eu", "a" ou "já", troque o destaque por uma palavra. Confira na folha rápida.
- Não use `riscado` em frase longa: o risco quebra em 2 linhas. Confira na folha rápida.
- Use uma cor de `fundo` por cena. Escreva em `cobre` a cor da cena seguinte.
- Escreva ` / ` onde a linha deve quebrar.
- Não prometa resultado: sem porcentagem, preço, prazo ou depoimento.
- Não use marca, aplicativo ou pessoa real. Não escreva telefone que pareça verdadeiro.
- Escreva o `aviso` com no máximo 50 caracteres.
- Marca fictícia leva `aviso="Empresa fictícia. Anúncio de demonstração."`. Cliente real com conversa inventada leva `aviso="Conversa ilustrativa."`.

## Música e som
- Use uma faixa animada CC0: `assets/musicas/disco_challenge_komiku_0ed59847e1d9.mp3` (Komiku).
- Escreva `volume=0.6`. Com ele, o pico fica em -1 dBTP ou menos num roteiro de 5 cenas.
- O foley entra sozinho no quadro de cada ação.

## Cenas
| Cena | Obrigatório | O que mostra |
|---|---|---|
| `venda_gancho` | `texto` | Letras enormes. `produto=` ou `figura=` põe um desenho. |
| `venda_feed` | `texto` | Celular em que as publicações passam até a `parada`. |
| `venda_conversa` | `mensagens` | Mensagens que chegam uma a uma. |
| `venda_oferta` | `marca`, `chamada` | Selo ou produto, marca, botão com toque e `aviso`. |

Molde da demonstração da Cinova: `exemplos/anuncios/cinova_9x16.txt`. O `cinova_16x9.txt` é o mesmo roteiro deitado.

## Antes de entregar
1. Valide o roteiro.
2. Gere a prévia e olhe a folha de quadros.
3. Mostre LUFS e True Peak. Diga que nenhuma pessoa assistiu nem ouviu o vídeo.
