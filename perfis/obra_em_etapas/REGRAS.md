# Formato: obra em etapas

Vídeo que mostra uma obra do começo ao fim no mesmo terreno, visto em corte. Serve a construtora, engenheiro, concessionária ou prefeitura.

Molde de referência: `exemplos/obra/casa_em_etapas.txt` (16:9, 39 s, 7 cenas).

## Três perguntas antes do roteiro
Responda antes de escrever. Se o cliente não respondeu, pergunte.

1. Quem assiste?
2. O que trava essa pessoa?
3. O que ela faz depois do vídeo?

- A primeira cena (`obra_antes`) mostra o que trava.
- A última cena (`obra_final`) pede uma ação só.
- Escreva com as palavras de quem assiste. Exemplo ruim, para um morador: "Execução de infraestrutura de drenagem." Bom: "A chuva não vai mais alagar a sua rua."

## Estrutura
1. `obra_antes`: o terreno como está hoje.
2. `obra_etapa` de 1 a 4, na ordem: preparar o terreno, fundação ou tubulação, estrutura ou base, acabamento.
3. `obra_comparacao`: o antes e o depois.
4. `obra_dados`: use só se o cliente entregar o número e a fonte.
5. `obra_final`: a marca e o convite. Use sempre como última cena.

## Regras
- Escreva a mesma `obra` em todas as cenas: `casa`, `predio` ou `rua`. Um nome desconhecido vira `casa`.
- Ponha `corte` entre as cenas. O último quadro de uma cena é igual ao primeiro da seguinte.
- Siga a ordem de `numero`. Se você pular uma etapa, a obra salta.
- Escreva título de até 40 caracteres e apoio de até 60.
- Use no máximo 3 rótulos por cena, com até 18 caracteres cada um.
- Os rótulos saem 0,35 s antes do corte. Assim a cena seguinte começa sem salto.
- Em 16:9, em `casa` e `predio`, a câmera começa perto do solo e recua na etapa 3 até a obra inteira.
- Em `rua`, a câmera fica perto. A obra começa numa rua com buracos e termina com pessoa e carro.
- Use de 5,5 a 7 s em cada etapa. Use 5 s ou mais no final.
- O vídeo não promete prazo, custo ou segurança.
- O desenho é ilustrativo. Peça ao engenheiro do cliente para conferir os rótulos e a ordem.
- Marca fictícia leva `aviso="Empresa fictícia. Desenho ilustrativo, sem valor técnico."`.

## O que cada obra mostra
| `obra` | Etapa 1 | Etapa 2 | Etapa 3 | Etapa 4 |
|---|---|---|---|---|
| `casa` | limpeza, gabarito e covas | sapatas, viga baldrame e reaterro | pilares, alvenaria, laje e telhado | pintura, esquadrias e jardim |
| `predio` | limpeza, gabarito e covas | estacas, blocos e viga baldrame | pilares, laje e alvenaria por andar | pintura, janelas, sacadas e jardim |
| `rua` | limpeza, gabarito e vala | galeria, bocas de lobo e reaterro | sub-base e base compactadas | asfalto, calçada e postes |

Troque os títulos, os textos e os rótulos quando a obra for `predio` ou `rua`.

## Para onde aponta cada posição dos rótulos
A posição vale mais que o texto: o primeiro nome de `rotulos` aponta sempre para o primeiro alvo da linha.

| `obra` e cena | 1º rótulo | 2º rótulo | 3º rótulo |
|---|---|---|---|
| `casa`, `obra_antes` | monte de terra solta | solo firme, no corte | cano no solo, à direita |
| `casa`, etapa 1 | cova escavada | terra à esquerda das covas | gabarito |
| `casa`, etapa 2 | sapata da esquerda | viga baldrame | reaterro |
| `casa`, etapa 3 | laje | alvenaria | pilar da esquerda |
| `casa`, etapa 4 | telhado | jardim | parede pintada |
| `predio`, `obra_antes` | monte de terra solta | solo firme, no corte | cano no solo, à direita |
| `predio`, etapa 1 | cova escavada | terra à esquerda das covas | gabarito |
| `predio`, etapa 2 | estaca | bloco sobre a estaca | viga baldrame |
| `predio`, etapa 3 | laje | alvenaria | andaime |
| `predio`, etapa 4 | telhado | jardim | sacada |
| `rua`, `obra_antes` | buraco no asfalto velho | chão sem tubo, no corte | calçada quebrada |
| `rua`, etapa 1 | vala | gabarito | calçada |
| `rua`, etapa 2 | tubo grande (galeria) | boca de lobo | terra em volta do tubo |
| `rua`, etapa 3 | camada de baixo (sub-base) | camada de cima (base) | boca de lobo |
| `rua`, etapa 4 | asfalto novo | calçada nova | tubo grande |

## Palavra de quem mora na rua
Para o morador, troque a palavra técnica antes de escrever o roteiro.

| Não escreva | Escreva |
|---|---|
| galeria pluvial | tubo da chuva |
| boca de lobo | bueiro |
| sub-base | camada de pedra |
| base compactada | pedra bem socada |
| reaterro | terra de volta |
| passeio | calçada |
| drenagem | saída para a água da chuva |
| via | rua |

## Cenas
| Cena | Obrigatório | Opcional |
|---|---|---|
| `obra_antes` | `titulo` | `obra`, `rotulos` |
| `obra_etapa` | `numero`, `titulo` | `texto`, `rotulos`, `obra` |
| `obra_comparacao` | `titulo` | `antes`, `depois`, `obra` |
| `obra_dados` | `itens` (`valor\|rótulo;valor\|rótulo`) | `fonte`, `obra` |
| `obra_final` | `marca`, `chamada` | `apoio`, `aviso`, `obra` |

## Cores e marca do cliente
1. Execute `npm run -s cli -- novo-perfil --id=<cliente> --base=obra_em_etapas`.
2. Mude `tema.destaque` e `tema.destaque_secundario` (alerta e telhado) no `perfil.json` novo.
   `destaque` pinta máquinas, linhas, marcador e faixa da chamada. O fundo vira um tom escuro dele.
   A luz de janela e luminária é sempre amarela quente.
   Marca amarela ou laranja usa o fundo azul-petróleo. Marca azul-marinho usa um fundo azul. Árvores, mato e terra mantêm a cor natural.
   Cor escura clareia, com o mesmo matiz, até a forma se destacar do fundo (3:1).
   A letra sobre a marca escurece ou clareia até chegar a 4,5:1.
3. Escreva a marca em `obra_final`.

## Voz, música e som
- O perfil funciona sem voz. Para narrar, escreva `narrador:` em cada cena.
- Música do molde: `assets/musicas/espaco_reconforta_komiku_a8e4c0e110b6.mp3` (CC0, Komiku). Escreva o `volume`.
- O foley entra sozinho no momento de cada ação.

## Cara profissional
Antes do vídeo final, abra os quadros e responda. Um "não" pede correção. A regra vem de `docs/preferencias.md`.

1. É deste cliente? Tudo o que aparece existe no negócio dele.
2. Cada cena mostra algo novo? O mesmo desenho não se repete igual em cenas seguidas.
3. As cores são as do cliente, do primeiro ao último quadro?
4. A frase é de gente? Leia em voz alta. Corte a frase que serve para qualquer empresa.
5. Tudo se lê e respira? Nada cortado, coberto, na borda ou sumido no fundo. Nenhuma tela vazia por mais de 1 segundo.
6. A voz parece de gente? Voz de computador só entra em rascunho.
7. O final pede uma ação só, com a marca certa?

## Antes de entregar
1. Valide o roteiro.
2. Gere a prévia e olhe os quadros antes e depois de cada corte.
3. Mostre LUFS e True Peak. Diga que nenhuma pessoa assistiu nem ouviu o vídeo.
