# T43: perfil `explicativo` e 1 vídeo de demonstração

**Objetivo:** um modelo pronto de vídeo explicativo, que serve a qualquer empresa ou órgão: troca-se o texto, os desenhos, a marca e as 2 cores.
**Porquê (usuário, 2026-12-29):** "estudar modelos de videos que empresas pagam para fazer e aprendermos a fazer melhor e mais rápido, algo que venda, que impressione e deixar como perfil pre pronto"; "não sei qual tipo de cliente, por isso vamos fazer mais genérico"; "não exagere nos videos, coloque apenas 1 de cada"; "pode já começar o explicativo também".
**Estudo:** `out/bastidores/modelos/explicativo.md` (local). Os tempos dele são dedução, não medida.

## A ideia que impressiona
O serviço é **um mundo só, desenhado, e a câmera viaja por ele**. Cada etapa é uma estação ligada por um caminho. A estação começa apagada, só em contorno; quando a câmera chega, ela ganha cor e vida. No fim a câmera recua e mostra o caminho inteiro aceso.

## Visual
- Ilustração editorial plana, com traço de espessura constante e cores chapadas. Fundo claro `#F4F1EA`, tinta `#1D2433`, cor 1 `#1F5AE0`, cor 2 `#FF8A3D`, neutros `#D9D4C7` e `#FFFFFF`. Títulos em Archivo pesado, apoio em Inter.
- Diferente do `anuncio_venda` (cartaz de rua): aqui o tom é claro, calmo e preciso.
- Composição simétrica: a estação no centro, o texto alinhado ao eixo dela. Margens iguais dos dois lados.
- Cada desenho tem detalhe e um movimento próprio: o caminhão roda e balança, o celular recebe um toque, o papel é carimbado, a porta da loja abre.
- Câmera com aceleração suave e leve diferença de velocidade entre fundo e frente. Sem quique.
- "NÃO PODE TER CARA DE IA": sem gradiente roxo, vidro, neon, emoji, ícone de biblioteca pronta, boneco sem rosto de braço comprido ou sombra difusa em tudo.

## Onde cada peça vai
- `perfis/explicativo/`: `perfil.json`, `REGRAS.md`, `exemplo.txt`, `exemplo.mp4` (10 s, 540×960, até 1,5 MB), `corte_do_exemplo.json`, `cenas/` e `cenas/desenhos/` (um arquivo por desenho).
- Registro em `perfis/catalogo_cenas.ts` e `perfis/registro_cenas.ts`. Nada de `if (perfil === ...)` na `engine/`.
- Roteiro: `exemplos/explicativo/do_pedido_a_entrega.txt` (16:9).
- Site: `site/videos/contador-deitado.mp4` e `.jpg`. 1280×720, até 6 MB, `+faststart`.

## Os 10 desenhos
`pessoa`, `celular`, `documento`, `loja`, `predio`, `caminhao`, `dinheiro`, `calendario`, `ferramenta`, `caixa`. Cada um tem as versões apagada (contorno) e acesa (cor), usa só as cores do tema e aceita qualquer tamanho.

## As 5 cenas (obrigatórios em negrito)
1. `explica_pergunta`: **`texto`**, `destaque`, `desenho`. A dúvida do público, enorme, com o desenho.
2. `explica_mapa`: **`desenhos`** (lista com `;`, de 3 a 5), `titulo`, `estado` (`apagado` ou `aceso`; padrão `apagado`), `rotulos` (lista com `;`). O caminho inteiro. Em `apagado`, a câmera termina perto da primeira estação. Em `aceso`, ela começa na última e recua.
3. `explica_etapa`: **`desenhos`** (a mesma lista), **`numero`** (de 1 ao total), **`titulo`**, `texto`. A câmera sai da estação anterior e chega a esta, que acende. O marcador "2 de 4" fica sempre no mesmo lugar.
4. `explica_dado`: **`valor`**, **`rotulo`**, `fonte`. Um número com a origem.
5. `explica_acao`: **`marca`**, **`acao`**, `contato`, `aviso`. O próximo passo, parado por pelo menos 3 s.

O último quadro de uma `explica_etapa` é igual ao primeiro da `explica_etapa` seguinte, a menos do texto, para o corte seco parecer uma câmera contínua. O mesmo vale do mapa apagado para a etapa 1 e da última etapa para o mapa aceso.

A marca e as cores do cliente entram no cabeçalho do roteiro, se já houver campo para isso. Se não houver, entram no `perfil.json`, e o `REGRAS.md` ensina a criar o perfil do cliente com `novo-perfil`.

## O roteiro de demonstração (textos exatos, de 35 a 45 s)
1. `explica_pergunta`: "Seu cliente pediu. / E agora?" destaque "E agora?" desenho celular
2. `explica_mapa`: apagado, desenhos "celular;documento;caixa;caminhao", titulo "Do pedido à entrega"
3. `explica_etapa` 1: "O pedido chega" / "O cliente compra pelo celular."
4. `explica_etapa` 2: "A equipe confere" / "Nada segue com dado errado."
5. `explica_etapa` 3: "O produto é separado" / "Cada caixa sai com o nome do cliente."
6. `explica_etapa` 4: "A entrega acontece" / "O cliente recebe o aviso na hora."
7. `explica_mapa`: aceso, titulo "Simples de ver. Simples de confiar."
8. `explica_acao`: marca "Empresa Exemplo", acao "Faça o seu pedido", aviso "Empresa fictícia. Vídeo de demonstração."

## Comportamentos
1. `validar` aceita o roteiro. Parâmetro obrigatório ausente é erro que cita a cena e o parâmetro, pelo mesmo mecanismo genérico da T42 (`parametros_obrigatorios` no catálogo).
2. Lista acima de 5: ficam os 5 primeiros. `desenho` desconhecido: sai a `caixa`. `numero` fora da faixa: vale o mais próximo.
3. As cenas têm composição própria em 16:9 e 9:16. Em 9:16, o caminho desce; em 16:9, ele vai para a direita. Em 9:16, ficam livres os 12% de cima e os 18% de baixo.
4. Texto na tela: título de até 40 caracteres e apoio de até 60 cabem sem corte e sem sobreposição. A letra diminui antes de cortar, e nunca fica menor que `minimo` de `useTela`.
5. Contraste de pelo menos 4,5:1 em todo texto. A estação apagada pode ter menos, porque não é texto.
6. O quadro 0 já é legível. Nenhum trecho fica parado por mais de 2 s, salvo a cena de ação.
7. O perfil aceita narração (`narrador:`) e também funciona sem voz. Sem voz: foley no tempo das ações e volume final entre −20 e −14 LUFS, com True Peak até −1 dBTP.
8. Trocar as 2 cores do tema muda todos os desenhos e textos, sem cor fixa no componente.

## Música
Só CC0 ou domínio público, leve, com origem em `assets/indice.json`. Use a mesma busca da T42, se ela já achou uma faixa que sirva.

## Nunca
- Nunca número, cliente ou resultado inventado no roteiro de demonstração.
- Nunca marca, aplicativo ou pessoa real.
- Nunca mudar o resultado dos outros perfis.

## Não mexer
Site (`index.html`, `estilo.css`), outros perfis, `input/`, `projetos/`, `output/`, `.env` e Git.

## Prova
`tests/explicativo_*.test.ts`, o vídeo final com `qualidade` e a folha de quadros em `out/bastidores/explicativo/`, vista por quem fez, com pares de quadros de antes e depois de cada corte.

## Decisão de 2026-12-29
- `desenhos` com menos de 3 itens é erro do `validar`, que cita a cena e o parâmetro.
