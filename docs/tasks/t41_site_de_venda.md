# T41: site de venda

**Objetivo:** a página inicial passa a vender vídeos animados para empresas, engenharia e serviços públicos.
**Porquê (usuário, 2026-12-29):** "vamos trocar o site, fazer ele um site de vendas [...] vamos gerar tanto videos verticais quanto horizontais [...] primeiro torne a pagina numa de venda, tá muito bonita, só organizar".

## Decisões
- O visual fica: cores, fontes, selo, carimbo, tira de filme e folha de papel. A mudança é de conteúdo e de ordem.
- O leitor é dono de empresa, engenheiro ou servidor público. Ele não conhece IA, GitHub nem linha de comando.
- A instalação do programa sai da página inicial e vai para `site/projeto.html`, sem perda de conteúdo.
- O contato é por WhatsApp. O número ainda não existe: use `https://wa.me/NUMERO_DO_WHATSAPP?text=...` em todos os links. O orquestrador troca o número antes de publicar.

## Reaproveitar
- As classes de `site/estilo.css`, o player do script de `index.html` e o botão de copiar.
- Vídeos deitados: os 4 de `site/videos/`.
- Modelos curtos de 10 s: `perfis/<id>/exemplo.mp4` de `colagem_editorial` e `minimalista_dados` (em pé, 540×960), `documentario_escuro` e `arquivo_historico` (deitados, 960×540).

## Onde cada peça vai
- `site/index.html`: página de venda.
- `site/projeto.html`: o que é o programa, como funciona e "Comece agora", com os textos atuais.
- `site/estilo.css`: só os estilos novos que faltarem. Apague os que ficarem sem uso.
- `site/videos/modelo-<nome>.mp4` e `.jpg`: cópias dos modelos curtos, com capa tirada de um quadro cheio, nunca de um quadro vazio.

## Comportamentos
1. **Topo:** logo e links "Vídeos", "Para quem", "Como funciona" e o botão "Pedir orçamento".
2. **Abertura:** título "Seu projeto explicado em um vídeo que <em>todo mundo entende.</em>" Apoio: "Vídeos animados para empresas, obras e serviços públicos. Deitados para apresentação e YouTube, em pé para WhatsApp e redes sociais." Botões: "Pedir orçamento" (cheio) e "Ver os vídeos".
3. **Vídeos:** dois grupos com título: "Em pé, para o celular" e "Deitados, para apresentação e YouTube". Cada vídeo tem capa, título e duração real. O vídeo em pé aparece em 9:16, sem corte e sem faixa preta.
4. Um aviso visível na seção diz: "São vídeos de demonstração do estúdio. Nenhum foi encomendado por cliente."
5. **Para quem:** três blocos. Engenharia e construção: etapas da obra, método construtivo, proposta técnica. Serviços públicos: aviso de obra, mudança de trânsito, prestação de contas, campanha educativa. Empresas: apresentação de produto, anúncio, treinamento. Cada bloco diz o que o vídeo resolve em uma frase.
6. **Como funciona:** a tira de filme com 3 passos: "Você conta o que precisa", "Eu mostro uma prévia", "Você recebe os arquivos". O texto não promete prazo nem número de revisões.
7. **Perguntas:** use `<details>`. "Preciso gravar alguma coisa?", "O vídeo sai em pé e deitado?", "Posso usar minhas fotos e meu logo?", "Quanto custa?" (depende da duração, do estilo e da locução; o orçamento sai antes do trabalho começar).
8. **Pedido:** a folha de papel com o botão do WhatsApp. A mensagem já vem escrita: "Olá! Quero um orçamento de vídeo. Minha empresa ou órgão: . O vídeo é para: ."
9. **Rodapé:** créditos das obras e link "O programa por trás dos vídeos" para `projeto.html`.
10. O texto da página está na primeira pessoa do singular ou fala com "você". `title`, `description` e `og:*` tratam do serviço de vídeo.
11. A atribuição "Voz: elevenlabs.io" continua nos 4 vídeos que a têm. `creditos.html` continua acessível.
12. A página funciona de 360 a 1920 px sem rolagem lateral, com teclado, foco visível e contraste AA. A página abre direto do arquivo. A primeira carga tem até 1 MB sem os vídeos (`preload="none"`).

## Nunca
- Nunca cliente, depoimento, número, prêmio, prazo ou preço inventado.
- Nunca dizer que um formato existe se nenhum vídeo da página o mostra.
- Nunca pedido de rede a outro site. O link do WhatsApp só abre com o clique.
- Nunca nome de canal, e-mail, telefone ou empresa do usuário.
- Nunca emoji, ícone genérico, gradiente colorido ou cartão de vidro.

## Não mexer
`engine/`, `perfis/`, `cabine/`, `tests/`, `exemplos/`, `site/vercel.json` e os vídeos que já existem. Nada de Git.

## Prova
Capturas de 360, 768 e 1440 px das duas páginas em `out/bastidores/site_venda/`, a medida de rolagem lateral em cada largura, o peso da primeira carga e a lista de links e arquivos conferidos.

## Mudança de 2026-12-29: 3 vídeos, em simetria
**Porquê (usuário):** "não exagere nos videos, coloque apenas 1 de cada, depois adicionamos mais, tudo bem simetrico e bonito, como já estava". Isto vale mais que os comportamentos 3 e 11.
- A seção de vídeos mostra só 3: `anuncio-construtora-deitado` no alto, centralizado e largo; embaixo, `anuncio-cinova-em-pe` e `anuncio-solar-em-pe` lado a lado, com a mesma largura e a mesma altura.
- O eixo da página é o centro: título, aviso, vídeos e legendas ficam centralizados na seção, e as sobras dos dois lados são iguais. No celular, uma coluna só.
- Os 4 vídeos de filosofia saem de `index.html` e vão para `projeto.html`, na grade 2×2 de antes, com o crédito da voz.
- Os arquivos `site/videos/modelo-*` saem do site, com os créditos que só eles usavam.

## Mudança final de 2026-12-29: um vídeo por modelo
**Porquê (usuário):** um perfil para cada tipo de vídeo que empresa paga, com 1 vídeo de cada. Isto vale mais que a mudança anterior sobre os 3 vídeos; a simetria e a saída dos vídeos de filosofia e dos `modelo-*` continuam.
- Vídeos em `index.html`: `explicativo-deitado` no alto, largo e centralizado, com o título "Explicativo" e o apoio "Mostra como o seu serviço funciona, passo a passo."; embaixo, `anuncio-cinova-em-pe`, centralizado, com o título "Anúncio" e o apoio "Faz o cliente parar, olhar e chamar.".
- A estrutura aceita mais dois vídeos depois (um deitado e um em pé) sem refazer o CSS. Não mostre lugar vazio nem "em breve".
- Cada vídeo mostra a duração real. O texto da página não cita modelo que ainda não tem vídeo.
- A música "Disco Challenge", de Komiku (CC0), entra em `creditos.html`, com a música do explicativo quando ela existir.

## Os 4 vídeos
Quando `obra-deitado` e `lancamento-em-pe` existirem, a grade fica: os 2 deitados lado a lado na primeira linha e os 2 em pé lado a lado, centralizados, na segunda. Título e apoio: "Obra em etapas" / "Mostra a obra antes de ela começar."; "Lançamento" / "Apresenta o seu aplicativo ou sistema em ação.".

## Os 8 estilos (2026-12-29)
**Porquê (usuário):** "não são só videos de vendas com animaçoes, os que vc pôs antes também se encaixam", junto com "apenas 1 de cada" e "tudo bem simetrico e bonito". Isto vale mais que as seções anteriores sobre quais vídeos aparecem.
- **Deitados, grade 2×2:** Explicativo (`explicativo-deitado`), Obra em etapas (`obra-deitado`), Documentário narrado (`mania-das-tulipas`, com "Voz: elevenlabs.io"), Arquivo histórico (`modelo-faroleiro`).
- **Em pé, 4 na mesma linha (2×2 no celular):** Anúncio (`anuncio-cinova-em-pe`), Lançamento (`lancamento-em-pe`), Colagem de papel (`modelo-colagem`), Dados e números (`modelo-dados`).
- `modelo-faroleiro`, `modelo-colagem` e `modelo-dados` são feitos de novo a partir de `perfis/<id>/exemplo.mp4`, com os créditos.
- Apoio de cada um: Documentário narrado, "Conta uma história que prende até o fim."; Arquivo histórico, "Dá vida às fotos antigas da sua empresa ou cidade."; Colagem de papel, "Explica uma notícia ou ideia com cara de revista."; Dados e números, "Transforma relatório em algo que se entende."
- Títulos dos grupos: "Deitados, para apresentação e YouTube" e "Em pé, para o celular", centralizados.
- Apoio da abertura: "Animação, documentário, colagem e dados para empresas, obras e serviços públicos. Deitados para apresentação e YouTube, em pé para WhatsApp e redes sociais."
- "Para quem" fica com 4 itens em cada coluna: Engenharia ganha "Registro da obra"; Empresas ganha "História da marca".
- Os outros 3 vídeos de filosofia ficam em `projeto.html`; a grade de lá continua com os 4.
- Enquanto `obra-deitado` e `lancamento-em-pe` não existirem, a página não vai ao ar.

## Publicação sem contato (2026-12-29)
**Porquê (usuário):** "pode publicar o site". O contato ainda não existe. A página vai ao ar sem os botões e sem a seção de orçamento. Eles voltam quando o usuário informar o contato. Isto vale mais que os comportamentos 1, 2 e 8.

## Vídeo em destaque (2026-12-29)
**Porquê (usuário):** "pode add no site". O vídeo responde "por que eu pagaria por um vídeo?".
1. Uma seção "Por que vídeo" fica entre a abertura e "Vídeos". O vídeo em pé (`videos/prova-em-pe.mp4`, 0:50) fica de um lado, e os números, do outro.
2. Números, com a fonte e o link em cada um: "84% dos usuários do YouTube procuram vídeos sobre produtos quando avaliam uma compra" e "56% já compraram ou contrataram algo recomendado em um vídeo no YouTube" (Opinion Box, 1.000 pessoas, 2026); "+14,5% de vendas, em média, nos produtos que ganharam vídeo em uma loja dos EUA" (Kumar e Tan, Management Science, 2015, https://doi.org/10.1287/mnsc.2014.2086).
3. Frase final: "Nenhum vídeo garante a venda. Ele mostra você a quem já procura."
4. Crédito "Voz: elevenlabs.io", como no documentário. As pinturas e a música entram em `creditos.html`.
5. Os 8 estilos não mudam. No celular, o vídeo vem antes dos números.

## Demonstrações com cliente (2026-12-29)
**Porquê (usuário):** as demonstrações genéricas são "muito bonito, e daí?". As do Gemini Neon partem de um cliente e "são claras". "pode por esses que o neon fez".
1. Os 4 vídeos trocam: academia (Anúncio), contador (Explicativo), restaurante (Lançamento) e prefeitura (Obra em etapas). O do anúncio só entra com as cores do cliente certas.
2. O apoio de cada um diz para quem ele serve: "Para a academia que quer mais gente do bairro." "Para o contador que explica a mesma coisa todo dia." "Para quem vai lançar um sistema ou aplicativo." "Para a prefeitura que precisa explicar uma obra."
3. O site fica sem contato: "quem vai mandar o site é o meu amigo, então eles já terão meu wpp". Os botões de orçamento não voltam.
4. O aviso "Nenhum foi encomendado por cliente" continua. As marcas são fictícias.

**Mudança (usuário, 2026-12-29):** "a da casa eu preferi a sua mesmo". Em "Obra em etapas" fica a casa, e não a rua da prefeitura. O apoio vira: "Para a construtora que quer mostrar a obra antes de começar." Os outros três trocam como está acima.
