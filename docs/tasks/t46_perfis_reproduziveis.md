# T46: perfis que servem a outros clientes sem parecer cópia

**Porquê (usuário, 2026-12-29):** "eles precisam ser reprodutiveis"; "vamos fazer mais genérico".
**Prova que originou a task:** uma IA pequena fez uma clínica (`explicativo`) e uma pizzaria (`anuncio_venda`) só com as instruções. O acabamento ficou igual ao das demonstrações. O conteúdo não: a clínica saiu com carrinho de compra, pacote e entregador; a pizzaria saiu sem pizza e falando com o dono, e não com quem compra.

## `explicativo`
1. O pacote que viaja pelo caminho, o conteúdo da tela do celular, os 2 cartões ao lado dele e o que a `pessoa` segura vêm de um parâmetro `tema_do_desenho`: `entrega` (padrão, igual a hoje), `saude`, `servico` ou `documento`. `servico` é neutro: sem compra e sem pacote. Valor desconhecido: `servico`.
2. O parâmetro vale igual em `explica_pergunta`, `explica_mapa`, `explica_etapa` e `explica_acao`. Se faltar em uma cena e existir em outra, `validar` avisa.
3. Entram 4 desenhos: `consulta` (mesa e estetoscópio), `mensagem` (balão com sino), `escudo` (proteção) e `grafico` (barras que crescem). O total passa a 14.
4. O `REGRAS.md` traz uma tabela "assunto da etapa → desenho" e 3 roteiros curtos de ramos diferentes.

## `anuncio_venda`
5. `venda_gancho` e `venda_oferta` ganham `produto`: `pizza`, `hamburguer`, `cafe`, `haltere`, `tesoura`, `casa`, `carro`, `ferramenta` ou `sacola`. Desenho grande, no estilo do cartaz, com um movimento próprio. Em `venda_feed`, o mesmo `produto` aparece na publicação que faz parar. Valor desconhecido: `sacola`, com aviso do `validar`.
6. O `REGRAS.md` começa por **com quem o anúncio fala**: com quem compra do cliente, nunca com o dono. A frase da Cinova ("Seu cliente passou direto.") é caso especial, porque o cliente dela é o dono. Ele traz 4 estruturas de venda (desejo, problema, comparação, ocasião) com um roteiro inteiro de cada, e proíbe copiar as frases da demonstração.
7. O dedo do botão nunca cobre o `aviso`, com avisos de até 50 caracteres.
8. `validar` avisa quando um roteiro repete uma frase inteira da demonstração, sem recusar. A regra é genérica: o catálogo ou o `perfil.json` lista as frases.

## Instruções (os 4 perfis)
9. `docs/guia_agente.md` diz como fazer o vídeo de um cliente: `novo-perfil`, as 2 cores, o roteiro, a folha rápida, o final. Diz que `novo-perfil` grava em `perfis/`, e como atualizar o roteiro de um projeto já criado.
10. A folha rápida pega cada cena com os textos principais já na tela.

## Nunca
- Nunca mudar os vídeos de demonstração: sem os parâmetros novos, o quadro sai igual ao de hoje.
- Nunca marca real, preço ou promessa nos exemplos.

## Cores do cliente no anúncio (2026-12-29)
**Porquê:** o Gemini Neon fez o anúncio de uma academia, com azul-escuro e laranja. O vídeo saiu em vermelho, amarelo e verde, porque `anuncio_venda` ignora `tema.destaque` e `tema.destaque_secundario`. O guia promete o contrário.
11. Num perfil criado de `anuncio_venda`, `tema.destaque` troca o vermelho e `tema.destaque_secundario` troca o amarelo, em fundos, tarjas, botão, celular e cobertura. O verde vira um tom derivado das 2 cores do cliente. Creme e tinta ficam.
12. Os nomes `vermelho`, `amarelo` e `verde` do roteiro continuam aceitos. Entram também `principal`, `secundaria` e `apoio`, que o `REGRAS.md` passa a usar.
13. O texto sobre cada cor escolhe creme ou tinta pelo contraste, com 4,5:1 no mínimo. O produto nunca some no fundo: um haltere preto sobre `tinta` ganha contorno claro.
14. Sem cores no tema, o quadro sai igual ao de hoje.
15. O volume indicado da música deixa o pico em -1 dBTP ou menos com 5 cenas.
16. A folha rápida pega o quadro antes de a cobertura entrar.

## Três perguntas antes do roteiro (2026-12-29)
**Porquê (usuário):** um vídeo sem cliente definido é "muito bonito, e daí?".
17. O `REGRAS.md` dos 4 perfis começa por três perguntas, respondidas antes de escrever: quem assiste, o que trava essa pessoa e o que ela faz depois do vídeo. A primeira cena mostra o que trava. A última pede uma ação só.
18. O texto usa palavras de quem assiste. Exemplo ruim, para quem vai abrir empresa: "A equipe ajuda a escolher o enquadramento." Bom: "A gente escolhe com você o melhor imposto."
19. O `explicativo` indica um volume de música com folga sobre o piso de -20 LUFS. Os `rotulos` do mapa aceso, em 16:9, ficam a 40 px ou mais da borda de baixo.

## Cara profissional (2026-12-29)
**Porquê (usuário):** "todo video deve ter uma cara profissional, nunca cara de IA barata". A lista de conferência está em `docs/preferencias.md`, seção "Cara profissional em todo vídeo".
20. O `REGRAS.md` dos 4 perfis e o `docs/guia_agente.md` mandam responder essa lista com os quadros abertos, antes do vídeo final.
21. `lancamento`: a faixa de dias da tela vira o parâmetro `topo`. `topo=semana` é o padrão, igual a hoje. `topo="Abertos;Na cozinha;Prontos"` mostra 2 a 4 abas, com a primeira ativa. `topo=nenhum` tira a faixa, e a lista sobe. Vale igual em `lanca_tela` e `lanca_resultado`; `validar` avisa quando diferem. O botão "Adicionar" e o título "Novo" também aceitam texto (`botao_da_tela`, `titulo_do_formulario`).
22. `anuncio_venda`: quando o mesmo `produto` aparece em mais de uma cena, tamanho, ângulo e movimento mudam sozinhos, de forma determinística. Uma das vezes é um detalhe bem de perto. A demonstração não muda.
23. `docs/guia_agente.md`: `|` dentro de aspas é aceito em `itens` e `novo` do `lancamento`. A nota antiga de 24 fps em `docs/preferencias.md` vale só para o Caderno de Campo.

## Correção do tom de apoio (2026-12-30)
24. No Anúncio, o tom de apoio derivado usa só o matiz da cor mais escura do cliente. Hoje ele mistura as duas cores, e azul com laranja vira roxo, que não é da marca.
25. O tom muda só em luminosidade e saturação. Ele continua diferente do fundo da cor de origem quando os dois aparecem em cenas seguidas, e mantém os contrastes dos itens 11 a 14.
26. Se a cor mais escura não tem matiz (preto, branco ou cinza), o apoio também não tem.
27. Sem cor do cliente, nada muda: a demonstração fica idêntica.

## Achados da segunda rodada do Neon no Anúncio (2026-12-30)
28. O `REGRAS.md` diz que o `destaque` do `venda_gancho` quebra em duas caixas quando passa de 8 ou 9 letras com espaço. Ele manda deixar no `destaque` uma palavra só, ou conferir na folha.
29. A tabela de cores de fábrica explica por que o `perfil.json` tem verde em `destaque_secundario`, se a cor `secundaria` de fábrica é amarela.
30. `docs/guia_agente.md` diz onde salvar o roteiro antes do `criar`: `out/bastidores/<cliente>/roteiro.txt`.
31. O teste de leitura do gancho entra em `docs/video_que_vende.md`: a frase tem um sentido só? "Treinar só segunda?" falhou, porque também quer dizer "só às segundas".
