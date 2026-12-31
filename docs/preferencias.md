# Preferencias do usuario

O que o usuario ja pediu, aprovou ou rejeitou. Vale para todos os videos, salvo pedido contrario.
Atualize quando ele der uma opiniao nova (com a data).

## Estrutura narrativa

Estrutura padrão dos vídeos, incluindo minidocumentários (2026-11-29):

1. **Gancho (primeiros 3 s):** despertar curiosidade imediata e criar uma expectativa clara para parar a rolagem.
2. **Contextualização:** explicar rapidamente a premissa, o tema ou o problema com só o contexto necessário.
3. **Progressão:** desenvolver o assunto com pequenas descobertas ou recompensas pelo caminho.
4. **Escala:** introduzir um obstáculo, uma reviravolta ou uma dificuldade que aumente a tensão ou o interesse.
5. **Payoff:** entregar no clímax e na resolução o que o gancho prometeu.

## Audio
- **Áudio bruto (2026-12-27)**: o usuário grava de improviso e manda sem tratamento. O tratamento da voz vem depois dos cortes. Perfil de voz aprovado: `youtube` do Veludo. Deixar mais folga de silêncio junto do corte, exceto se houver um som logo ao lado; hesitação grudada na palavra seguinte fica.
- A narracao manda. Som de fundo so preenche o silencio; efeitos nunca podem ficar altos ou atrapalhar a fala (2026-11-20, pedido 2x).
- **Efeitos sonoros no ensaio (2026-12-28)**: "vamos evitar o exagero, coloque alguns aqui e ali em partes importantes ou mais bonitas". Ponha o som só no que a imagem mostra (risco, carimbo, corte forte, encerramento), sempre abaixo da voz. Sete sons em 2 minutos foi pouco: "adicione mais efeitos, vc adicionou pouquissimos". A segunda versão usa 22 em 2 minutos e foi aprovada: "sim os dois ficaram bons". Ela é o teto, não a meta: "evite colocar sons demais e poluir e sons altos também é bom evitar".
- **Música mais alta (2026-12-28)**: "a musica tá baixa, isso quando tem". A música tem de ser ouvida sob a voz e do começo ao fim. A primeira medida foi 15 dB abaixo da voz. Depois veio a crítica de que a música "tava boa demais" e tirava a atenção da fala: "abaixe só mais um pouquinho por garantia". Medida atual: 18 dB abaixo da voz.
- **Silêncio na fala (2026-12-28)**: "eu acho bom respeitar um pouco os espaços, é no silencio que mora o controle do invididuo, na ausencia da agonia". Não encurte a pausa que o usuário fez de propósito. Corte só erro, repetição e hesitação. Na pausa, não ponha imagem nem texto novo só para preencher.
- **Corte de live é outra coisa (2026-12-31)**: "separe a live do video, corte de live é dinamico, o video pode ser mais de boa". No corte de live, encurte o silêncio e mantenha o ritmo rápido. Não ponha música. No vídeo de ensaio, respeite a pausa.
- **Musicas de fundo**: sempre colocar musicas de fundo coerentes com o estilo e atmosfera do video (ex.: faixas reais de `assets/musicas/` ou trilha procedural de terror/suspense; 2026-11-20: "vamos colocar musicas de fundo, musicas coerentes com o estilo do video").
- **Texto digitado na tela**: sempre que for digitar ou o texto aparecer digitado (ex.: cartela `alerta`, `monitor`, `necropsia_1991`), coloque o som de teclado (`teclado`) acompanhando a digitacao (2026-11-20: "sempre que for digitar coloque o som de teclado, sempre que o texto aparecer digiitado"). O pipeline tambem injeta automaticamente se nao houver som explicito.
- Confira sempre com `npm run -s qualidade -- <id_projeto>`.

## Narracao
- **Vozes puras e limpas, SEM efeitos de voz** (2026-11-20: "evite usar efeitos nas vozes, quero elas puras, limpas").
  Nao use `grave`, `locutor`, `transmissao`, `sussurrado`, `distorcido` etc. `vel` (velocidade) pode ajustar o ritmo.
  **Excecao: voz robotica so em terror e analog horror** (2026-11-20). O guia de vozes do projeto antigo não veio para este projeto.
- **Narrador padrao: `magpie EN-US.Leo.Calm`.** Narradores comuns sempre Calm ou Neutral (de preferencia Calm),
  de preferencia homem. Cada voz tem um papel fixo.
- **Variedade de vozes**: cada personagem com uma voz diferente; nao repetir sempre a mesma voz de narrador.
  O catalogo de vozes ouvidas ficou no projeto antigo.
- Ritmo agil, nada arrastado: `vel` ~1.2 para narrador (2026-11-20: "deixar um pouco mais rapida").
- **Gancho imediato nos primeiros 3 segundos + Narrador neutro masculino**: mesmo em suspense, todo vídeo precisa de um gancho forte nos primeiros 3s, ritmo ágil e um narrador masculino em tom neutro (`magpie ES-US.Diego.Neutral`) explicando claramente o que está acontecendo (2026-11-20).
- **Idioma (2026-12-25)**: o padrão é `pt-br`, e qualquer idioma é aceito ("idioma padrão pt-br, mas nada deve impedir o ingles ou quaquer idioma"). Esta decisão substitui "apenas vídeos em inglês" (2026-11-21).
- **Narração aprovada para vídeos em inglês (2026-11-21)**: manter a narração aprovada no `ep10` (`magpie EN-US.Leo.Calm | | #f4f4f4 | vel 1.3 | idioma en-US`).
- **Emoção certa nos personagens (2026-11-21)**: usar as emoções adequadas nas vozes dos atores/personagens (ex.: `Fearful`, `Sad`, `Angry`, `Calm`, `Neutral` no Magpie) para passar exatamente a emoção da cena, mantendo as vozes puras (sem efeitos).
- **Anúncio de vítimas sempre ao fim + mesmo narrador (2026-11-21 / 2026-11-22)**: números de vítimas/baixas devem aparecer apenas no encerramento do vídeo, nunca na abertura. Manter **sempre o mesmo narrador** (`magpie EN-US.Leo.Calm`, `vel 1.38`) em todos os vídeos; apenas o prólogo `WARNING` do episódio 1 usa a voz grave (`magpie EN-US.Ray.Calm`, `vel 1.4`). Personagens com cadência corrida e natural (`vel 1.32–1.42`, sem pausas excessivas).
- **Horários, datas e números (2026-11-21 / 2026-11-22)**: horários sempre em formato numérico (`H:MM AM/PM`, ex.: `2:21 AM`, `3:17 AM`, `9:40 AM`), datas no formato americano (`MM/DD/YYYY`, ex.: `11/04/1992`), e **todos os números nas falas sempre em algarismos** (`001`, `9,418`, `2.2 meters`, `2 millimeters`), nunca por extenso.
- **Hook intrigante no fim (2026-11-21)**: sempre fechar com um gancho sombrio e intrigante para o próximo vídeo em inglês, sem soar marketing (ex.: `"NEXT FILE: SPECIMEN #002 — IT ONLY MOVES WHILE YOU SLEEP."`).
- Voz de narracao ja aprovada antes: `magpie ES-US.Diego.Calm` (hoje sem efeito).
- Rejeitada: `ES-US.Diego.PleasantSurprised` (tom ruim).
- Vozes roboticas: so em terror e analog horror. Em outros generos (ex.: o VHS de laboratorio) ele pediu para tirar.
  Nivel aprovado: `grave+monotono_suave+robotico` (`monotono_total+maquina` foi robotico demais).
- Todas as vozes do catalogo (Magpie e Kokoro) foram ouvidas e aprovadas em 2026-11-20, cada uma no seu papel.

## Visual
- **Vídeos falados simples (2026-12-27)**: perfil `ensaio_escuro`, com fundo preto, amarelo e vermelho ("eu gosto dessas cores amarelo, vermelho e preto"). Imagens automáticas ou enviadas pelo usuário, sempre livres para uso comercial. Ar intelectual, mas compreensível por qualquer pessoa. Mostrar com imagens reais; criar desenho em código, como nos shorts, só se for realmente preciso. Nunca usar imagem gerada por IA; IA só para melhorar a qualidade de uma imagem real. O nome e o símbolo do canal ficam em `canal/canal.md`, fora deste repositório. Vídeos falados seguem o visual do perfil `ensaio_escuro` (`docs/tasks/t12_visual_editorial.md`): camadas de informação, molduras e legenda. O texto grande é uma síntese útil, e não copia a fala, mas a frase marcante aparece inteira. Palavra estrangeira ou difícil traz o significado, conferido em fonte. Cada ideia fica de 5 a 14 s, com recursos variados. Nada pode ter cara de IA, nem no visual nem no texto. Música de fundo suave e quase imperceptível. As thumbs de referência são inspiração: não copiar, buscar originalidade. Thumb: uma foto, uma frase e outra frase que nega a primeira.
- **Perfil `colagem_editorial` aprovado e portátil entre IAs (2026-12-25)**: estética de colagem analógica de papel (`#ECE5D8` / `#F1ECE1` / `#FAF7F1` / `#E5DEC9`), tipografia OFL versionada em `assets/fontes/` (`Archivo` + `DM Serif Display` + `IBM Plex Mono` + `Special Elite`), 5 cenas paramétricas em 5 atos (`colagem_duelo`, `colagem_jornal`, `colagem_pilares`, `colagem_balanca` / `termostato`, `colagem_sintese`), tiras de papel na legenda e foley tátil injetado automaticamente na timeline (`docs/formatos/colagem_editorial.md`).
- **Composição e ritmo (2026-12-10):** preservar a clareza do conteúdo, mas variar a forma de mostrá-lo. Por exemplo, abrir com um detalhe em movimento e revelar o contexto no corte seguinte. A narração deve guiar a descoberta: levantar a pergunta e dar tempo para perceber a resposta na imagem.
- **Cold Storage #003 (2026-11-22)**: manter o canídeo e as cenas de CFTV com aparência de desenho 2D plano, evitando sombreado volumétrico e ampliação em perspectiva na investida.
- **Épico 2D (2026-11-21)**: tom sério e solene, humanos detalhados, cores lavadas, cenário distante desfocado com efeitos de fundo. Só som ambiente e sonoplastia; sem música.
- Gosta de videos dinamicos: cortes a cada 1.5-3 s, zoom, camera mudando (2026-11-20: "deixe mais dinamico").
- Gosta de cenas mais detalhadas quando pede "nao tao simples"; P&B com traco simples so no analog horror.
- **Noite P&B na análise de cenário (Caderno de Campo)**: quando estiver analisando o cenário à noite, o visual deve ser sempre preto e branco, com exceção de elementos vermelhos e amarelos usados unicamente para chamar atenção **somente quando o texto pedir**; se não pedir, manter tudo preto e branco (2026-11-20).
- **Sigilo e Tom no Caderno de Campo (2026-11-20)**: embora os bichos possam ser vistos, tudo sempre deve ser meio secreto e nada exposto demais; manter tom sério e contínuo do início ao fim, dinâmico e claro sobre o que está acontecendo sem expor demais.
- **Criaturas borradas e 24 fps (2026-11-20)**: nunca deixar o bicho todo definido, nem por 1 segundo — deve ser mal definido como uma lembrança borrada. Todo vídeo deve ser renderizado a **24 fps**.
- **Fitas governamentais — música e dinamismo (2026-11-21)**: aumentar um pouco a música de fundo nas fitas do governo (mantendo a fala clara no `npm run -s qualidade -- <id_projeto>`) e deixar tudo menos estático: mesmo sem coisas novas acontecendo, focar em elementos da tela (cortes/zoom) e incluir micro-movimentos sutis de tensão (ex.: olhos que abrem e fecham no nada).
- **Temas/ambientes escuros, P&B e sombras (2026-11-21)**: focar em temas mais sombrios e ambientes mais escuros, de preferência em preto e branco; usar cor apenas quando o elemento visível for muito importante na cena, preferindo figuras como sombras (ex.: uma sombra com a voz da mãe) em vez de exposição literal.
- **Fitas governamentais — corrupção e sincronia (2026-11-21)**: 2–3 flashes de cenas futuras com quedas de tom de 1 s, criatura levemente desfocada e nenhuma contagem de fitas. Toda ação descrita tem de acontecer na animação e ter som correspondente quando aplicável.

## Processo
- **Arquitetura em 2 camadas para qualidade excepcional + gancho futuro de thumb (2026-12-19)**: separar claramente (1) **ajustes gerais / fluxo base** (codificação sem perda, sincronia palavra a palavra na voz gravada, perfis com fontes/paletas/texturas/curvas/foley, tratamento de fotos e conferência automática) de (2) **ajustes específicos de cada vídeo** (direção visual própria, metáforas animadas sob medida por episódio — nível da cena Termostato — combinadas com as fotos do usuário, para que o vídeo nunca pareça template genérico). Manter a arquitetura limpa para acoplar geração de **thumbnail (`thumb`)** apenas no futuro.
- **Foco em documentários autorais multi-perfil (2026-12-19)**: o estúdio deve funcionar por perfis reutilizáveis (`colagem_editorial`, `documentario_escuro`, `arquivo_historico`, `minimalista_dados`) prontos tanto para **9:16 (1080×1920)** quanto para **16:9 (1920×1080)**, sem retrabalho a cada vídeo. Fluxo principal: o usuário grava o áudio, escreve o roteiro e envia fotos; o sistema sincroniza na voz real e monta o vídeo no perfil escolhido.
- **Benchmarks e testes técnicos em trechos curtos (2026-12-19)**: ao testar melhorias de pipeline, codificação ou efeitos em vídeos de teste, renderizar e medir apenas um trecho representativo curto (~8–10 s / 2–3 cenas) em vez do episódio inteiro, evitando turnos extras, tempo de CPU e gasto desnecessário de tokens (e reaproveitando o cache local sem chamar APIs de TTS).
- Reaproveitar sprites, cenários e efeitos prontos antes de escrever animações novas, para reduzir tokens e tempo de montagem (2026-11-21).
- Terminal (`npm run -s cli -- criar --provedor=<id> --modelo=<modelo>`): escolher entre agy, NVIDIA Build (chave existente) e OpenCode, e depois selecionar o modelo (2026-11-21).
- Formatos aprovados viram documentos em `docs/formatos/` (ver README la).
- Custos: so servicos gratis ou ja autorizados (magpie usa creditos gratis da NVIDIA).
- **Acervo variado, sem exagero (2026-12-27)**: poucas imagens por assunto e muitos assuntos, com músicas de climas diferentes. O acervo cresce a cada vídeo: "varie e vá aumentando, assim todo tema vai ser uma imagem pre pronta".
- **`ensaio_escuro` aprovado em quatro temas (2026-12-27)**: "ficou muito bom, todos os videos, mas faltou a musica". Não aumente as imagens nem os textos sem novo pedido.
- **Música sem clichê (2026-12-27)**: não usar peças famosas demais. "Manhã", de Grieg, saiu do acervo: "muito batida".
- **Thumbs variadas (2026-12-28)**: "achei as thumbs muito igual, cria personalidade mas talvez canse". Cada vídeo tem 3 thumbs em 3 estilos: risco, carimbo, palavra que desmorona, palavra que cruza a obra em negativo e objeto com palavra enorme, sempre em fundo escuro. O estilo de papel antigo não entra neste canal: "ela distoa mt de todo o resto embora esteja ótima, talvez eu use em outro canal". O tom é "humor ironico" e frase que dá "um choque": 1 a 3 palavras, como um veredito. A thumb "Você paga ~~e entra~~ e fica fora.", com a porta fechada e o selo da Netflix, "tava mt boa": o risco continua quando a imagem conta a mesma história da frase.
- **Filme antigo (2026-12-28)**: efeito de projetor por cima do vídeo pronto, "como aqueles documentários serissimos". Balanço leve, luz que oscila, risco e troca de rolo estão certos. Os pontos brancos e pretos são raros (um ou dois a cada 10 s), porque "podem distrair um pouco se forem o tempo todo".
- **Pastas (2026-12-28)**: o usuário não achava o vídeo pronto, porque as pastas estavam bagunçadas. O vídeo pronto fica em `output/<numero>_<assunto>/`, com `titulo_e_descricao.txt`, `thumb_1.jpg`, `thumb_2.jpg`, `thumb_3.jpg`, legenda e créditos. São sempre 3 thumbs ("sempre gere 3 exemplos de thumb por garantia"). Teste, rascunho e quadro ficam em `out/bastidores/<assunto>/`, nunca soltos em `out/`. Ao entregar, abra a pasta do vídeo.
- **Cara do canal (2026-12-28)**: "o video tem que ter essa cara meio analogica, como se fosse feito em 1960 por alguém que nasceu no seculo XVIII com as pinturas, não precisa mudar nada, está ótimo, mas é bom tem em mente". O visual atual do `ensaio_escuro` já cumpre isso. Elemento novo tem de parecer papel, tinta, carimbo ou selo, nunca interface digital.
- **Logo de empresa (2026-12-28)**: "ela representa a empresa é literalmente a função da logo". Pode aparecer no vídeo para indicar a empresa de que a fala trata: só o ícone, sem o nome, dentro de um selo de carta. Não pode dar a entender que a empresa apoia ou patrocina o vídeo.
- **Mais efeitos, sem vazio longo (2026-12-28)**: "poderia ter um pouco mais de efeitos sonoros, não exagerar, mas a maior parte do video não tem nada", sobre 16 efeitos em 2 min 50 s. O usuário aceitou 10 por minuto nesse vídeo, com um limite: "ainda é arriscado, vou aceitar pq ficou bom, mas é a exceção, não a regra". Mire em 5 a 8 por minuto e respeite as pausas da fala.
- **Transições (2026-12-28)**: o zoom na foto "foi incrivel", e a foto puxada "isso é bom, mantenha assim". Use as duas. As novas estão em `docs/tasks/t25_transicoes_e_sons.md`.
- **Logos guardados (2026-12-28)**: os ícones de empresas famosas ficam em `assets/logos/`, em 256 px, para uso em selo pequeno.
- **Prints do usuário (2026-12-28)**: "eu mandar prints e fotos já vai se tornar algo recorrente, isso transformou um video incrivel num video extremamente incrivel". Pergunte pelos prints em todo vídeo de tema atual. Recorte nome, e-mail e foto de outra pessoa.
- **Logo na primeira menção (2026-12-28)**: "adicionar automaticamente a logo da empresa quando ela for mencionada a primeira vez no video". Só a primeira vez.
- **Limpo, nunca poluído (2026-12-28)**: "não deixe poluido, complexo demais". Um recurso por vez na tela. Na dúvida, tire.
- **Som do projetor raro (2026-12-29)**: "esse som deve ser raro, bem as vezes mesmo, só no inicio e na conclusão ou mudança real de tópico". O volume e o som estão aprovados ("o audio ficou bom").

## Cara profissional em todo vídeo (2026-12-29)
Regra do usuário: "todo video deve ter uma cara profissional, nunca cara de IA barata". Antes de entregar, olhe os quadros e responda. Um "não" pede correção.
1. **É deste cliente?** Tudo o que aparece existe no negócio dele. Um calendário num sistema de pedidos é sobra de outro vídeo.
2. **Cada cena mostra algo novo?** O mesmo desenho, do mesmo tamanho e no mesmo lugar, não se repete em cenas seguidas.
3. **As cores são as do cliente,** do primeiro ao último quadro?
4. **A frase é de gente?** Leia em voz alta. Corte a frase que serviria para qualquer empresa, como "qualidade e confiança", e a palavra que só o especialista entende.
5. **Tudo se lê e respira?** Nada cortado, coberto, encostado na borda nem sumindo no fundo. Nenhuma tela vazia por mais de 1 segundo.
6. **A voz parece de gente?** Voz de computador só entra em rascunho.
7. **O final pede uma ação só,** com a marca certa?

**Todo vídeo de venda também precisa vender.** Regra do usuário, de 2026-12-30: mesmo com empresa fictícia, quem assiste pensa "a minha empresa precisa disso". Siga `docs/video_que_vende.md`.
- **Título de corte de live:** nasce da piada da cena, com quem fez o quê. Frase pronta que serve para qualquer vídeo é coisa do passado (2026-12-31).
- **Nomes no corte de live:** a transcrição erra apelido. Antes do título, pergunte como se escreve, quem fez o quê e o que aconteceu: a transcrição não conta a história (2026-12-31).
