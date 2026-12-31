# T45: perfil `obra_em_etapas` e 1 vídeo de demonstração

**Objetivo:** modelo pronto que mostra uma obra do começo ao fim, para construtora, engenheiro, concessionária ou prefeitura.
**Porquê (usuário, 2026-12-29):** "pense em serviços publicos e engenharia, coisas visuais para o cliente"; "vamos fazer mais genérico"; "faltou os outros".
**Estudo:** `out/bastidores/modelos/obra.md` (local; tempos são dedução).

## A ideia que impressiona
**O mesmo terreno, visto em corte, do primeiro ao último segundo.** A câmera não troca de lugar: a obra acontece diante dela. Solo em camadas embaixo, rua e obra em cima. Cada etapa constrói sobre a anterior, com máquinas trabalhando.

## Visual
- Prancha técnica com vida: fundo azul-petróleo `#12343B`, papel `#EEF2EA`, terra `#B5794A` e `#8A5A36`, concreto `#C9CEC8`, cor 1 `#FFC23C` (máquinas e destaque), cor 2 `#E4572E` (alerta). Títulos em Barlow Condensed pesado, dados em IBM Plex Mono.
- Linhas de cota, rótulos com seta fina e carimbo de prancha no canto dão o ar de projeto. Desenho plano, traço constante, detalhe rico: textura do solo, armação da fundação, andaime, janelas, árvores.
- Simétrico, com o eixo da obra no centro. Máquinas com movimento crível: caçamba que cava, guindaste que gira, betoneira que roda.
- "NÃO PODE TER CARA DE IA": sem 3D falso, gradiente, vidro, neon, emoji ou ícone de biblioteca.

## Onde cada peça vai
- `perfis/obra_em_etapas/`: `perfil.json`, `REGRAS.md`, `exemplo.txt`, `exemplo.mp4` (10 s, 540×960, até 1,5 MB), `corte_do_exemplo.json`, `catalogo.ts`, `cenas/` e `cenas/desenhos/`.
- Roteiro: `exemplos/obra/casa_em_etapas.txt` (16:9). Site: `site/videos/obra-deitado.mp4` e `.jpg`, 1280×720, até 6 MB, `+faststart`.

## As 5 cenas (obrigatórios em negrito)
`obra` é `casa`, `predio` ou `rua` (padrão `casa`) e se repete em todas as cenas.
1. `obra_antes`: **`titulo`**, `obra`, `rotulos` (até 3). O terreno como está hoje.
2. `obra_etapa`: **`numero`** (1 a 4), **`titulo`**, `texto`, `rotulos` (até 3), `obra`. O quadro 0 é igual ao fim da etapa anterior, a menos do texto. Fases: 1 preparar o terreno, 2 fundação ou tubulação, 3 estrutura ou base, 4 acabamento. Marcador "2 de 4" sempre no mesmo lugar.
3. `obra_comparacao`: **`titulo`**, `antes`, `depois`, `obra`. Uma linha corre pela tela e revela antes e depois.
4. `obra_dados`: **`itens`** (lista com `;`, de 1 a 3, cada um `valor|rótulo`), `fonte`. Para prazo, metros e pessoas atendidas.
5. `obra_final`: **`marca`**, **`chamada`**, `apoio`, `aviso`, `obra`. A obra pronta, com luz acesa; parado por pelo menos 3 s.

## Roteiro de demonstração (textos exatos, de 32 a 42 s, `obra=casa`)
1. antes: "Hoje, só o terreno." rótulos "Terra solta;Solo firme"
2. etapa 1: "Preparar o terreno" / "Limpar, medir e cavar." rótulos "Escavação"
3. etapa 2: "Fazer a fundação" / "O que ninguém vê segura tudo." rótulos "Sapata;Viga baldrame"
4. etapa 3: "Levantar a estrutura" / "Parede, laje e telhado." rótulos "Laje;Alvenaria"
5. etapa 4: "Dar o acabamento" / "Pintura, janelas e jardim."
6. comparacao: "Do chão à chave." antes "Antes" depois "Depois"
7. final: marca "Construtora Exemplo", chamada "Veja a sua obra antes de começar", aviso "Empresa fictícia. Desenho ilustrativo, sem valor técnico."

## Comportamentos e proibições
Valem os comportamentos 1, 3 (margens de 12% e 18% em 9:16), 4 a 8 da T43 e os "Nunca" e "Não mexer" dela, com `parametros_obrigatorios` do catálogo. `obra` desconhecida: vale `casa`. `numero` fora da faixa: vale o mais próximo. A ordem construtiva é correta: fundação antes de parede, laje antes de telhado, nada flutua. O texto novo entra só quando a etapa nova começa a aparecer. O vídeo nunca promete prazo, custo ou segurança.

## Prova
`tests/obra_*.test.ts`, vídeo final com `qualidade` e folhas de quadros em `out/bastidores/obra/`, com os quadros de cada corte. As versões `predio` e `rua` são conferidas em quadros parados.

## Correções depois do teste com o Gemini Neon (2026-12-29)
**Porquê (usuário):** "todo video deve ter uma cara profissional, nunca cara de IA barata". Os quadros da prefeitura estão em `out/bastidores/comparacao/gemini_4.jpg`.
1. **Natureza tem cor de natureza.** Árvores, mato, arbustos e terra nunca usam a cor do cliente. Hoje, com azul, as árvores saem azuis.
2. **A cor do cliente aparece onde é marca:** fundo, faixa da chamada, marcador, linhas e máquinas. O fundo escuro vira um tom escuro derivado de `tema.destaque`, com contraste de 4,5:1 nos textos. Sem cor de cliente, tudo sai igual a hoje.
3. **`obra=rua` começa numa rua ruim,** e não num terreno baldio: asfalto velho com buracos, remendos, poça e calçada quebrada. A etapa 1 retira esse asfalto antes da vala. O antes e depois usa a mesma rua ruim.
4. **Em `rua`, a pista ocupa mais da tela:** a câmera chega mais perto, e há casas com cor, uma pessoa na calçada e um carro passando no final. Nenhuma tela com mais da metade de fundo vazio.
5. **Nenhuma máquina passa sobre título ou texto,** em nenhuma obra e em nenhum momento.
6. **`obra_final` respira:** marca, chamada, apoio e aviso com 24 px ou mais entre si, em 16:9 e 9:16.
7. O `REGRAS.md` diz para onde aponta cada posição de `rotulos`, em cada etapa das 3 obras.
8. O `REGRAS.md` traz a troca de palavra técnica por palavra de morador: "galeria pluvial" vira "tubo da chuva", "sub-base" vira "camada de pedra", "passeio" vira "calçada".
9. A folha rápida mostra as cenas `obra_etapa` com os rótulos na tela.

## Ajuste das cores do cliente (2026-12-30)
10. A luz da janela e da luminária é sempre quente, em amarelo claro. Ela nunca usa a cor da marca. Com as cores de fábrica, o pixel não muda.
11. Marca amarela ou laranja usa o fundo azul-petróleo de fábrica. O fundo tirado do amarelo fica verde-lama.
12. Marca azul-marinho mostra um fundo azul que se reconhece como azul, e não preto. Os contrastes de 3:1 e 4,5:1 continuam.
