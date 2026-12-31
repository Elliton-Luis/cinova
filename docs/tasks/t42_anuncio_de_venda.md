# T42: perfil `anuncio_venda` e 3 anúncios de demonstração

**Objetivo:** anúncios curtos que vendem o produto do cliente, em pé e deitados, a partir das mesmas cenas.
**Porquê (usuário, 2026-12-29):** "os videos ficaram bons visualmente, mas não é o que eu quero, faça videos de venda, foque em fazer o dono pensar 'isso vai me dar mais dinheiro'".

## Decisões
- Todo anúncio segue 4 tempos: **dor** (0 a 3 s), **virada**, **oferta**, **chamada**. A dor fala de dinheiro ou de cliente perdido.
- Cada anúncio tem de 15 a 22 s, sem narração. O texto na tela se entende no mudo.
- Tudo é desenho 2D em código. Sem foto, sem IA de imagem, sem marca real.
- As cenas valem para outros clientes: texto, cores e nome vêm do roteiro ou do `perfil.json`, nunca fixos no componente.
- Marcas fictícias: "Construtora Alvorada" e "Solar Quintal". O terceiro anúncio é do próprio Cinova.

## Visual (o que separa bom de comum)
- Cartaz de rua brasileiro e serigrafia: cores chapadas, letras enormes, formas recortadas com contorno limpo. Fundo creme `#F6EFE0`, tinta `#16130F`, vermelhão `#E5402A`, amarelo `#F7B928`, verde `#1F7A4D`. Títulos em Archivo no peso máximo; apoio em Archivo.
- Uma cor de fundo cheia por cena, trocada no corte. O corte é seco ou uma forma da cena anterior cobre a tela.
- A palavra que dói ou vende é a maior. No máximo 9 palavras grandes por vez.
- Movimento com peso: entra rápido, passa um pouco do ponto e assenta. Sempre há algo vivo na tela (sol que gira, janela que acende). Nenhum trecho parado por mais de 1,5 s, salvo o quadro final.
- "NÃO PODE TER CARA DE IA": sem gradiente roxo, vidro, brilho neon, ícone genérico, emoji ou cartão arredondado com sombra difusa.
- Ilustração com detalhe: o prédio tem varanda, caixa-d'água, porta e janelas diferentes; a rua tem calçada, poste e árvore; o telhado tem telhas.

## Onde cada peça vai
- `perfis/anuncio_venda/`: `perfil.json`, `REGRAS.md`, `exemplo.txt`, `exemplo.mp4`, `corte_do_exemplo.json` e `cenas/`.
- Registro em `perfis/catalogo_cenas.ts` e `perfis/registro_cenas.ts`. Nada de `if (perfil === ...)` na `engine/`.
- Roteiros: `exemplos/anuncios/{cinova,construtora,solar}_{9x16,16x9}.txt`.
- Vídeos do site: `site/videos/anuncio-{cinova,construtora,solar}-{em-pe,deitado}.mp4` e `.jpg`. Lado menor 720, até 4 MB, `+faststart`.
- Fontes do perfil: as que já estão em `assets/fontes/`.

## As 6 cenas (parâmetros obrigatórios em negrito)
1. `venda_gancho`: **`texto`** (quebra com ` / `), `destaque` (trecho do texto, em cor), `riscado` (trecho do texto, com um risco grosso que entra depois), `fundo` (`creme`, `tinta`, `vermelho`, `amarelo` ou `verde`; padrão `vermelho`). Letras que ocupam pelo menos 60% da largura útil.
2. `venda_feed`: **`texto`**, `publicacoes` (lista com `;`, até 5), `parada` (texto da publicação que faz o dedo parar). Um celular desenhado: as publicações sobem rápido e são ignoradas; na `parada`, a rolagem freia e a publicação cresce.
3. `venda_conversa`: **`mensagens`** (lista com `;`, de 2 a 5), `texto`. Celular com mensagens de clientes que chegam uma a uma, com contador de novas mensagens. Aparência própria, sem copiar nenhum aplicativo real.
4. `venda_predio`: **`texto`**, `andares` (3 a 10, padrão 6), `etiquetas` (lista com `;`, até 3). O terreno abre, a fundação entra, os andares sobem um a um com guindaste, as janelas acendem e as etiquetas chegam.
5. `venda_telhado`: **`texto`**, `conta` (rótulo da conta de luz), `placas` (2 a 8, padrão 6). Casa com telhado, sol que percorre o céu, placas que se encaixam uma a uma, e a conta de luz que encolhe.
6. `venda_oferta`: **`marca`**, **`chamada`**, `apoio`, `contato`, `fundo` (como em `venda_gancho`). Cena final: marca grande, chamada como botão que recebe um toque, contato. `aviso` mostra texto pequeno e legível, como "Empresa fictícia. Anúncio de demonstração."

Todas: respondem a 9:16 e 16:9 com composição própria (não é a mesma peça com sobras), usam `useTela`, e são determinísticas.

## Os 3 roteiros (textos exatos)
**Cinova** (fala com o dono):
1. `venda_gancho`: "Seu cliente / passou direto." destaque "passou direto."
2. `venda_feed`: texto "Mais um post igual." publicações "Promoção!;Bom dia!;Confira;Promoção!;Novidade" parada "Peraí. / O que é isso?"
3. `venda_gancho`: "Quem para, / olha. / Quem olha, / pergunta." destaque "pergunta."
4. `venda_conversa`: "Oi, vi o vídeo de vocês;Quanto custa?;Tem pra essa semana?;Quero um orçamento" texto "É aqui que a venda começa."
5. `venda_oferta`: marca "Cinova", chamada "Peça o seu vídeo", apoio "Anúncios que fazem o cliente parar.", aviso "Conversa ilustrativa."

**Construtora:**
1. `venda_gancho`: "Você já paga / um apartamento." destaque "já paga"
2. `venda_gancho`: "Só que ele é / do dono." destaque "do dono." em outro fundo
3. `venda_predio`: texto "Agora pague o seu." etiquetas "2 quartos;Varanda;Perto do metrô"
4. `venda_oferta`: marca "Construtora Alvorada", chamada "Agende sua visita", apoio "Troque o aluguel pela sua chave.", aviso "Empresa fictícia. Anúncio de demonstração."

**Solar:**
1. `venda_gancho`: "O sol bate de graça / no seu telhado." destaque "de graça"
2. `venda_gancho`: "E você paga / a conta de luz." destaque "paga"
3. `venda_telhado`: texto "Ponha o sol pra trabalhar." conta "Conta de luz"
4. `venda_oferta`: marca "Solar Quintal", chamada "Simule sua economia", apoio "Energia do seu próprio telhado.", aviso "Empresa fictícia. Anúncio de demonstração."

## Comportamentos
1. `validar` aceita os 6 roteiros sem erro. Falta de parâmetro obrigatório é erro que cita a cena e o parâmetro.
2. Lista acima do limite, `andares` ou `placas` fora da faixa e `fundo` desconhecido: o render usa o valor mais próximo aceito (`fundo` usa o padrão). O texto nunca sai da tela nem fica por cima de outro texto.
3. Texto de até 40 caracteres no gancho cabe nos dois formatos: a letra diminui antes de cortar.
4. `destaque` ou `riscado` que não está no texto não derruba a cena: o texto sai sem ele.
5. Sem voz, o vídeo tem foley no tempo das ações: batida no gancho, clique na mensagem, encaixe nas placas e nos andares, toque no botão. O volume final fica entre −20 e −14 LUFS, com True Peak até −1 dBTP.
6. O contraste de todo texto com o fundo é de pelo menos 4,5:1.
7. O anúncio em pé deixa livres os 12% de cima e os 18% de baixo para os botões das redes sociais.
8. O quadro 0 já mostra algo legível: nunca começa em tela vazia.
9. O último quadro mostra marca, chamada e aviso por pelo menos 2 s.

## Música
Só faixa CC0 ou domínio público, com ritmo animado e origem registrada em `assets/indice.json`. Se não achar em 5 buscas, entregue só com foley e diga isso.

## Nunca
- Nunca prometer resultado: sem "venda mais em X dias", porcentagem de economia, preço, prazo ou depoimento.
- Nunca marca, aplicativo ou pessoa real. Nunca telefone que pareça verdadeiro.
- Nunca mudar o resultado dos outros 5 perfis.

## Não mexer
Site (`index.html`, `estilo.css`), outros perfis, vídeos existentes, `.env` e Git.

## Prova
Testes de `tests/anuncio_*.test.ts`; os 6 vídeos finais com `qualidade`; e uma folha de quadros de cada vídeo em `out/bastidores/anuncios/`, vista por quem fez.

## Mudança de 2026-12-29: só 1 vídeo de cada
**Porquê (usuário):** "não exagere nos videos, coloque apenas 1 de cada, depois adicionamos mais, tudo bem simetrico e bonito, como já estava".
- Vídeos finais: só 3. `anuncio-construtora-deitado`, `anuncio-cinova-em-pe` e `anuncio-solar-em-pe`. Isto vale mais que os trechos acima que pedem 6 vídeos.
- Os 6 roteiros e as cenas nos dois formatos continuam. Os outros 3 vídeos ficam para depois.

## Mudança final de 2026-12-29: um modelo, um vídeo
**Porquê (usuário):** "a ideia não é pegar os modelos de video e fazer com varios temas, mas estudar modelos de videos que empresas pagam para fazer [...] e deixar como perfil pre pronto". Isto vale mais que todos os trechos acima.
- O perfil tem 4 cenas: `venda_gancho`, `venda_feed`, `venda_conversa` e `venda_oferta`. `venda_predio` e `venda_telhado` saem.
- Roteiros: só `cinova_9x16.txt` e `cinova_16x9.txt`. Construtora e solar saem.
- Vídeo do site: só `academia-em-pe`, com um cliente definido (decisão do usuário em 2026-12-30).
